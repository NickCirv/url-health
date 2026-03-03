#!/usr/bin/env node
/**
 * url-health — Bulk URL health checker
 * Status codes, redirects, response time, SSL expiry
 * Zero dependencies · Node 18+ · MIT
 */

import https from 'https';
import http from 'http';
import { readFileSync } from 'fs';

// ─── Config ───────────────────────────────────────────────────────────────────

const DEFAULT_TIMEOUT = 10000;
const DEFAULT_CONCURRENCY = 5;
const MAX_REDIRECTS = 10;

// ─── Arg Parsing ──────────────────────────────────────────────────────────────

function parseArgs(argv) {
  const args = argv.slice(2);
  const opts = {
    urls: [],
    file: null,
    sitemap: null,
    timeout: DEFAULT_TIMEOUT,
    concurrency: DEFAULT_CONCURRENCY,
    onlyErrors: false,
    checkSsl: false,
    format: 'table',
  };

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--file' || a === '-f') {
      opts.file = args[++i];
    } else if (a === '--sitemap' || a === '-s') {
      opts.sitemap = args[++i];
    } else if (a === '--timeout' || a === '-t') {
      opts.timeout = parseInt(args[++i], 10);
    } else if (a === '--concurrency' || a === '-c') {
      opts.concurrency = parseInt(args[++i], 10);
    } else if (a === '--only-errors') {
      opts.onlyErrors = true;
    } else if (a === '--check-ssl') {
      opts.checkSsl = true;
    } else if (a === '--format') {
      opts.format = args[++i];
    } else if (a === '--help' || a === '-h') {
      printHelp();
      process.exit(0);
    } else if (!a.startsWith('-')) {
      opts.urls.push(a);
    }
  }

  return opts;
}

function printHelp() {
  process.stdout.write(`
url-health — Bulk URL health checker

Usage:
  url-health <url>                      Check a single URL
  url-health --file urls.txt            Check URLs from file (one per line)
  url-health --sitemap https://...      Parse sitemap.xml and check all URLs

Options:
  --file, -f <path>       File with URLs (one per line)
  --sitemap, -s <url>     Sitemap URL to parse
  --timeout, -t <ms>      Request timeout in ms (default: 10000)
  --concurrency, -c <n>   Parallel checks (default: 5)
  --only-errors           Show only non-2xx results
  --check-ssl             Show SSL certificate expiry
  --format <fmt>          Output format: table (default), json, csv
  --help, -h              Show this help

Examples:
  url-health https://example.com
  url-health --file urls.txt --check-ssl --format json
  url-health --sitemap https://example.com/sitemap.xml --only-errors
`);
}

// ─── HTTP / HTTPS Request ─────────────────────────────────────────────────────

function makeRequest(url, timeout) {
  return new Promise((resolve) => {
    const parsed = new URL(url);
    const lib = parsed.protocol === 'https:' ? https : http;
    const start = Date.now();
    let sslExpiry = null;

    const req = lib.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
        path: parsed.pathname + parsed.search,
        method: 'GET',
        headers: {
          'User-Agent': 'url-health/1.0.0 (https://github.com/NickCirv/url-health)',
          Accept: '*/*',
        },
        rejectUnauthorized: false, // allow checking expired certs
      },
      (res) => {
        // Drain body to free socket
        res.resume();
        res.on('end', () => {
          resolve({
            ok: true,
            statusCode: res.statusCode,
            location: res.headers.location || null,
            responseTime: Date.now() - start,
            sslExpiry,
          });
        });
        res.on('error', () => {
          resolve({
            ok: true,
            statusCode: res.statusCode,
            location: res.headers.location || null,
            responseTime: Date.now() - start,
            sslExpiry,
          });
        });
      }
    );

    req.setTimeout(timeout, () => {
      req.destroy();
      resolve({
        ok: false,
        error: 'TIMEOUT',
        responseTime: Date.now() - start,
        sslExpiry: null,
      });
    });

    req.on('socket', (socket) => {
      socket.on('secureConnect', () => {
        try {
          const cert = socket.getPeerCertificate();
          if (cert && cert.valid_to) {
            sslExpiry = new Date(cert.valid_to);
          }
        } catch (_) {
          // ignore
        }
      });
    });

    req.on('error', (err) => {
      resolve({
        ok: false,
        error: err.code || err.message,
        responseTime: Date.now() - start,
        sslExpiry: null,
      });
    });

    req.end();
  });
}

// ─── Follow Redirects ─────────────────────────────────────────────────────────

async function checkUrl(originalUrl, timeout) {
  let url = originalUrl;
  const chain = [];
  let sslExpiry = null;
  let responseTime = 0;
  let hops = 0;

  while (hops < MAX_REDIRECTS) {
    const result = await makeRequest(url, timeout);
    responseTime += result.responseTime;

    if (!result.ok) {
      return {
        url: originalUrl,
        finalUrl: url,
        statusCode: null,
        error: result.error,
        chain,
        responseTime,
        sslExpiry,
      };
    }

    if (result.sslExpiry) sslExpiry = result.sslExpiry;

    const isRedirect = [301, 302, 303, 307, 308].includes(result.statusCode);

    if (isRedirect && result.location) {
      chain.push({ url, statusCode: result.statusCode });
      // Resolve relative redirects
      try {
        url = new URL(result.location, url).href;
      } catch (_) {
        url = result.location;
      }
      hops++;
    } else {
      return {
        url: originalUrl,
        finalUrl: url,
        statusCode: result.statusCode,
        error: null,
        chain,
        responseTime,
        sslExpiry,
      };
    }
  }

  return {
    url: originalUrl,
    finalUrl: url,
    statusCode: null,
    error: 'TOO_MANY_REDIRECTS',
    chain,
    responseTime,
    sslExpiry,
  };
}

// ─── Sitemap Parser ───────────────────────────────────────────────────────────

async function fetchSitemap(sitemapUrl, timeout) {
  return new Promise((resolve) => {
    const parsed = new URL(sitemapUrl);
    const lib = parsed.protocol === 'https:' ? https : http;

    const req = lib.get(
      {
        hostname: parsed.hostname,
        port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
        path: parsed.pathname + parsed.search,
        headers: {
          'User-Agent': 'url-health/1.0.0 (https://github.com/NickCirv/url-health)',
        },
        rejectUnauthorized: false,
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          const urls = [];
          // Handle sitemap index (nested sitemaps)
          const sitemapMatches = [...body.matchAll(/<sitemap>[\s\S]*?<loc>(.*?)<\/loc>/gi)];
          if (sitemapMatches.length > 0) {
            // It's a sitemap index — resolve nested sitemaps
            resolve({ urls, nestedSitemaps: sitemapMatches.map((m) => m[1].trim()) });
            return;
          }
          const locMatches = [...body.matchAll(/<loc>(.*?)<\/loc>/gi)];
          for (const m of locMatches) {
            const u = m[1].trim();
            if (u) urls.push(u);
          }
          resolve({ urls, nestedSitemaps: [] });
        });
        res.on('error', () => resolve({ urls: [], nestedSitemaps: [] }));
      }
    );

    req.setTimeout(timeout, () => {
      req.destroy();
      resolve({ urls: [], nestedSitemaps: [] });
    });

    req.on('error', () => resolve({ urls: [], nestedSitemaps: [] }));
  });
}

async function getSitemapUrls(sitemapUrl, timeout) {
  const { urls, nestedSitemaps } = await fetchSitemap(sitemapUrl, timeout);
  if (nestedSitemaps.length > 0) {
    const nested = await Promise.all(nestedSitemaps.map((u) => getSitemapUrls(u, timeout)));
    return nested.flat();
  }
  return urls;
}

// ─── Concurrency Pool ─────────────────────────────────────────────────────────

async function pool(tasks, concurrency, onResult) {
  let index = 0;
  let active = 0;
  let done = 0;
  const total = tasks.length;

  return new Promise((resolve) => {
    function next() {
      while (active < concurrency && index < total) {
        const task = tasks[index++];
        active++;
        task().then((result) => {
          active--;
          done++;
          onResult(result, done, total);
          next();
          if (done === total) resolve();
        });
      }
    }
    if (total === 0) resolve();
    else next();
  });
}

// ─── SSL Days Remaining ───────────────────────────────────────────────────────

function sslDaysLeft(expiry) {
  if (!expiry) return null;
  return Math.floor((expiry - Date.now()) / 86400000);
}

// ─── Output Formatters ────────────────────────────────────────────────────────

function statusIcon(result) {
  if (result.error) return '✗';
  if (result.chain.length > 0) return '↪';
  if (result.statusCode >= 200 && result.statusCode < 300) return '✓';
  if (result.statusCode >= 400) return '✗';
  return '?';
}

function isHealthy(result) {
  return !result.error && result.statusCode >= 200 && result.statusCode < 300;
}

function isRedirecting(result) {
  return !result.error && result.chain.length > 0 && isHealthy(result);
}

function isBroken(result) {
  return result.error || (result.statusCode && result.statusCode >= 400);
}

function padEnd(str, len) {
  const s = String(str);
  return s + ' '.repeat(Math.max(0, len - s.length));
}

function formatTableRow(result, opts) {
  const icon = statusIcon(result);
  const code = result.error ? result.error : String(result.statusCode);
  const url = result.url;
  const time = result.responseTime + 'ms';
  let extra = '';

  if (result.chain.length > 0) {
    const last = result.chain[result.chain.length - 1];
    const to =
      result.finalUrl !== result.url ? ' → ' + result.finalUrl.replace(/^https?:\/\/[^/]+/, '') : '';
    extra += to;
  }

  if (opts.checkSsl && result.sslExpiry) {
    const days = sslDaysLeft(result.sslExpiry);
    if (days !== null) extra += `  SSL: ${days} days`;
  }

  return `  ${icon}  ${padEnd(code, 4)} ${padEnd(url, 50)} ${padEnd(time, 8)}${extra}`;
}

function printTable(results, opts) {
  const bar = '━'.repeat(54);
  process.stdout.write(`\n${bar}\n\n`);
  for (const r of results) {
    if (opts.onlyErrors && !isBroken(r)) continue;
    process.stdout.write(formatTableRow(r, opts) + '\n');
  }
}

function printSummary(results) {
  const total = results.length;
  const healthy = results.filter(isHealthy).length;
  const broken = results.filter(isBroken).length;
  const redirecting = results.filter(isRedirecting).length;
  const times = results.filter((r) => r.responseTime).map((r) => r.responseTime);
  const avg = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;

  const sslWarnings = results.filter((r) => {
    const d = sslDaysLeft(r.sslExpiry);
    return d !== null && d < 30;
  });

  const bar = '━'.repeat(54);
  process.stdout.write(`\nSummary: ${healthy} healthy · ${broken} broken · avg ${avg}ms\n`);
  if (redirecting > 0) process.stdout.write(`Redirects: ${redirecting}\n`);
  if (sslWarnings.length > 0) {
    process.stdout.write(`SSL warnings: ${sslWarnings.length} cert(s) expiring < 30 days\n`);
  }
  process.stdout.write(`${bar}\n`);
}

function printJson(results, opts) {
  const out = opts.onlyErrors ? results.filter(isBroken) : results;
  process.stdout.write(
    JSON.stringify(
      out.map((r) => ({
        url: r.url,
        finalUrl: r.finalUrl,
        statusCode: r.statusCode,
        error: r.error,
        redirectChain: r.chain,
        responseTimeMs: r.responseTime,
        sslExpiry: r.sslExpiry ? r.sslExpiry.toISOString() : null,
        sslDaysLeft: sslDaysLeft(r.sslExpiry),
        healthy: isHealthy(r),
      })),
      null,
      2
    ) + '\n'
  );
}

function printCsv(results, opts) {
  const out = opts.onlyErrors ? results.filter(isBroken) : results;
  process.stdout.write(
    'url,finalUrl,statusCode,error,redirects,responseTimeMs,sslExpiry,sslDaysLeft,healthy\n'
  );
  for (const r of out) {
    const row = [
      r.url,
      r.finalUrl,
      r.statusCode ?? '',
      r.error ?? '',
      r.chain.length,
      r.responseTime,
      r.sslExpiry ? r.sslExpiry.toISOString() : '',
      sslDaysLeft(r.sslExpiry) ?? '',
      isHealthy(r) ? 'true' : 'false',
    ]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(',');
    process.stdout.write(row + '\n');
  }
}

// ─── Progress ─────────────────────────────────────────────────────────────────

function writeProgress(done, total, url) {
  const bar = '#'.repeat(Math.floor((done / total) * 20)).padEnd(20, '·');
  const short = url.length > 40 ? url.slice(0, 37) + '...' : url;
  process.stderr.write(`\r  [${bar}] ${done}/${total}  ${short.padEnd(43)}`);
  if (done === total) process.stderr.write('\n');
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  const opts = parseArgs(process.argv);

  // Collect URLs
  let urls = [...opts.urls];

  if (opts.file) {
    const lines = readFileSync(opts.file, 'utf8')
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'));
    urls.push(...lines);
  }

  if (opts.sitemap) {
    process.stderr.write(`Fetching sitemap: ${opts.sitemap}\n`);
    const sitemapUrls = await getSitemapUrls(opts.sitemap, opts.timeout);
    process.stderr.write(`Found ${sitemapUrls.length} URLs in sitemap\n`);
    urls.push(...sitemapUrls);
  }

  // Deduplicate
  urls = [...new Set(urls)];

  if (urls.length === 0) {
    process.stderr.write('No URLs provided. Use --help for usage.\n');
    process.exit(1);
  }

  const label = urls.length === 1 ? '1 URL' : `${urls.length} URLs`;
  process.stderr.write(`url-health · checking ${label}\n`);

  const results = [];

  const tasks = urls.map((url) => async () => {
    let normalUrl = url;
    if (!/^https?:\/\//i.test(url)) normalUrl = 'https://' + url;
    const result = await checkUrl(normalUrl, opts.timeout);
    return result;
  });

  await pool(tasks, opts.concurrency, (result, done, total) => {
    results.push(result);
    writeProgress(done, total, result.url);
  });

  // Sort: errors first, then by original order
  results.sort((a, b) => {
    const aErr = isBroken(a) ? 0 : 1;
    const bErr = isBroken(b) ? 0 : 1;
    return aErr - bErr;
  });

  if (opts.format === 'json') {
    printJson(results, opts);
  } else if (opts.format === 'csv') {
    printCsv(results, opts);
  } else {
    printTable(results, opts);
    printSummary(results);
  }

  // Exit code 1 if any broken
  if (results.some(isBroken)) process.exit(1);
}

main().catch((err) => {
  process.stderr.write('Fatal error: ' + err.message + '\n');
  process.exit(1);
});
