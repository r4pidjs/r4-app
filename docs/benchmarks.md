# r4 upgrade benchmarks: alpha.2 → alpha.5

Measured 2026-12-27/28 on an Apple M1 Max (10 logical CPUs, 64 GB RAM, macOS
27.3.1). This report holds the current alpha.5 re-measurement first, then the
alpha.4 and alpha.3 upgrade records. All numbers come from `benchmarks/run.mjs`
unless a section says otherwise.

## Equivalent-app CPU and peak RSS probe (2027-01-01)

A supplementary probe on 2027-01-01 monitored the same five equivalent-app servers
as the 2026-12-28 smoke test, on the same Apple M1 Max: r4 10 V8 lanes, r4 one lane,
Remix 3.5.0, Astro 7.5.3 and React Router 8.5.5. The 2026-12-28 run recorded throughput
and latency only; this probe adds server CPU per request and peak RSS. Raw data:
`benchmarks/results/equivalent-app-cpu-mem.json`.

Method: all five servers remained up; one 3 s warm-up per target, then three 10 s
load rounds in rotated order with 1.5 s gaps (oha 1.17.0, 32 connections, two
worker threads, compression disabled, `Accept: text/html`, `GET /cart`). CPU is
the server process's user + system time from `ps -o time=` before and after each
round, divided by that round's requests. Peak RSS is the maximum of `ps -o rss=`
samples taken every 50 ms during the round. Values are medians of three rounds;
every trial had success rate 1.0.

| Target | Median req/s | CPU ms/request | Peak RSS (MiB) |
| --- | ---: | ---: | ---: |
| r4, 10 V8 workers | 35,611.3 | 0.135 | 136.8 |
| r4, 1 V8 worker | 25,313.1 | 0.074 | 47.9 |
| Remix 3 3.5.0 | 11,914.9 | 0.080 | 291.1 |
| Astro 7.5.3 | 4,831.8 | 0.225 | 286.0 |
| React Router 8.5.5 | 3,810.0 | 0.326 | 274.3 |

The r4 ten-lane process peaked at 136.8 MiB — less than half the 274–291 MiB of
the three Node targets — at 0.135 ms CPU per request. Remix 3 was lower at
0.080 ms CPU per request but served 11,915 req/s, about one third of r4's 35,611.
This probe's req/s is lower than the 2026-12-28 run (35,611 vs 41,617 for r4);
local runs vary, so keep the original throughput table and this probe separate.
One Remix 3 trial fell to 5,839.6 req/s; the three-round median is 11,914.9.

The website's `/benchmarks#cpu-memory` section also shows alpha.5's CPU per request
(from the paired alpha.4-vs-alpha.5 probe) and peak RSS (from `alpha.5.json`).

## alpha.5 — compile-path fix (latest)

r4 `v0.0.1-alpha.5` fixes the alpha.4 compile-path regression and adds shared,
bounded asset caches. `validated_file()` now returns the opened handle on a
cache miss so `load()` reads that descriptor instead of opening the file again;
validation and compiled caches are shared across `AssetServer` instances for
the same root. No app-side workaround is involved.

| Scenario | alpha.2 baseline | alpha.4 | alpha.5 | alpha.5 vs alpha.4 |
| --- | ---: | ---: | ---: | ---: |
| ssr-uncached | 1,980.4 | 3,794.2 | 13,419.2 | +253.7% |
| ssr-cached | 2,131.1 | 4,144.0 | 37,917.3 | +815.0% |
| stream | 14,673.1 | 13,827.6 | 11,732.1 | −15.2% |
| api-health | 80,639.2 | 83,123.3 | 82,651.6 | −0.6% |
| static-stylesheet | 68,998.4 | 76,351.4 | 83,183.3 | +8.9% |

Medians of 3 runs (16 connections, 10s after 2s warm-up), from
`benchmarks/results/alpha.5.json`; all 15 load runs had success rate 1 and zero
warnings. Versus the alpha.2 baseline the final tree is +577.6% uncached SSR,
+1679.2% cached SSR, +20.6% static CSS and +2.5% `/api/health`; stream is
−20.0% in this run. Lighthouse scores stay 100 for Performance / Accessibility
/ Best Practices (SEO 91; 90 for `/stream`); server response time is 4/0/1/0/2
ms vs alpha.4's 7/4/6/1/4 ms.

A same-conditions paired probe (`benchmarks/results/alpha.4-vs-alpha.5-probe.json`:
3 rounds, 4s, 16 connections, alternating order) confirms the fix:

| Scenario | alpha.4 req/s | alpha.5 req/s | change | CPU ms/req α4 → α5 |
| --- | ---: | ---: | ---: | ---: |
| ssr-cached | 4,423.7 | 48,688.7 | +1000.6% | 0.587 → 0.145 (−75.3%) |
| ssr-uncached | 3,910.9 | 15,787.2 | +303.7% | 1.015 → 0.498 (−50.9%) |
| stream | 15,180.2 | 14,719.8 | −3.0% | 0.495 → 0.508 (+2.6%) |
| api-health | 86,531.1 | 89,620.3 | +3.6% | 0.031 → 0.031 |
| static-stylesheet | 84,080.7 | 82,775.6 | −1.6% | 0.047 → 0.047 |

The alpha.4 regression is fixed. A stream-only follow-up on alpha.5
(`benchmarks/results/alpha.5-stream-recheck.json`; 3 trials, same harness
options) gave 14,284.1, 15,256.4 and 14,809 req/s, median 14,809. That is above
the alpha.4 full-run median (13,827.6) and in the alpha.2 baseline range, so the
full-run stream −15.2% did not reproduce. The paired probe still measured a
small stream delta: −3.0% throughput and +2.6% CPU per request.

The remaining small movements are quality-gate flags: peak RSS `ssr-cached`
115.4 → 121.1 MiB (+4.9%), with smaller increases on three other scenarios and
stream lower; release binary 85,484,608 → 85,504,208 B (+19,600 B, +0.02%; app
manifest 266 → 285 B; server bundle unchanged); desktop LCP 169.3 → 171.4 ms
(+1.2%). The owner accepted these remaining flags after review on 2026-12-28
and asked to proceed.

Provenance: `alpha.5.json` was recorded before the alpha.5 pin was committed.
Its `git.commit` is therefore `e2400d5`, and `git.status` lists the six edited
source/pin files that became `88f2af9`. No app code changed after that capture.
The stream-only recheck was recorded at clean `88f2af9`.


## alpha.4 — asset-validation cache fix

r4 `v0.0.1-alpha.4` adds an asset-validation cache. Repinning the app to it
and rerunning the same harness confirmed that the static-stylesheet
regression is fixed, but page SSR regressed versus alpha.3.

| Scenario | alpha.2 baseline | alpha.4 | change | p50 ms before → after |
| --- | ---: | ---: | ---: | ---: |
| ssr-uncached | 1,980.4 | 3,794.2 | +91.6% | 7.88 → 3.99 |
| ssr-cached | 2,131.1 | 4,144.0 | +94.5% | 7.56 → 3.80 |
| stream | 14,673.1 | 13,827.6 | −5.8% | 0.79 → 0.85 |
| api-health | 80,639.2 | 83,123.3 | +3.1% | 0.19 → 0.18 |
| static-stylesheet | 68,998.4 | 76,351.4 | +10.7% | 0.21 → 0.20 |

Medians of 3 runs (16 connections, 10s window after 2s warm-up), from
`benchmarks/results/alpha.4.json` against `benchmarks/results/alpha.2.json`.
All 15 load runs had success rate 1 and zero warnings. Lighthouse scores stay
at 100 for Performance / Accessibility / Best Practices on every scenario
(SEO 91; 90 for `/stream`). Lighthouse server response time falls from
9/5/4/0/10 ms on the baseline to 7/4/6/1/4 ms on mobile-home,
mobile-home-cached, mobile-about, mobile-stream and desktop-home.

The static-stylesheet regression is fixed: 3,253.4 req/s on alpha.3 →
76,351.4 req/s, now 10.7% above the alpha.2 baseline (p50 4.86 → 0.20 ms).

Page SSR, however, regressed versus alpha.3 with the existing
`shared_stylesheets` cache: alpha.3 was 5,873.5 uncached and 7,035.3 cached;
alpha.4 is 3,794.2 and 4,144.0. A paired alpha.3/alpha.4 probe
(`benchmarks/results/alpha.3-vs-alpha.4-probe.json`: 3 rounds, 4s, 16
connections, alternating order) confirms the delta: cached SSR 7,299.4 →
4,429.3 req/s and CPU 0.402 → 0.587 ms/request; uncached 4,902.6 → 3,835.3
and CPU 0.815 → 0.946. Stream (14,248 → 14,052) and API health were within
noise.

The cause is the app still calling `islands_url(&assets)` on every request.
`islands_url` compiles the island registry to read its fingerprint. In
alpha.4, `compile()` first calls the new `validated_file()` (a
`symlink_metadata` check, then `open_asset()` plus metadata), then `load()` opens
and reads the file again. `asset_server(state)` creates a fresh `AssetServer` per
request, so its validation cache never gets a hit; alpha.3 only did one
`open_asset` for this compile.

This SSR overhead was fixed in alpha.5 above; no app-side workaround was applied
to alpha.4.

---


## alpha.3 upgrade — historical measurement

Measured 2026-12-27. Base commit `9ddb8b4` (r4 `v0.0.1-alpha.2`). Upgrade: r4
`v0.0.1-alpha.3`. This section compares the app before the upgrade with the
same app after the upgrade and its app-side stylesheet-cache fix.

## alpha.3 at a glance

- **Lighthouse scores did not change.** Performance, accessibility, and best
  practices are 100 for every measured page/scenario on both versions. SEO is
  91 for `/`, `/about`, and desktop `/`, and 90 for `/stream` (the document has
  no meta description). The score is saturated; numeric metrics moved a little
  (see the tables).
- **The committed upgrade (alpha.3 plus the stylesheet cache fix) is much
  faster than the original baseline:** cached SSR 2,131 → 7,035 req/s
  (+230%) and uncached SSR 1,980 → 5,874 req/s (+197%). Median cached p50
  latency falls 7.56 → 2.19 ms. Peak RSS after the uncached run falls
  400 → 288 MiB.
- **A pin-bump-only alpha.3 build regresses badly:** 282 req/s uncached and
  282 req/s cached, while `/api/health` remains fast. Root cause: alpha.3's
  `AssetServer::stylesheets()` now opens every candidate file on each call,
  and `layout_props` called it on every request. The fix resolves the
  stylesheet list once, like the import map.
- **With the same cache fix on both versions, alpha.3 is not faster at SSR:**
  cached −14.0% and uncached −15.5% req/s. `/api/health` is +19.6%,
  `/stream` is +5.8% (noise-level), and asset-server CSS is −95.2%. The large
  gain against the original baseline is the app-side cache fix, not alpha.3
  itself.
- **alpha.3's asset-server fetch path is still much slower for fingerprinted
  assets:** 68,998 → 3,253 req/s (−95%). That is core r4 behavior (per-request
  `open_asset` path checks); no app-side change was made for it.
- **Behavior parity was checked test-first:** 41 of 46 checklist items are
  unchanged; 4 deliberate alpha.3 contract changes and 1 timing-only change
  (first-load hydration after `load`) were found. No unexplained regressions.
- **4 isolates do not help:** the benchmark used the app default of 10
  workers. A sweep of 1/2/4/8/10 shows SSR throughput flat; only `/stream`
  benefits. The small gains are not due to leaving the worker count at 10.

## Method

- Release build with the repository's release profile (`lto`, `opt-level=3`),
  default worker count (`R4_RENDER_WORKERS` unset), and fresh server processes
  per load sample.
- **Lighthouse 13.9.1** with **Chrome for Testing 158.0.8127.18**, mobile
  preset for `/`, `/about`, and `/stream`, plus the desktop preset for `/`.
  One warm-up run is discarded, then the median of 3 measured runs is
  reported. Cache-busted scenarios add a unique `?lh=` query per run so the
  document is server-rendered; `mobile-home-cached` loads `/` after a warm-up
  load so it hits the ISR page cache. Streamed responses keep the default
  `/stream` behavior.
- **oha 1.17.0**, 16 connections, 10s measured window after a 2s warm-up, 3
  runs per scenario, median reported. Every load run uses a fresh release
  server. `ssr-uncached` uses a fresh 12-character `bench` query per request
  (`--rand-regex-url`), `ssr-cached` primes `/` first, and `static-stylesheet`
  takes the fingerprinted CSS URL from `/__assets/import-map.json`.
- Peak RSS is `r4_process_peak_resident_memory_bytes` from `/metrics` after the
  measured window. The harness also checks that cache/render counters match
  the requests: all 15 runs on each version had success rate 1 and no
  integrity warnings.

## Baseline → upgraded alpha.3 (with stylesheet cache)

These tables are generated by `benchmarks/compare.mjs` from
`benchmarks/results/alpha.2.json` and `benchmarks/results/alpha.3.json`.
Cells are before → after (relative change).

### Lighthouse — scores

| Scenario | Performance | Accessibility | Best practices | SEO |
| --- | ---: | ---: | ---: | ---: |
| mobile-home | 100 → 100 (+0) | 100 → 100 (+0) | 100 → 100 (+0) | 91 → 91 (+0) |
| mobile-home-cached | 100 → 100 (+0) | 100 → 100 (+0) | 100 → 100 (+0) | 91 → 91 (+0) |
| mobile-about | 100 → 100 (+0) | 100 → 100 (+0) | 100 → 100 (+0) | 91 → 91 (+0) |
| mobile-stream | 100 → 100 (+0) | 100 → 100 (+0) | 100 → 100 (+0) | 90 → 90 (+0) |
| desktop-home | 100 → 100 (+0) | 100 → 100 (+0) | 100 → 100 (+0) | 91 → 91 (+0) |

### Lighthouse — Core Web Vitals and load metrics

| Scenario | FCP (ms) | LCP (ms) | TBT (ms) | CLS | Speed Index (ms) | Server response (ms) | Bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| mobile-home | 611.2 → 633.3 (+3.6%) | 611.2 → 633.3 (+3.6%) | 0.0 → 0.0 | 0.000 → 0.000 | 611.2 → 633.3 (+3.6%) | 9.0 → 7.0 (−22.2%) | 250,090 → 250,297 (+0.1%) |
| mobile-home-cached | 617.3 → 616.0 (−0.2%) | 617.3 → 616.0 (−0.2%) | 0.0 → 0.0 | 0.000 → 0.000 | 617.3 → 616.0 (−0.2%) | 5.0 → 2.0 (−60.0%) | 250,092 → 250,299 (+0.1%) |
| mobile-about | 614.3 → 614.9 (+0.1%) | 614.3 → 614.9 (+0.1%) | 0.0 → 0.0 | 0.000 → 0.000 | 614.3 → 614.9 (+0.1%) | 4.0 → 4.0 (+0.0%) | 14,352 → 14,352 (+0.0%) |
| mobile-stream | 618.2 → 618.2 (+0.0%) | 618.2 → 618.2 (+0.0%) | 0.0 → 0.0 | 0.000 → 0.000 | 618.2 → 618.2 (+0.0%) | 0.0 → 0.0 | 61,832 → 61,849 (+0.0%) |
| desktop-home | 169.2 → 172.8 (+2.1%) | 169.2 → 172.8 (+2.1%) | 0.0 → 0.0 | 0.000 → 0.000 | 169.2 → 172.8 (+2.1%) | 10.0 → 5.0 (−50.0%) | 250,092 → 250,300 (+0.1%) |

### Load — 16 connections, 10s measured after 2s warm-up

| Scenario | Throughput (req/s) | p50 (ms) | p95 (ms) | p99 (ms) | Peak RSS (MiB) |
| --- | ---: | ---: | ---: | ---: | ---: |
| ssr-uncached | 1,980.4 → 5,873.5 (+196.6%) | 7.88 → 2.54 (−67.8%) | 10.56 → 4.00 (−62.1%) | 12.55 → 5.54 (−55.9%) | 400 → 288 (−27.9%) |
| ssr-cached | 2,131.1 → 7,035.3 (+230.1%) | 7.56 → 2.19 (−71.0%) | 9.86 → 3.32 (−66.3%) | 10.83 → 4.21 (−61.1%) | 125 → 122 (−2.6%) |
| stream | 14,673.1 → 15,421.5 (+5.1%) | 0.79 → 0.79 (+0.5%) | 2.11 → 1.87 (−11.5%) | 4.78 → 4.23 (−11.6%) | 477 → 316 (−33.8%) |
| api-health | 80,639.2 → 88,677.4 (+10.0%) | 0.19 → 0.18 (−6.9%) | 0.30 → 0.24 (−19.1%) | 0.40 → 0.29 (−27.9%) | 120 → 117 (−2.4%) |
| static-stylesheet | 68,998.4 → 3,253.4 (−95.3%) | 0.21 → 4.86 (+2172.0%) | 0.37 → 7.14 (+1824.8%) | 0.57 → 8.46 (+1375.6%) | 123 → 114 (−6.6%) |

All runs in both summaries had success rate 1 and zero integrity warnings.

Artifact sizes moved only slightly: release binary 85,241,184 → 85,449,648
bytes (+0.24%), server bundle 501,723 → 501,971 bytes (+0.05%).

## The pin-bump-only regression

The first alpha.3 measurement changed only the version pins (plus the
required RPC anonymous opt-in and the adjusted test). It is kept as
`benchmarks/results/alpha.3-pin-only.json`.

| Scenario | alpha.2 baseline (req/s) | alpha.3 pin-only (req/s) | change | alpha.3 + cache fix (req/s) |
| --- | ---: | ---: | ---: | ---: |
| ssr-uncached | 1,980.4 | 282.0 | −85.8% | 5,873.5 |
| ssr-cached | 2,131.1 | 281.6 | −86.8% | 7,035.3 |
| stream | 14,673.1 | 12,351.3 | −15.8% | 15,421.5 |
| api-health | 80,639.2 | 89,124.7 | +10.5% | 88,677.4 |
| static-stylesheet | 68,998.4 | 3,383.2 | −95.1% | 3,253.4 |

Lighthouse still scored the pages 100 (performance), so the score alone hid
the regression. Its numeric server response time moved from 9 → 34 ms for
`mobile-home`, 5 → 29 ms for `mobile-home-cached`, and 4 → 29 ms for
`mobile-about`; `desktop-home` went 10 → 30 ms. `mobile-about` LCP went
614 → 755 ms. With the cache fix these return to 7, 2, 4, and 5 ms.

### Root cause and fix

A CPU sample of the pin-only alpha.3 server during `ssr-cached` load was
almost entirely inside `layout_props` → `AssetServer::files` →
`collect_files` → `public_file` → `open_asset`; the top-of-stack tally included
`__openat` 2,376, `__open` 1,537, and `__open_nocancel` 616 samples. In alpha.3
`AssetServer::files()` validates every candidate with `public_file()`, which
opens the path through an `openat` chain. The app's `layout_props` called
`assets.stylesheets("/__assets")` on every request (the import map was already
cached in a `OnceLock`, the stylesheet list was not). Back-to-back server CPU
time was 1.62 ms per cached request for alpha.2 and 6.26 ms for alpha.3 under
the same load.

The fix in `app/src/app.rs` caches the resolved stylesheet URLs once per
process in a `STYLESHEETS: OnceLock<Vec<String>>` and uses it from
`layout_props` via `shared_stylesheets`, mirroring the existing
`shared_import_map` cache. The URLs only change with a new build (and the dev
supervisor restarts the process after a rebuild). No r4 source was changed.

## Controlled comparison — same cache fix on both versions

Because the cache fix is an app change that helps alpha.2 too, the original
baseline is not an apples-to-apples version comparison. For that, an alpha.2
control binary was built from the base commit's app source with the identical
`shared_stylesheets` patch, then both versions were measured by alternating
A/B/B/A/A/B rounds (3 rounds, 4s each, 16 connections) with per-request
server CPU time read from `ps -o time` before and after each run.

| Scenario | alpha.2+cache (req/s) | alpha.3+cache (req/s) | change | alpha.2 CPU ms/req | alpha.3 CPU ms/req |
| --- | ---: | ---: | ---: | ---: | ---: |
| ssr-cached | 8,508.1 | 7,319.4 | −14.0% | 0.282 | 0.375 |
| ssr-uncached | 7,228.8 | 6,107.5 | −15.5% | 0.582 | 0.779 |
| stream | 12,710.8 | 13,451.0 | +5.8% | 0.504 | 0.507 |
| api-health | 70,273.2 | 84,042.6 | +19.6% | 0.054 | 0.031 |
| static-stylesheet | 68,829.7 | 3,294.6 | −95.2% | 0.066 | 0.488 |

Values are medians of the three runs. Raw data and every per-run record:
`benchmarks/results/alpha.2-vs-alpha.3-cache-probe.json`.

This isolates the version delta: with the shared cache fix, alpha.3 SSR is
about 14–15% slower and uses ~33% more CPU per request than alpha.2; streaming
is unchanged within noise; `/api/health` is faster; and asset-server CSS is
about 20× slower. The 3–11× page-throughput improvement against the original
baseline therefore comes primarily from the app-side cache fix, not from
alpha.3's renderer.

## Upgrade validation — did alpha.3 break existing behavior?

After the first benchmark pass, the upgrade was redone test-first:

1. Reverted the alpha.3 upgrade commit (`1a4e9ac`) and rebuilt alpha.2.
2. Added `tests/compat.test.mjs` (29 tests for original HTTP/asset/cache/RPC
   behavior), three extra Playwright tests (RPC greeting in the browser,
   keyboard counter, browser Back/Forward) and `docs/behavior-checklist.md`;
   committed them while alpha.2 was green (`b1bf0e4`).
3. Re-applied the alpha.3 upgrade on top (`c5fa659`) and ran the same suite.

Result against alpha.3: **26 of the 29 original compat tests passed unchanged;
3 failed**, all from deliberate upstream alpha.3 contract changes:

- RPC greeting is anonymous (no bearer/CSRF required) and RPC responses send
  `cache-control: no-store`.
- RPC requires `application/json`; a missing or text/plain content type is 415
  `bad_request` (`Expected application/json`).
- The ISR cache key keeps query parameter order: `?a=1&b=2` and `?b=2&a=1`
  are separate entries (both miss) instead of one canonical entry.

The original Playwright hydration test also exposed a timing change. alpha.2
finished hydration before `load` (3/3 fresh browser contexts), while alpha.3
finished ~86–112 ms after `load` (3/3 fresh contexts), so its immediate click
was lost (5/5 repeated runs). The import map and client modules are
byte-identical, so this follows the slower alpha.3 asset-server response
(the −95% CSS result below). Waiting for the existing `data-hydrated` marker,
as the other tests already did, makes the test pass. The counter behavior
itself is intact.

After those three expectations were rewritten for the new contract (their
names say so), every suite is green on alpha.3: 51 node tests (22 existing +
29 compat), 1 dev-supervisor test, codegen checks, `pnpm typecheck`, and 11
Playwright tests. `docs/behavior-checklist.md` records all 46 items: **41
unchanged, 4 upstream contract changes, 1 timing-only change, 0 unexplained
regressions.**

## Why did the static stylesheet drop 95%?

It is an r4 alpha.3 asset-server regression, not a benchmark mistake or an app
misconfiguration. In alpha.3, `AssetServer::fetch` validates the requested
path with `public_file(path)`, which opens the file through an `openat` chain
(`open_asset`: one open per path component with `O_NOFOLLOW`). `load()` opens
the same path again to read it. alpha.2 only did a cheap `Path::is_file` plus
metadata check. The new security checks are on the hot path of every asset
request.

Evidence:

- The pin-only build already shows it: CSS 68,998 → 3,383 req/s; it stays at
  3,253 req/s after the app-side stylesheet cache fix.
- A CPU sample during alpha.3 CSS load puts the time in
  `resolve → public_file → open_asset` and `load → open_asset`; the
  top-of-stack tallies are dominated by `__openat` (2,563), `__open` (2,051),
  and `__open_nocancel` (616) samples.
- Under the paired probe, alpha.2 serves the CSS at 68,829.7 req/s with
  0.066 ms server CPU per request; alpha.3 manages 3,294.6 req/s at 0.488 ms
  CPU per request (7.4× more CPU, 20.9× less throughput).
- The import map and the client modules fetched through it are byte-identical
  between the two versions; an HTML page that only reads stylesheet URLs from
  the cache is fast again after the app fix (7,035 req/s cached SSR), so this
  is isolated to r4's asset fetch path.

This is core r4 code; the app cannot avoid it through configuration. It is
worth reporting upstream. The fix would be in `packages/core/src/app/asset_server.rs`.

## Isolates / renderer settings

No — the benchmark did not use 4 isolates and did not set any renderer
overrides for the run. `R4_RENDER_WORKERS` was unset; the app's existing
`src/bin/app.rs` passes `workers: available_workers()` (10 on this
10-logical-CPU host), `queue_capacity: 64`, `recycle_after: 1000`, and
`request_handler: true` to `V8RendererOptions` for both versions. r4's own
`worker-count-benchmark.md` picked 4 workers for a different (RealWorld) app
on the older serial worker runtime — not this app.

To check whether 4 isolates was the missing lever, a quick single-pass sweep
was run on alpha.3 with the cache fix (1s warm-up + 4s measured, 16
connections, one round per point):

| `R4_RENDER_WORKERS` | ssr-uncached req/s | ssr-cached req/s | stream req/s |
| ---: | ---: | ---: | ---: |
| 1 | 5,469.5 | 7,329.3 | 9,060.5 |
| 2 | 5,990.8 | 7,018.5 | 12,563.2 |
| 4 | 5,797.7 | 7,284.1 | 14,394.8 |
| 8 | 5,967.4 | 7,421.7 | 14,967.1 |
| 10 (default) | 5,758.8 | 7,219.7 | 13,741.5 |

Four workers is not better than the default ten for SSR here: uncached SSR is
flat within noise (~5.5–6k req/s) from 1–10 workers, cached SSR never uses
the renderer, and only `/stream` benefits from more than one worker. The same
sweep on the alpha.2 baseline (workers 1/2/4/8/10) gives uncached SSR
1,866/1,830/2,055/2,033/2,058 req/s — the same flat shape. The worker count was
not why the improvements were small: on a cache-matched basis alpha.3 is not
faster at SSR at all. Raw sweeps: `benchmarks/results/worker-sweep-alpha.2.json`
and `benchmarks/results/worker-sweep-alpha.3.json`.

## What changed for the upgrade

- `app/Cargo.toml`: r4 git tag `v0.0.1-alpha.3` (source revision `e3eeac99`),
  with the refreshed `app/Cargo.lock`.
- `package.json` / `pnpm-lock.yaml` / `pnpm-workspace.yaml`: `@r4pidjs/r4`
  0.0.1-alpha.3 and matching release-age exclusions.
- `app/src/app.rs`: alpha.3 defaults RPC routes to authenticated and a
  production router with no authorizer denies them. The read-only `bff.greet`
  route is now explicitly `.anonymous()`.
- `app/src/app.rs`: `shared_stylesheets` cache (fix described above).
- `tests/features.test.mjs`: the RPC test now asserts anonymous greeting
  success plus validation and unknown-method behavior; alpha.2's dev-token
  401/403 expectations no longer apply to the explicitly anonymous route.
- `README.md` and this report: updated version references and benchmark docs.

`pnpm test` (51 node tests: 22 HTTP/features + 29 compatibility, 1
dev-supervisor test, codegen drift checks), `pnpm test:vrt` (11 Playwright
tests), and `pnpm typecheck` pass on the final tree. The Playwright hydration
test now waits for its `data-hydrated` marker; see the validation section above.

## Limitations

- These are single-host, co-located load-generator numbers on a live desktop.
  Background Spotlight indexing, an antivirus system extension, and browser
  windows raised load average from ~3 during the baseline to as high as ~10
  later. The after-fix run was taken under the noisier conditions and is
  conservative; the paired ABAB probe is the main defense against drift.
  Differences smaller than roughly 5–10% should be treated as noise.
- Lighthouse mobile scores are capped at 100 for these tiny pages, so the
  score cannot show the SSR latency difference. The audit numerics and load
  benchmark do.
- Lighthouse runs use fresh SSR documents via a unique query; `mobile-home-cached`
  is the only warm-cache scenario. Chrome is the Lighthouse-bundled Chrome for
  Testing browser, not an installed browser.
- alpha.3 adds early hints (`r4::app::serve`), but the app still uses
  `axum::serve`, so early hints are not enabled or measured. Sessions and
  authenticated RPC are not configured.

## Reproduce

```sh
pnpm install
pnpm build
CARGO_TARGET_DIR=target cargo build --release --manifest-path app/Cargo.toml --bin app
npm install --prefix .tmp/lighthouse lighthouse@13.9.1
# oha 1.17.0 on PATH; CHROME_PATH (or a Playwright Chromium cache) for Lighthouse
node benchmarks/run.mjs --label alpha.2
node benchmarks/run.mjs --label alpha.3
node benchmarks/compare.mjs benchmarks/results/alpha.2.json benchmarks/results/alpha.3.json
```

See `benchmarks/README.md` for options and the benchmark definitions, and
`benchmarks/results/` for the committed summaries.