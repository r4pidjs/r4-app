# Behavior checklist — r4 alpha.2 → alpha.3

This checklist records the behavior the app had on r4 `v0.0.1-alpha.2` (base
commit `9ddb8b4`). The tests were written and made green against alpha.2
*before* the alpha.3 upgrade was re-applied. The last column records whether
the same behavior still passes on alpha.3.

Legend: ✅ verified unchanged · ⚠ changed by the upgrade. Every ✅ below is
backed by an automated test in the normal suites (`node --test` or
`pnpm test:vrt`).

## Pages, routing, HTTP methods

| ID | Original alpha.2 behavior | Test | alpha.2 | alpha.3 |
| --- | --- | --- | --- | --- |
| P1 | `GET /` is a 200 HTML document with title, icon links, logo preload, import map, fingerprinted stylesheet, versioned router script, nav, root marker, h1/copy, counter + BFF islands | compat `home document keeps its complete baseline markup` | ✅ | ✅ |
| P2 | `GET /about` is a 200 page in the shared layout with its copy and Back home link, no islands | compat `about page keeps...` | ✅ | ✅ |
| P3 | `GET /stream` is a 200 HTML chunked response with `<h1>Stream</h1>`, path, streamed text, `no-transform` and no ETag | compat `stream page keeps...` | ✅ | ✅ |
| P4 | Unknown paths render the layout 404 with the path echoed, `no-store`, `x-cache: bypass`, no ETag | compat `unknown paths render layout 404...` | ✅ | ✅ |
| P5 | Trailing slash `/about/` is a 404 | compat `unknown paths render layout 404...` | ✅ | ✅ |
| P6 | Unknown `/api/*` paths fall through to the HTML 404 page | compat `unknown paths render layout 404...` | ✅ | ✅ |
| P7 | `HEAD /` returns document headers (incl. validators) and an empty body | compat `HEAD returns document headers...` | ✅ | ✅ |
| P8 | Wrong methods are 405 with `Allow`: POST `/`/`/api/health` → GET,HEAD; GET `/api/echo`/`/_rpc/bff.greet` → POST | compat `HTTP methods report 405...` | ✅ | ✅ |
| P9 | Dev-only endpoints (`dev.js`, `error`, `events`, `reload`, `rebuild`) are 404 in production | compat `development-only endpoints...` | ✅ | ✅ |

## Health, metrics, native APIs

| ID | Original alpha.2 behavior | Test | alpha.2 | alpha.3 |
| --- | --- | --- | --- | --- |
| H1 | `/healthz` is 200 text `r4 ok` | compat `healthz and api health keep...` | ✅ | ✅ |
| H2 | `/api/health` has `status`, package `version`, integer uptime and unix timestamp | compat `healthz and api health keep...` | ✅ | ✅ |
| H3 | `/api/metrics` exposes the renderer and cache counter shapes | compat `metrics and Prometheus endpoint...` | ✅ | ✅ |
| H4 | `/metrics` exposes the 9 documented Prometheus counters; render/cache values match `/api/metrics`; peak RSS is positive | compat `metrics and Prometheus endpoint...` | ✅ | ✅ |
| A1 | `/api/hello` returns plain text, trims names, defaults on empty input, accepts unicode | compat `native hello endpoint...` | ✅ | ✅ |
| A2 | `POST /api/echo` trims, reports character length and a unix timestamp | compat `native echo endpoint trims...` | ✅ | ✅ |
| A3 | `/api/echo` validation: empty → 422 `empty_message`; missing/non-string → 422; invalid JSON → 400; wrong/missing content type → 415 | compat `native echo endpoint rejects...` | ✅ | ✅ |

## Typed RPC (alpha.2 dev auth)

| ID | Original alpha.2 behavior | Test | alpha.2 | alpha.3 |
| --- | --- | --- | --- | --- |
| R1 | `POST /_rpc/bff.greet` with `Bearer r4` + `x-csrf-token: r4` → 200 typed greeting | compat `typed RPC accepts...`; features `typed RPC...` | ✅ | ✅ |
| R2 | Missing/wrong bearer → 401 `unauthorized` (`A valid bearer token is required`) | compat `typed RPC rejects...` | ✅ | ⚠ now 200 anonymously |
| R3 | Missing/wrong CSRF → 403 `forbidden` (`A valid CSRF token is required`) | compat `typed RPC rejects...` | ✅ | ⚠ now 200 anonymously |
| R4 | Empty/non-string name and invalid JSON → 400 `bad_request` | compat `typed RPC validates...` | ✅ | ✅ |
| R5 | Unknown RPC method → 404 `not_found` (`Unknown RPC method`) | compat `typed RPC validates...` | ✅ | ✅ |
| R6 | alpha.2 accepted any RPC content type (none or `text/plain` → 200) | compat `typed RPC accepted any content type...` | ✅ | ⚠ now 415 JSON-only |

## Assets, headers, caching

| ID | Original alpha.2 behavior | Test | alpha.2 | alpha.3 |
| --- | --- | --- | --- | --- |
| S1 | Brand assets are byte-identical to `app/static`, have right MIME, `max-age=86400`, and do not render | compat `brand assets...` | ✅ | ✅ |
| S2 | Import map contains every stable module entry and its 16-hex fingerprinted target; it is `no-cache` JSON | compat `import map has stable entries...` | ✅ | ✅ |
| S3 | Fingerprinted assets are immutable (1 year), ETag equals the fingerprint, `If-None-Match` → 304 | compat `fingerprinted assets...` | ✅ | ✅ |
| S4 | Stable asset paths are `no-cache` with an ETag and answer 304; CSS content type is text/css | compat `stable asset paths...` | ✅ | ✅ |
| S5 | Unknown/traversal asset paths are 404 `asset not found` | compat `unsafe or unknown asset paths...` | ✅ | ✅ |
| S6 | Versioned router and routes manifest are immutable and equal the stable `/__r4/router.js` / `/routes.json`; `/routes.json` matches the exact route manifest; router ETag → 304 | compat `router and route manifest...` | ✅ | ✅ |
| S7 | Security headers (nosniff, DENY, no-referrer, COOP/CORP, permissions-policy, CSP) are on all response classes | compat `security headers are applied...` | ✅ | ✅ |
| S8 | CSP contains the SHA-256 hash of the exact inline import-map bytes and the documented directives | compat `the CSP hashes...` | ✅ | ✅ |
| S9 | ISR: first `/about?query` is `miss` and renders once; the second is `fresh`, no render, one cache hit, same ETag | compat `ISR cache misses...` | ✅ | ✅ |
| S10 | alpha.2 query cache key order is canonical: `?a=1&b=2` and `?b=2&a=1` share one entry | compat `ISR query cache keys ignore parameter order...` | ✅ | ⚠ now order-sensitive |
| S11 | Distinct query strings create distinct cache entries | compat `distinct query strings...` | ✅ | ✅ |
| S12 | 404 no-store responses bypass the cache both times and have no ETag | compat `404 responses bypass...` | ✅ | ✅ |
| S13 | HTML ETag is the SHA-256 of the exact identity body; gzip gets a different ETag; Vary includes accept-encoding; content-length matches | compat `HTML responses carry a strong ETag...` | ✅ | ✅ |

## Browser behavior and dev loop

| ID | Original alpha.2 behavior | Test | alpha.2 | alpha.3 |
| --- | --- | --- | --- | --- |
| U1 | Counter island hydrates and increments after click | behavior `the counter island hydrates...` | ✅ | ⚠ timing (works; test waits) |
| U2 | BFF island reads `/api/health` and reports ok | behavior `the BFF island reads...` | ✅ | ✅ |
| U3 | Client navigation swaps to About without a reload | behavior `client navigation swaps...` | ✅ | ✅ |
| U4 | The BFF island shows `Hello, browser, from typed RPC` | behavior `the BFF island shows...` | ✅ | ✅ |
| U5 | The counter activates with the keyboard (focus + Enter) | behavior `the counter responds...` | ✅ | ✅ |
| U6 | Browser Back/Forward replays client navigation and updates the title | behavior `browser back and forward...` | ✅ | ✅ |
| U7 | End-to-end flow: counter, API panel, navigation, fresh island on return, 404, no console/page errors | flow `end to end...` | ✅ | ✅ |
| U8 | Four page snapshots (home, about, stream, 404) | pages `*.spec.ts` | ✅ | ✅ |
| U9 | `r4 dev` serves the dev channel and rebuilds/restores a source edit | dev `dev serves...` | ✅ | ✅ |

## Extra checks

| ID | Original alpha.2 behavior | Test | alpha.2 | alpha.3 |
| --- | --- | --- | --- | --- |
| X1 | Generated views and RPC types do not drift (`views --check`, `typegen --check`) | `pnpm test:codegen` | ✅ | ✅ |
| X2 | TypeScript typecheck is clean | `pnpm typecheck` | ✅ | ✅ |

Baseline run: `pnpm test` — 51 node tests (22 existing + 29 compatibility), 1 dev
test, codegen checks; `pnpm test:vrt` — 11 Playwright tests; `pnpm typecheck`.

After-upgrade results are filled in below once alpha.3 is re-applied.

## After-alpha.3 result

Re-applied alpha.3 over the alpha.2-written suite. Running the unchanged
baseline compatibility suite against alpha.3 gave **26 pass, 3 fail**. Each
failure maps to an upstream alpha.3 contract change:

- **R2/R3 — RPC security model.** alpha.3 routes default to authenticated and a
  production `RpcRouter::new` has no authorizer (the alpha.2 dev authorizer is
  forbidden in production). The read-only greeting is explicitly `.anonymous()`
  as part of the upgrade; it now answers 200 without credentials or CSRF when
  given JSON. Responses also add `cache-control: no-store`.
- **R6 — RPC content type.** alpha.3 requires `application/json`
  (`application/json; charset=utf-8` is accepted). A missing or `text/plain`
  content type is 415 `{"ok":false,"error":{"code":"bad_request","message":"Expected application/json"}}`.
- **S10 — ISR query cache key.** alpha.3 keeps the query string as sent:
  `?a=1&b=2` and `?b=2&a=1` are two entries (both miss), while alpha.2
  canonicalized order and the second was a hit. Correctness is unchanged; only
  reuse of entries with reordered query parameters is lost.

One timing consequence: the original VRT hydration test clicked immediately
after `load`. On alpha.2 hydration had already finished at that point (3/3 fresh
browser contexts), while alpha.3 hydration finished ~86–112 ms after `load`
(3/3 fresh contexts), so the click was lost (5/5 repeated runs failed). The
import map and client modules are byte-identical; the delay is consistent with
alpha.3's much slower asset-server response (see the -95% CSS result). Waiting for
the existing `data-island="counter"[data-hydrated]` marker, as the other tests
already do, makes it pass 11/11 on alpha.3. This is a timing change, not a
lost behavior.

After the three changed expectations were rewritten to assert the alpha.3
contract (their names say so), all suites are green on both sides of the
comparison:

| Suite | alpha.2 | alpha.3 |
| --- | --- | --- |
| `node --test` (http + features + compat) | 51 pass | 51 pass (3 compat expectations updated for alpha.3) |
| `pnpm test:dev` | 1 pass | 1 pass |
| `pnpm test:codegen` | pass | pass |
| `pnpm typecheck` | pass | pass |
| `pnpm test:vrt` | 11 pass | 11 pass (original hydration test now waits for the marker) |

Summary: **41 checklist items unchanged, 5 upstream/timing changes
(4 upstream contract changes: R2, R3, R6, S10; 1 timing-only: U1); 0 unexplained
regressions.**

### alpha.4 check

Re-ran the same suites after the `v0.0.1-alpha.4` pin bump: 51 node tests, the
dev-supervisor test, codegen checks, `pnpm typecheck`, `cargo fmt --check`, and
11 Playwright tests pass. No new behavior differences were observed in the
existing tests; measurements are in `benchmarks/results/alpha.4.json`.

### alpha.5 check

Re-ran the same suites after `v0.0.1-alpha.5`: 52 node tests, the dev-supervisor
test, codegen checks, `pnpm typecheck`, `cargo fmt --check`, and 11 Playwright
tests pass. No behavior differences were observed. Measurements are in
`benchmarks/results/alpha.5.json`.
