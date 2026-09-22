# Command reference

Use `node index.js` from the pinned source checkout described in the [README](../README.md). The entries below describe the inspected implementation.

| Command or argument | Behavior |
| --- | --- |
| `URL [URL...]` | Check one or more URLs. |
| `-f, --file PATH` | Add URLs from a newline-separated file. |
| `-s, --sitemap URL` | Fetch a sitemap and check the extracted URLs. |
| `-t, --timeout MS` | Set request timeout; defaults to 10000. |
| `-c, --concurrency N` | Set simultaneous checks; defaults to five. |
| `--only-errors` | Limit displayed results to transport errors and HTTP status 400 or higher; despite the help text, this does not include every non-2xx result. |
| `--check-ssl` | Include certificate expiry information; TLS certificate rejection remains disabled. |
| `--format FORMAT` | Select table, json or csv output. |
| `Exit behavior` | Transport failures and final HTTP statuses of 400 or higher fail; certificate expiry is informational rather than an independent failure predicate. |

For prerequisites, file writes, external services and known limitations, see [Behavior and limits](../README.md#behavior-and-limits).

Implementation: [index.js](https://github.com/NickCirv/url-health/blob/968bc0da852cae88be987e6652f8d8330c23c582/index.js); [review evidence](RESEARCH.md).
