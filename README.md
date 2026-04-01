![Banner](banner.svg)

# url-health
> Bulk URL health checker. Status, redirects, response time, SSL expiry.

```bash
npx url-health https://example.com
npx url-health --file urls.txt
```

```
url-health · checking 24 URLs
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  ✓  200  https://example.com            42ms
  ↪  301  https://example.com/old        12ms  → /new
  ✗  404  https://example.com/missing    38ms
  ✓  200  https://api.example.com       156ms  SSL: 89 days

Summary: 20 healthy · 3 broken · avg 78ms
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

## Commands
| Command | Description |
|---------|-------------|
| `url-health <url>` | Check a single URL |
| `--file <path>` | Check from file |
| `--sitemap <url>` | Parse sitemap.xml |
| `--concurrency N` | Parallel checks |
| `--only-errors` | Show only failures |
| `--check-ssl` | Show SSL expiry |

## Install
```bash
npx url-health
npm install -g url-health
```

---
**Zero dependencies** · **Node 18+** · Made by [NickCirv](https://github.com/NickCirv) · MIT
