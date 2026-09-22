# Source review — url-health

## Revision and method

Inspected public commit: [`968bc0da852cae88be987e6652f8d8330c23c582`](https://github.com/NickCirv/url-health/commit/968bc0da852cae88be987e6652f8d8330c23c582). Source tree: `4ea8717012f6c90260b3f07f7b7afe33eb21b746`. Capture scope: all eligible text files; 6 of 6 eligible files.

This review read captured implementation and documentation. It did not install dependencies, execute project commands, call project APIs, check package publication or establish live CI status. Examples are source-derived, not captured execution transcripts.

## Claim ledger

| Claim | Evidence | Status |
| --- | --- | --- |
| Request TLS settings, redirect flow, sitemap extraction and exit predicate | [index.js](https://github.com/NickCirv/url-health/blob/968bc0da852cae88be987e6652f8d8330c23c582/index.js) | Verified in inspected source; execution unverified |

## Findings and verification gaps

HTTPS requests disable certificate rejection, so a healthy HTTP result is not proof of valid TLS trust. The exit predicate is narrower than “every result is 2xx”; unresolved 3xx results and expiry display are not necessarily failures. Sitemap extraction is simplified. It does not execute browser JavaScript or verify page content/business transactions.

The captured smoke test only asks Node to syntax-check the entrypoint. It does not exercise behavior, integrations or failure paths. Neither that test nor installation was run in this review.

| Dimension | Result |
| --- | --- |
| Purpose and documented commands | Partially verified: static source inspection |
| Clean installation and examples | Unverified |
| Test suite and live CI | Unverified |
| Performance and security guarantees | Unverified |
| Publication | Local documentation only |

## Documentation inventory

- [README.md](https://github.com/NickCirv/url-health/blob/968bc0da852cae88be987e6652f8d8330c23c582/README.md) — Rewritten; historic section anchors retained where practical.
- [LICENSE](https://github.com/NickCirv/url-health/blob/968bc0da852cae88be987e6652f8d8330c23c582/LICENSE) — protected document preserved unchanged.

## Captured source inventory

- [LICENSE](https://github.com/NickCirv/url-health/blob/968bc0da852cae88be987e6652f8d8330c23c582/LICENSE) — Git blob `05b804beeec7d1a6c933d087387ba4adf6463d93`.
- [README.md](https://github.com/NickCirv/url-health/blob/968bc0da852cae88be987e6652f8d8330c23c582/README.md) — Git blob `9534d4c04f72cb6b426595f4092cd8c422260b64`.
- [package.json](https://github.com/NickCirv/url-health/blob/968bc0da852cae88be987e6652f8d8330c23c582/package.json) — Git blob `ecdf5dddc8d1af3375e5f91183c5084b4464ad0c`.
- [.github/workflows/ci.yml](https://github.com/NickCirv/url-health/blob/968bc0da852cae88be987e6652f8d8330c23c582/.github/workflows/ci.yml) — Git blob `44515034a394670de44454a7a1bd2c7ef0c9836e`.
- [index.js](https://github.com/NickCirv/url-health/blob/968bc0da852cae88be987e6652f8d8330c23c582/index.js) — Git blob `72febc8631972fcf15f7a5fc2348d30b9171dec1`.
- [test/smoke.test.js](https://github.com/NickCirv/url-health/blob/968bc0da852cae88be987e6652f8d8330c23c582/test/smoke.test.js) — Git blob `ebbccaaf2583b4850575f835313e4b0afd21bff7`.

## Scope boundary

Capture excludes lockfiles, binary artwork, generated output, vendored dependencies and files above the acquisition size limit. The tree records their existence; no verification claim is made for omitted content. Protected documents and historical records are not replaced.

## Reference coverage

Added [command reference](REFERENCE.md) from the argument parser, command handlers and source-defined help at the pinned revision. README examples remain unexecuted.

## Editorial parser reconciliation

The isBroken predicate drives --only-errors and selects transport errors or status >=400; source help claiming every non-2xx result is broader than implementation.
