# Behavior checklist — r4 alpha.2 → alpha.3

This checklist records the behavior the app had on r4 `v0.0.1-alpha.2` (base
commit `9ddb8b4`). The tests were written and made green against alpha.2
*before* the alpha.3 upgrade was re-applied. The last column records whether
the same behavior still passes on alpha.3.

Legend: ✅ verified unchanged · ⚠ changed by the upgrade · ❌ broken ·
pending = alpha.3 not re-applied yet. Every ✅ below is backed by an automated
test in the normal suites (`node --test` or `pnpm test:vrt`).

## Pages, routing, HTTP methods

| ID | Original alpha.2 behavior | Test | alpha.2 | alpha.3 |
| --- | --- | --- | --- | --- |
| P1 | `GET /` is a 200 HTML document with title, icon links, logo preload, import map, fingerprinted stylesheet, versioned router script, nav, root marker, h1/copy, counter + BFF islands | compat `home document keeps its complete baseline markup` | ✅ | pending |
| P2 | `GET /about` is a 200 page in the shared layout with its copy and Back home link, no islands | compat `about page keeps...` | ✅ | pending |
| P3 | `GET /stream` is a 200 HTML chunked response with `<h1>Stream</h1>`, path, streamed text, `no-transform` and no ETag | compat `stream page keeps...` | ✅ | pending |
| P4 | Unknown paths render the layout 404 with the path echoed, `no-store`, `x-cache: bypass`, no ETag | compat `unknown paths render layout 404...` | ✅ | pending |
| P5 | Trailing slash `/about/` is a 404 | compat `unknown paths render layout 404...` | ✅ | pending |
| P6 | Unknown `/api/*` paths fall through to the HTML 404 page | compat `unknown paths render layout 404...` | ✅ | pending |
| P7 | `HEAD /` returns document headers (incl. validators) and an empty body | compat `HEAD returns document headers...` | ✅ | pending |
| P8 | Wrong methods are 405 with `Allow`: POST `/`/`/api/health` → GET,HEAD; GET `/api/echo`/`/_rpc/bff.greet` → POST | compat `HTTP methods report 405...` | ✅ | pending |
| P9 | Dev-only endpoints (`dev.js`, `error`, `events`, `reload`, `rebuild`) are 404 in production | compat `development-only endpoints...` | ✅ | pending |

## Health, metrics, native APIs

| ID | Original alpha.2 behavior | Test | alpha.2 | alpha.3 |
| --- | --- | --- | --- | --- |
| H1 | `/healthz` is 200 text `r4 ok` | compat `healthz and api health keep...` | ✅ | pending |
| H2 | `/api/health` has `status`, package `version`, integer uptime and unix timestamp | compat `healthz and api health keep...` | ✅ | pending |
| H3 | `/api/metrics` exposes the renderer and cache counter shapes | compat `metrics and Prometheus endpoint...` | ✅ | pending |
| H4 | `/metrics` exposes the 9 documented Prometheus counters; render/cache values match `/api/metrics`; peak RSS is positive | compat `metrics and Prometheus endpoint...` | ✅ | pending |
| A1 | `/api/hello` returns plain text, trims names, defaults on empty input, accepts unicode | compat `native hello endpoint...` | ✅ | pending |
| A2 | `POST /api/echo` trims, reports character length and a unix timestamp | compat `native echo endpoint trims...` | ✅ | pending |
| A3 | `/api/echo` validation: empty → 422 `empty_message`; missing/non-string → 422; invalid JSON → 400; wrong/missing content type → 415 | compat `native echo endpoint rejects...` | ✅ | pending |

## Typed RPC (alpha.2 dev auth)

| ID | Original alpha.2 behavior | Test | alpha.2 | alpha.3 |
| --- | --- | --- | --- | --- |
| R1 | `POST /_rpc/bff.greet` with `Bearer r4` + `x-csrf-token: r4` → 200 typed greeting | compat `typed RPC accepts...`; features `typed RPC...` | ✅ | pending |
| R2 | Missing/wrong bearer → 401 `unauthorized` (`A valid bearer token is required`) | compat `typed RPC rejects...` | ✅ | pending |
| R3 | Missing/wrong CSRF → 403 `forbidden` (`A valid CSRF token is required`) | compat `typed RPC rejects...` | ✅ | pending |
| R4 | Empty/non-string name and invalid JSON → 400 `bad_request` | compat `typed RPC validates...` | ✅ | pending |
| R5 | Unknown RPC method → 404 `not_found` (`Unknown RPC method`) | compat `typed RPC validates...` | ✅ | pending |
| R6 | alpha.2 accepted any RPC content type (none or `text/plain` → 200) | compat `typed RPC accepted any content type...` | ✅ | pending |

## Assets, headers, caching

| ID | Original alpha.2 behavior | Test | alpha.2 | alpha.3 |
| --- | --- | --- | --- | --- |
| S1 | Brand assets are byte-identical to `app/static`, have right MIME, `max-age=86400`, and do not render | compat `brand assets...` | ✅ | pending |
| S2 | Import map contains every stable module entry and its 16-hex fingerprinted target; it is `no-cache` JSON | compat `import map has stable entries...` | ✅ | pending |
| S3 | Fingerprinted assets are immutable (1 year), ETag equals the fingerprint, `If-None-Match` → 304 | compat `fingerprinted assets...` | ✅ | pending |
| S4 | Stable asset paths are `no-cache` with an ETag and answer 304; CSS content type is text/css | compat `stable asset paths...` | ✅ | pending |
| S5 | Unknown/traversal asset paths are 404 `asset not found` | compat `unsafe or unknown asset paths...` | ✅ | pending |
| S6 | Versioned router and routes manifest are immutable and equal the stable `/__r4/router.js` / `/routes.json`; `/routes.json` matches the exact route manifest; router ETag → 304 | compat `router and route manifest...` | ✅ | pending |
| S7 | Security headers (nosniff, DENY, no-referrer, COOP/CORP, permissions-policy, CSP) are on all response classes | compat `security headers are applied...` | ✅ | pending |
| S8 | CSP contains the SHA-256 hash of the exact inline import-map bytes and the documented directives | compat `the CSP hashes...` | ✅ | pending |
| S9 | ISR: first `/about?query` is `miss` and renders once; the second is `fresh`, no render, one cache hit, same ETag | compat `ISR cache misses...` | ✅ | pending |
| S10 | alpha.2 query cache key order is canonical: `?a=1&b=2` and `?b=2&a=1` share one entry | compat `ISR query cache keys ignore parameter order...` | ✅ | pending |
| S11 | Distinct query strings create distinct cache entries | compat `distinct query strings...` | ✅ | pending |
| S12 | 404 no-store responses bypass the cache both times and have no ETag | compat `404 responses bypass...` | ✅ | pending |
| S13 | HTML ETag is the SHA-256 of the exact identity body; gzip gets a different ETag; Vary includes accept-encoding; content-length matches | compat `HTML responses carry a strong ETag...` | ✅ | pending |

## Browser behavior and dev loop

| ID | Original alpha.2 behavior | Test | alpha.2 | alpha.3 |
| --- | --- | --- | --- | --- |
| U1 | Counter island hydrates and increments after click | behavior `the counter island hydrates...` | ✅ | pending |
| U2 | BFF island reads `/api/health` and reports ok | behavior `the BFF island reads...` | ✅ | pending |
| U3 | Client navigation swaps to About without a reload | behavior `client navigation swaps...` | ✅ | pending |
| U4 | The BFF island shows `Hello, browser, from typed RPC` | behavior `the BFF island shows...` | ✅ | pending |
| U5 | The counter activates with the keyboard (focus + Enter) | behavior `the counter responds...` | ✅ | pending |
| U6 | Browser Back/Forward replays client navigation and updates the title | behavior `browser back and forward...` | ✅ | pending |
| U7 | End-to-end flow: counter, API panel, navigation, fresh island on return, 404, no console/page errors | flow `end to end...` | ✅ | pending |
| U8 | Four page snapshots (home, about, stream, 404) | pages `*.spec.ts` | ✅ | pending |
| U9 | `r4 dev` serves the dev channel and rebuilds/restores a source edit | dev `dev serves...` | ✅ | pending |

## Extra checks

| ID | Original alpha.2 behavior | Test | alpha.2 | alpha.3 |
| --- | --- | --- | --- | --- |
| X1 | Generated views and RPC types do not drift (`views --check`, `typegen --check`) | `pnpm test:codegen` | ✅ | pending |
| X2 | TypeScript typecheck is clean | `pnpm typecheck` | ✅ | pending |

Baseline run: `pnpm test` — 51 node tests (22 existing + 29 compatibility), 1 dev
test, codegen checks; `pnpm test:vrt` — 11 Playwright tests; `pnpm typecheck`.

After-upgrade results are filled in below once alpha.3 is re-applied.
