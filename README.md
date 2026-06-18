![url-health — bulk URL health checker for status codes, redirects, response time, and SSL expiry](assets/banner.png)

<div align="center">

**Audit every URL in your project in one command. Status codes, redirect chains, response times, SSL expiry — no dependencies.**

![license](https://img.shields.io/badge/license-MIT-blue?labelColor=0B0A09)
![dependencies](https://img.shields.io/badge/dependencies-0-brightgreen?labelColor=0B0A09)
![node](https://img.shields.io/badge/node-%3E%3D18-brightgreen?labelColor=0B0A09)
![formats](https://img.shields.io/badge/output-table%20%7C%20json%20%7C%20csv-34D399?labelColor=0B0A09)

</div>

---

Pass a URL, a file of URLs, or a sitemap and `url-health` checks them all in parallel — reporting HTTP status, redirect chains, response time, and SSL certificate expiry. Exit code is `1` if anything is broken, so it drops cleanly into CI.

```
url-health · checking 24 URLs
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ✓  200  https://example.com                    42ms
  ↪  301  https://example.com/old                12ms   → /new
  ✗  404  https://example.com/missing            38ms
  ✓  200  https://api.example.com               156ms   SSL: 89 days

Summary: 20 healthy · 3 broken · avg 78ms
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

## Install

No install required — runs straight from GitHub with zero dependencies:

```bash
npx github:NickCirv/url-health
```

## Usage

```bash
# Check a single URL
npx github:NickCirv/url-health https://example.com

# Check all URLs from a file (one per line, # for comments)
npx github:NickCirv/url-health --file urls.txt

# Parse a sitemap and check every URL in it
npx github:NickCirv/url-health --sitemap https://example.com/sitemap.xml

# Show SSL expiry, output as JSON, 10 parallel workers
npx github:NickCirv/url-health --file urls.txt --check-ssl --format json --concurrency 10

# CI: only print failures, exit 1 if any broken
npx github:NickCirv/url-health --sitemap https://example.com/sitemap.xml --only-errors
```

## Flags

| Flag | Short | Description |
|------|-------|-------------|
| `--file <path>` | `-f` | File of URLs to check (one per line, `#` comments skipped) |
| `--sitemap <url>` | `-s` | Sitemap URL — parses `<loc>` entries, handles sitemap indexes |
| `--timeout <ms>` | `-t` | Request timeout in ms (default: `10000`) |
| `--concurrency <n>` | `-c` | Parallel checks (default: `5`) |
| `--only-errors` | | Print only non-2xx results |
| `--check-ssl` | | Show SSL certificate expiry in days |
| `--format <fmt>` | | Output format: `table` (default), `json`, `csv` |
| `--help` | `-h` | Show help |

## What it checks

For every URL, `url-health` reports:

- **HTTP status code** — 2xx, 3xx, 4xx, 5xx, or connection error
- **Redirect chain** — each hop and final destination (follows up to 10 redirects)
- **Response time** — cumulative across all hops in ms
- **SSL expiry** — days until certificate expires (with `--check-ssl`); warns when < 30 days

Input is deduplicated automatically. URLs without a scheme (`example.com`) are treated as `https://`.

## Output formats

```bash
# Pipe JSON output to jq for scripting
npx github:NickCirv/url-health --file urls.txt --format json | jq '[.[] | select(.healthy == false)]'

# CSV export for spreadsheet analysis
npx github:NickCirv/url-health --sitemap https://example.com/sitemap.xml --format csv > report.csv
```

JSON output includes: `url`, `finalUrl`, `statusCode`, `error`, `redirectChain`, `responseTimeMs`, `sslExpiry`, `sslDaysLeft`, `healthy`.

## CI usage

Exit code is `1` if any URL is broken, `0` if all healthy:

```yaml
- name: Audit URL health
  run: npx github:NickCirv/url-health --sitemap https://example.com/sitemap.xml --only-errors
```

## What it is NOT

- **Not a monitoring service.** It runs on demand — use a cron job or CI schedule for ongoing monitoring.
- **Not a crawler.** It checks URLs you provide; it does not discover links by crawling pages.
- **Not a full SSL auditor.** It reports days until expiry only — it does not check cipher suites, certificate chains, or HSTS headers.

---

<div align="center">
<sub>Zero dependencies · Node 18+ · MIT · by <a href="https://github.com/NickCirv">NickCirv</a></sub>
</div>
