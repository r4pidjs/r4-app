# Benchmarks

`benchmarks/run.mjs` captures a repeatable performance snapshot of the current
release build. The committed results and the alpha.2 → alpha.5 comparison are in
[docs/benchmarks.md](../docs/benchmarks.md). The separate 2027-01-01 equivalent-app
CPU/peak-RSS probe is in `benchmarks/results/equivalent-app-cpu-mem.json`; its method and table
are in [docs/benchmarks.md](../docs/benchmarks.md#equivalent-app-cpu-and-peak-rss-probe-2027-01-01).

## What it measures

**Lighthouse** (mobile preset, plus one desktop preset scenario) records the
performance, accessibility, best-practices, and SEO scores and the Core Web
Vitals for:

| Scenario | Page | Cache state |
| --- | --- | --- |
| `mobile-home` | `/` | unique query per run → fresh SSR |
| `mobile-home-cached` | `/` | `/` after a warm-up load → ISR hit |
| `mobile-about` | `/about` | unique query per run → fresh SSR |
| `mobile-stream` | `/stream` | streamed SSR on every request |
| `desktop-home` | `/` | desktop preset, unique query per run |

Each scenario discards one warm-up run, then takes the median of three
measured runs. The server stays up across the Lighthouse suite. A unique `lh`
query string is added for the cache-busted scenarios because the page cache key
includes the query string.

**Load** uses [oha](https://github.com/hatoo/oha) with 16 connections and a 10s
measured window after a 2s warm-up. Each sample starts a fresh release server,
warm it with the same workload, then measures:

| Scenario | Request | What it exercises |
| --- | --- | --- |
| `ssr-uncached` | `GET /?bench=<random 12 chars>` | V8 SSR and a new ISR entry per request |
| `ssr-cached` | `GET /` after one prime request | HTTP path plus in-memory page cache hit |
| `stream` | `GET /stream` | streamed V8 SSR on every request |
| `api-health` | `GET /api/health` | native Axum handler, no renderer |
| `static-stylesheet` | fingerprinted `/__assets/web/style.*.css` | immutable asset server |

The load summary reports requests/sec, mean/p50/p95/p99 latency, success rate,
request count, renderer/cache counter deltas, and the process peak RSS read
from `/metrics` (`r4_process_peak_resident_memory_bytes`) after the window. The
runner warns when the cache/render counters do not match the requests (for
example if a supposedly uncached page was served from cache).

## Run

From the repository root, with Node 26, pnpm, Cargo, and a GitHub Packages
token configured as described in the README:

```sh
pnpm install
pnpm build
CARGO_TARGET_DIR=target cargo build --release --manifest-path app/Cargo.toml --bin app

# Benchmark tools are gitignored local installs, not app dependencies.
npm install --prefix .tmp/lighthouse lighthouse@13.9.1
brew install oha   # or: cargo install oha

node benchmarks/run.mjs --label alpha.2
node benchmarks/run.mjs --label alpha.3
node benchmarks/run.mjs --label alpha.4
node benchmarks/run.mjs --label alpha.5
node benchmarks/compare.mjs benchmarks/results/alpha.2.json benchmarks/results/alpha.5.json
```

Lighthouse needs Chrome. The runner uses `CHROME_PATH` when set, otherwise a
system Chrome/Chromium, otherwise Playwright's cached Chromium. Pass
`--chrome-path <binary>` to choose explicitly. `--help` is not implemented; the
options below are the complete list.

Common options:

| Option | Default | Meaning |
| --- | --- | --- |
| `--label <name>` | `run` | Summary name, e.g. `alpha.2` |
| `--port <n>` | `4500` | Port for the benchmark server |
| `--out <dir>` | `.tmp/benchmarks/<label>` | Raw Lighthouse reports, oha JSON, server logs |
| `--summary <file>` | `benchmarks/results/<label>.json` | Compact summary written by the runner |
| `--load-runs <n>` | `3` | Measured load runs per scenario (median reported) |
| `--lighthouse-runs <n>` | `3` | Measured Lighthouse runs per scenario (median reported) |
| `--connections <n>` | `16` | oha connections |
| `--load-duration <s>` | `10s` | Measured window per load run |
| `--load-warmup <s>` | `2s` | Warm-up window per load run |
| `--load-scenarios <a,b>` | all | Restrict load scenarios |
| `--lighthouse-scenarios <a,b>` | all | Restrict Lighthouse scenarios |
| `--skip-load` / `--skip-lighthouse` | off | Run only one half |
| `--app-bin <file>` | `target/release/app` | Release server binary |
| `--lighthouse-cli <file>` | `.tmp/lighthouse/node_modules/lighthouse/cli/index.js` | Lighthouse entry |
| `--chrome-path <file>` | auto-detected | Chrome or Chromium binary |

## Reading the results

The results are a local, single-host, co-located load-generator snapshot on an
Apple M1 Max (10 logical CPUs, 64 GB RAM, macOS 27.3.1). They are useful for
relative comparisons on the same machine with the same tools; they are not a
production capacity plan. `R4_RENDER_WORKERS` was unset, so both builds used the
app's default worker count (10 on this host). The recorded summary includes the
tool versions, the r4 pins, Git commit, artifact sizes and SHA-256 hashes.

Raw reports and logs live under `.tmp/benchmarks/<label>/` and are gitignored.
`benchmarks/results/<label>.json` holds the medians plus every per-run record.

To sweep worker counts, set `R4_RENDER_WORKERS=4` (or 1/2/8/10) when invoking
the runner; the summary records the value in `environment.renderWorkersEnv`.
The alpha.3 report includes a quick 1/2/4/8/10 sweep: SSR throughput is flat
across worker counts and only `/stream` benefits from more than one worker.
See [docs/benchmarks.md](../docs/benchmarks.md) and
[docs/behavior-checklist.md](../docs/behavior-checklist.md) for the full
behavior and performance results.

`--load-scenarios api-health,ssr-cached --skip-lighthouse --load-runs 1 --load-duration 1s`
is a quick smoke run.
