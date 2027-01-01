# r4 — introduction website

A complete website introducing [r4](https://github.com/r4pidjs/r4), the Rust SSR runtime and full-stack framework for React 19. The site is itself an r4 app pinned to `0.0.1-alpha.5`: Rust handlers render React pages through in-process V8, content is cached with ISR, and only the live demo loads React in the browser.

The page-by-page plan, content rules and verification approach are in [docs/website-plan.md](docs/website-plan.md).

Live showcase: **https://r4js.motss.workers.dev** — a static snapshot of the site behind a Cloudflare Worker API shim. This is not the Rust runtime; see [docs/cloudflare.md](docs/cloudflare.md) for the hostname constraint, what is emulated and deploy steps. The full r4 runtime deployment is the Docker/Render path in [docs/deploy.md](docs/deploy.md).

## What is on the site

| Area | Routes |
| --- | --- |
| Home and evaluation | `/`, `/why`, `/philosophy`, `/architecture`, `/benchmarks`, `/compare`, `/faq`, `/roadmap`, `/about` |
| Features | `/features`, `/features/ssr`, `/features/islands`, `/features/caching`, `/features/rpc`, `/features/assets`, `/features/delivery` |
| Learn and reference | `/docs`, `/docs/getting-started`, `/docs/routing`, `/docs/cli`, `/docs/api`, `/docs/api/app`, `/docs/api/rpc`, `/docs/api/renderer`, `/docs/api/assets` |
| Migration | `/migrate`, `/migrate/nextjs`, `/migrate/react-router`, `/migrate/tanstack-start`, `/migrate/vite-react` |
| Live | `/demo` (counter, typed RPC greeting, native BFF panel), `/stream` |
| Crawlers and agents | `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt` |

Beyond the requested topics, the site adds architecture, comparison, FAQ, roadmap/status, CLI, live-demo and agent-readable pages so a visitor can evaluate r4 without treating the homepage as the whole argument. Every page keeps the alpha limits visible.

**Redesigned 2026-12-31.** The UI moved from dense editorial marketing to a quiet technical manual. Pages now open with a 2–4 bullet summary and have 2–5 sections (six guides add an AI prompt section; the architecture page explains N-isolate scaling; benchmarks shows CPU and peak RSS); eight pages use hand-authored diagrams; the Cloudflare Worker serves Markdown mirrors and `/llms-full.txt`. The reasoning and measurements are in [docs/redesign.md](docs/redesign.md).

**Theme and brand follow-up.** The invented “R4 + React” gradient lockup has been removed. The site uses the official r4-only mark (the r4pidjs GitHub organization avatar) and no other logo. Dark mode follows the system, can be toggled in the header, persists across reloads and client navigation, and switches inside `document.startViewTransition`. Both modes use the logo's exact triad: black #0a0b0d, orange #ff4d1c and off-white #f4f4f2. See [docs/theme.md](docs/theme.md).

## How it is built

- **r4 owns the site.** `app/src/app.rs` registers the page routes, builds `RouteManifest` entries from one metadata table, caches HTML, serves native `/api/*` routes and generates the crawler files. Pages and layouts are React TSX rendered by V8; there is no separate marketing-site framework.
- **One content handle, many pages.** Long-form routes all render the generated `content` handle with `ContentProps { path }`. `app/web/pages/content.tsx` selects a server-only component from `app/web/content/registry.tsx`. The components live in `app/web/content/{learn,features,docs,api,migrate,marketing}.tsx` and render through `DocPage`.
- **One metadata source.** `CONTENT_PAGES` in `app/src/app.rs` drives route registration, document titles and descriptions, manifest entries, `/sitemap.xml` and `/llms.txt`. `app/web/lib/nav.ts` mirrors the same routes for the header, sidebars and pagers.
- **Strict islands.** Only `/demo` places `<Island>` markers: `counter`, `greet` and `bff`. Every other page is island-free and requests no React vendor, island registry or island module. The client router still runs; navigation fetches server HTML and swaps `[data-r4-root]`. Playwright asserts both facts.
- **Allowlisted browser assets.** `PUBLIC_ASSETS` in `app/src/app.rs` passes only islands, generated registries, bindings, the RPC re-export, the React vendor and the stylesheet to `AssetServer::from_public_paths`. Page modules, layouts, content components, `server.jsx`, `build.mjs`, the server bundle and Cargo files are not published and return 404. This also cut the import map from 81 entries / 6.5 KB to 56 entries / 4.6 KB.
- **Rust/TypeScript boundary.** `#[rpc("bff.greet")]` plus ts-rs typegen produce `.r4/rpc.ts`, `web/bindings/*.ts` and the generated client. The `greet` island calls the generated client; `bff` reads `/api/health` and `/api/metrics` from native Axum handlers.
- **No front-end dependencies added.** The site uses system fonts, inline SVG icons, plain CSS, React 19 server rendering and zero third-party UI, analytics or icon packages. No web fonts are fetched.
- **Cache policy.** Home is `public, max-age=120, stale-while-revalidate=300`; content and the demo are `public, max-age=300, stale-while-revalidate=600` with `Cache-Tag: content` on content pages. Streams bypass ISR; 404 is `no-store`.
- **Server bundle minified.** `app/web/build.mjs` enables Rolldown minification for the V8 server bundle. After the redesign it was 581,045 B (762,118 B before; baseline app: 501,971 B). With the guide prompts, N-isolate architecture, CPU/RSS benchmark content and review fixes it is 593,813 B.

### Project layout

```text
app/
  Cargo.toml                  app crate, r4 pinned to v0.0.1-alpha.5
  src/
    app.rs                    routes, CONTENT_PAGES, handlers, BFF, sitemap/robots/llms
    bin/app.rs                server entry (V8Renderer, snapshot, asset store)
    bin/typegen.rs            app-linked typegen binary
    generated/views.rs        generated page and layout handles
  web/
    layouts/main.tsx          document shell, metadata, header/footer, skip link
    pages/
      home.tsx                island-free marketing home
      content.tsx             shared content handle
      demo.tsx                the only page with islands
      not-found.tsx           branded 404
    content/
      registry.tsx            path -> content component
      learn.tsx features.tsx docs.tsx api.tsx migrate.tsx marketing.tsx
    components/               site chrome, DocPage, hand-authored SVG diagrams, CodeBlock, icons
    lib/nav.ts                navigation, section and pager metadata
    islands/                  counter.tsx, greet.tsx, bff.tsx
    island.tsx rpc.ts server.jsx build.mjs stream.tsx style.css
  static/                     official r4 logo PNG, theme.js, generated favicon/touch icons
workers/r4js/
  wrangler.jsonc              Cloudflare Worker config (name r4js; static assets)
  src/worker.mjs              page/asset routing, API/RPC emulation, security headers
  export.mjs                  capture pages/assets/metadata and Markdown mirrors from r4
  verify.mjs                  19 HTTP + Playwright checks for local or live URL
  public/                     generated snapshot (ignored)
docs/cloudflare.md            Workers architecture, hostname note, deploy and limits
docs/redesign.md              redesign rationale, measurements, diagrams and LLM surfaces
tests/
  http.test.mjs features.test.mjs compat.test.mjs content.test.mjs
  dev.test.mjs
  vrt/                        Playwright page, mobile, behavior and flow tests + snapshots
docs/
  website-plan.md             page plan, design direction and quality gate
  benchmarks.md deploy.md behavior-checklist.md
benchmarks/                   alpha.2 -> alpha.5 benchmark harness and results
```

## Run locally

Requirements: Node.js 26 or later, pnpm, and a Rust toolchain with Cargo. `@r4pidjs/r4` and its platform binary are resolved from GitHub Packages in the lockfile, and the core Rust crate is a git tag, so follow the token setup below when the local pnpm store and Cargo git cache are cold.

`@r4pidjs/r4` is published to GitHub Packages: add `//npm.pkg.github.com/:_authToken=${GITHUB_PKG_TOKEN}` to your user-level `~/.npmrc` and set `GITHUB_PKG_TOKEN` to a classic token with `repo` and `read:packages`. The same token lets Cargo fetch the private `r4` git tag.

```sh
pnpm install
pnpm build
CARGO_TARGET_DIR=target cargo build --manifest-path app/Cargo.toml --bin app
pnpm start        # http://127.0.0.1:3000
```

`pnpm build` generates the view handles and server bundle, runs app-linked typegen and writes `app/.r4/manifest.json`. `pnpm start` serves through that manifest. Keep the app root at `app/`: Cargo target files belong in the repository-level `target/`, never in `app/target`. The allowlist protects the browser surface, but `app/` should still contain only app source.

For the rebuild-and-reload loop:

```sh
pnpm dev
```

The CLI supervisor rebuilds Rust and web assets, regenerates views, restarts the app binary and signals the browser to reload. It is rebuild plus full reload, not HMR.

## Edit and add content

1. Add a server-only page component in `app/web/content/*.tsx`. Wrap it in `<DocPage path="…" title="…" lede="…" summary={…} toc={…}>…</DocPage>`; lead with a 2–4 bullet summary, use 2–5 `<h2 id="…">` sections and keep ids equal to the toc entries. Diagrams live in `app/web/components/diagrams.tsx`.
2. Register `path -> component` in `app/web/content/registry.tsx` and add the path/label to `app/web/lib/nav.ts` (section, sidebar and pager).
3. Add the matching `PageMeta { id, path, title, description }` entry to `CONTENT_PAGES` in `app/src/app.rs`. The route, manifest entry, document metadata, sitemap and `llms.txt` line are generated from it. If it is the first link of a learn section, no extra route code is needed.
4. Run `pnpm typecheck && pnpm build && pnpm test`. For intentional UI changes, run `pnpm test:vrt:update` and inspect the new baselines.

For a standalone page (like `/demo`), add `web/pages/<name>.tsx`, register it in `web/server.jsx`, add a matching props struct and handler in `app.rs`, add it to `routes!` (or the manifest), and rerun `pnpm build` to regenerate view handles. See `/docs/getting-started` and `/docs/routing` for the rendered walkthrough.

## Scripts

| Script | What it does |
| --- | --- |
| `pnpm build` | Generate views, then run `r4 build --root app` (typegen, views, web bundle, manifest) |
| `pnpm build:views` | Regenerate `app/src/generated/views.rs` from `web/pages` and `web/layouts` |
| `pnpm build:app` | Generate views and build the app binary into `target/` |
| `pnpm start` | Serve the built app on port 3000 |
| `pnpm dev` | Supervised rebuild + full reload loop |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm brand` | Re-render favicon and touch icons from the official `r4-logo.png` |
| `pnpm test` | Four Node suites + dev-supervisor test + codegen drift checks |
| `pnpm test:vrt` | Playwright page, mobile, behavior and end-to-end flow tests |
| `pnpm test:vrt:update` | Refresh visual baselines after an intentional UI change |
| `pnpm export:cf` | Build/typegen the app, build the debug server, and export the Cloudflare snapshot |
| `pnpm preview:cf` | Export, then run the Worker locally with pinned Wrangler on port 4492 |
| `pnpm deploy:cf` | Export, then deploy the `r4js` Worker with Wrangler |
| `pnpm verify:cf` | Run 19 HTTP + Playwright checks (default: https://r4js.motss.workers.dev) |

## Routes and HTTP endpoints

All page routes are GET routes in `/routes.json`. `/stream` remains a streamed demo outside the client manifest and page cache.

| Method | Path | Response |
| --- | --- | --- |
| `GET` | `/api/health` | `{ status, version, uptimeSeconds, timestamp }` |
| `GET` | `/api/metrics` | Renderer and ISR cache counters |
| `GET` | `/api/hello?name=Ada` | Plain-text greeting |
| `POST` | `/api/echo` | `{ message, length, receivedAt }`; 422 with an error on empty input |
| `POST` | `/_rpc/bff.greet` | Anonymous typed greeting; JSON-only, validates empty names |
| `GET` | `/__assets/*`, `/__assets/import-map.json` | Allowlisted browser assets only; immutable when fingerprinted |
| `GET` | `/__r4/router.js`, `/routes.json` | Stable no-cache forms; content-versioned immutable variants in production |
| `GET` | `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/llms-full.txt` | Generated from content metadata and the request origin |
| `GET` | `/theme.js` | Self-hosted theme initialisation and toggle; same-origin and CSP-safe |
| `GET` | `/r4-logo.png`, `/favicon.ico`, `/apple-touch-icon.png` | Official r4 mark and icons generated from it |
| `GET` | `/healthz`, `/metrics` | Framework ops endpoints |

The production app applies CSP (hash of the inline import map), security headers, HTML `no-transform`, compression and strong ETags. `/sitemap.xml` and `/robots.txt` honour `X-Forwarded-Host`/`X-Forwarded-Proto` when behind a proxy.

## LLM-friendly surfaces

- `/llms.txt` is a compact index with links and one-line descriptions; `/llms-full.txt` is a complete one-file guide served by the r4 app.
- The Cloudflare export also writes a Markdown mirror for every manifest page (`/index.md`, `/docs/getting-started.md`, `/architecture.md`, …). A page URL with `Accept: text/markdown` returns that mirror, and HTML responses advertise it with `Vary: Accept` and a `Link` alternate.
- Content pages lead with an explicit "In short" summary, use one h1 and at most five section headings, and include labelled SVG diagrams whose descriptions appear in the Markdown mirror.
- The Get started, CLI/installation and four framework migration guides end with a "Prompt for your coding agent" section. Each has a copy-ready prompt scoped to that guide (`#ai-prompt`) and a progressively enhanced Copy prompt button; both stay in the Markdown mirror. `/llms-full.txt` has an AI-prompts section and `/llms.txt` points agents at the prompt anchor.

See [docs/redesign.md](docs/redesign.md) and [docs/cloudflare.md](docs/cloudflare.md) for details.

## Tests

```sh
pnpm test        # 69 Node tests + 1 dev-supervisor test + view/typegen drift checks
pnpm test:vrt    # 36 Playwright tests
```

- `tests/http.test.mjs` and `tests/features.test.mjs` cover page rendering, the manifest, ISR, security headers, assets, typed RPC, streaming and the island-free home.
- `tests/compat.test.mjs` keeps the original alpha.2 compatibility contract adapted to this site, including the 31-route manifest, CSP hash, ETag/encoding, cache-key order and the allowlisted import map.
- `tests/content.test.mjs` renders all 31 manifest pages, verifies unique metadata and canonical active states, crawls every internal link, checks that only `/demo` has island markers, checks summaries/diagrams/content budgets, guide AI prompts, the N-isolate architecture and CPU/RSS benchmark data, checks `llms.txt`/`llms-full.txt`, and asserts server-only files return 404.
- `tests/dev.test.mjs` edits the home page under `r4 dev` and waits for the supervisor to rebuild and restore it.
- `tests/vrt/` covers desktop/mobile snapshots (including three dark-mode snapshots), mobile menu behaviour, island network loading, counter and typed-RPC behaviour, client navigation, browser history, one full home → demo → features → 404 journey, system dark mode, theme persistence, the guide prompt Copy prompt clipboard path and `document.startViewTransition` (including reduced-motion fallback).
- The full audit used during development is kept at `.tmp/visual-audit.mjs`: 39 desktop/mobile page visits with DOM, overflow, error and network checks.

## Benchmarks

The committed reports are in [docs/benchmarks.md](docs/benchmarks.md), with harness details in [benchmarks/README.md](benchmarks/README.md). The site presents the equivalent-app SSR smoke test, a 2027-01-01 CPU/peak-RSS probe (raw data: `benchmarks/results/equivalent-app-cpu-mem.json`) and this app's alpha.5 CPU/RSS plus alpha.2 → alpha.5 load history on `/benchmarks`, with method, hardware, dates and caveats. The new probe measured 35,611 req/s, 0.135 ms CPU/request and 136.8 MiB peak RSS for r4's 10-lane target; the three Node targets peaked at 274–291 MiB. Those are local single-host snapshots, not a framework verdict and not comparable to r4's internal microbenchmarks.

The original content-driven quality-gate review is at the end of [docs/website-plan.md](docs/website-plan.md). The 2026-12-31 redesign reduced main-content text by about 45%. With the exact theme, guide prompts, N-isolate architecture, CPU/RSS benchmark additions and review fixes, the server bundle is 593,813 B (581,045 B after the redesign; 762,118 B before it), home HTML is 28,534 B (27,507 B after the redesign; 50,974 B before it), served CSS is 37,024 B raw / 7,554 B gzip (32,937 B / 7,067 B after the redesign; 54,214 B / 11,253 B before it), source CSS is 46,549 B, `theme.js` is 3,780 B, and the Cloudflare snapshot carries 806,571 B of page HTML and 314,109 B of assets. The exact-theme step added 3.0 KB source CSS and a 2.2 KB script; the guide prompt copy button adds 1.5 KB source CSS, and the copy and metadata-sync handlers bring the script to 3.8 KB. See [docs/theme.md](docs/theme.md) for the per-metric accounting.

## Deploy

`Dockerfile` builds a multi-stage image for Render. The build needs the GitHub Packages token as the BuildKit secret `github_pkg_token` and the repo token as `github_repo_token`. The runtime image binds `0.0.0.0:10000`, sets `R4_RENDER_WORKERS=1`, and Render checks `/healthz`. `.github/workflows/deploy.yml` deploys pull-request commits to the canary and main commits to the canary and production. See [docs/deploy.md](docs/deploy.md) for local builds, Render settings and the runtime layout.

The live showcase also has a Cloudflare Workers static-snapshot deployment at https://r4js.motss.workers.dev. It is described separately in [docs/cloudflare.md](docs/cloudflare.md): Workers cannot run the native Rust + V8 runtime, so the Worker serves captured r4 HTML/assets and emulates the demo's API/RPC endpoints. The Worker is named `r4js`; because the account's workers.dev subdomain is `motss`, the URL is `r4js.motss.workers.dev`. A bare `r4js.workers.dev` is not a valid Cloudflare Workers URL.

## Pinning r4

`app/Cargo.toml` depends on the runtime as a git tag matching the published CLI:

```toml
r4 = { git = "https://github.com/r4pidjs/r4", tag = "v0.0.1-alpha.5" }
```

The lockfile resolves `@r4pidjs/r4` and its platform binary from GitHub Packages. Keep the Cargo tag and CLI version in step when upgrading.
