![url-health — Nicholas Ashkar editorial artwork](assets/nicholas-ashkar/banner.png)

# url-health

Check HTTP status, redirects and response timing for a URL list.

Accepts direct URLs, newline-separated files or sitemap inputs and emits table/JSON/CSV output. Optional certificate expiry display adds a basic TLS date signal.


<a id="install"></a>

## Quickstart

Package runtime requirement: Node.js `>=20`. Git is needed to obtain this pinned source checkout.

```bash
git clone https://github.com/NickCirv/url-health.git
cd url-health
git checkout 968bc0da852cae88be987e6652f8d8330c23c582
node index.js --help
```

This source-derived example has not been executed in this review. Help is local. The following URL check makes network requests.




<a id="flags"></a>

<a id="what-it-checks"></a>

<a id="output-formats"></a>

## Usage

```bash
node index.js https://example.com --format json
node index.js --file urls.txt --check-ssl --concurrency 5
node index.js --sitemap https://your-domain.example/sitemap.xml --only-errors
```

Request timeout is in milliseconds. The final exit is 1 for recorded errors or HTTP status 400+, while `--only-errors` filters the display.

[Command reference](docs/REFERENCE.md) covers arguments, modes and output controls.


<a id="what-it-is-not"></a>

## Behavior and limits

HTTPS requests disable certificate rejection, so a healthy HTTP result is not proof of valid TLS trust. The exit predicate is narrower than “every result is 2xx”; unresolved 3xx results and expiry display are not necessarily failures. Sitemap extraction is simplified. It does not execute browser JavaScript or verify page content/business transactions.


<a id="ci-usage"></a>

## Development

Declared package scripts:

| Script | Command |
| --- | --- |
| `test` | `node --test` |

The smoke test syntax-checks the entrypoint; it does not exercise CLI behavior or integrations.

## Research

[Source review and claim ledger](docs/RESEARCH.md) records revision `968bc0da852c`, inspected files and verification gaps.

## License and attribution

Protected license and attribution files remain unchanged: [LICENSE](https://github.com/NickCirv/url-health/blob/968bc0da852cae88be987e6652f8d8330c23c582/LICENSE).

[Artwork credits](assets/nicholas-ashkar/CREDITS.md) · [Nicholas Ashkar — consulting](https://nicholashkar.com/#oxblood-contact)
