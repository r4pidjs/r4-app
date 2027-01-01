# r4 website plan

Status: implemented and verified; content-driven quality-gate deltas explicitly accepted by the user on 2026-12-30. Last updated: 2026-12-30.

> **Superseded visual/content direction:** the December 31 redesign replaced the dense editorial marketing system with a quieter technical-manual system, shortened content, added diagrams and LLM-friendly Markdown surfaces. See [redesign.md](redesign.md). This plan remains the record of the original build and its accepted quality-gate measurements.

## Goal

Turn the small r4 demo at `app/` into a complete, polished product website that introduces r4 to React and Rust developers. The site itself runs on r4: Rust handlers own routing, caching, headers and RPC; React pages render in V8; islands hydrate only where interaction earns them.

The website must be useful to a developer evaluating r4, not just promotional. Every claim should be traceable to the r4 0.0.1-alpha.5 repository, the r4 design philosophy, or this repository's own measurements. Alpha limits and non-goals belong on the page, not in a footnote.

## Audience and jobs

| Audience | They arrive asking | The site should answer |
| --- | --- | --- |
| React developer | Why would I leave Node/Vite? | What changes, what stays React, what I give up, and an honest migration route. |
| Rust / Axum developer | Can I keep Axum and still render React? | The request path, the app API, page/RPC/cache primitives, and the in-process V8 pool. |
| Performance-minded engineer | Is this actually faster? | Method, hardware, workload, caveats and reproducible numbers, separated by benchmark. |
| Framework evaluator | Is it worth evaluating now? | Shipped features, alpha status, explicit gaps, roadmap and alternatives. |

## Information architecture

Required topics are marked `required`. Everything marked `added` is a recommended addition that makes the site a fuller introduction and evaluation resource.

| Route | Page | Why it exists | Source |
| --- | --- | --- | --- |
| `/` | Home | Product thesis, request flow, proof points, feature and migration entry points. No islands. | required |
| `/why` | Why r4 | The four wagers, who it fits, and when a different tool is the better answer. | required |
| `/philosophy` | Philosophy | HTTP is the API: rules, primitive mapping, magic audit, rejected features. | required |
| `/features` | Features hub | Capability map and links into each feature. | required |
| `/features/ssr` | React SSR in Rust | V8 isolate lanes, deadlines, queues, buffered and streamed rendering. | required |
| `/features/islands` | Islands and HTML navigation | Strict hydration, shared React vendor, History API, View Transitions, opt-in preload. | required |
| `/features/caching` | ISR and HTTP caching | Cache-Control opt-in, L1/L2, SWR single-flight, keys, tags, strong ETags. | required |
| `/features/rpc` | Typed RPC and sessions | `#[rpc]`, ts-rs, generated client, fail-closed access, sessions and CSRF. | required |
| `/features/assets` | Assets and build | Oxc, Lightning CSS, Rolldown, import maps, fingerprints; no Vite. | required |
| `/features/delivery` | HTTP delivery and operations | Early Hints, Link headers, compression, CSP, security headers, limits, health, metrics. | required |
| `/docs` | Docs hub | Guided paths through the reference material. | required |
| `/docs/getting-started` | Get started | A runnable local quickstart plus first page, island, RPC and cache policy. | required |
| `/docs/routing` | Routing and pages | `routes!`, handlers, page props, layouts, generated handles, manifests. | added |
| `/docs/cli` | CLI and environment | `r4 build`, `start`, `dev`, `typegen`, `views`; env vars; dev loop limits. | added |
| `/docs/api` | API reference hub | Grouped index of the public API covered here. | required |
| `/docs/api/app` | App, pages and cache | `AppState`, `Page`, `Cache`, route manifest, handlers. | required |
| `/docs/api/rpc` | RPC and sessions | `#[rpc]`, `RpcRouter`, `RpcRoute`, `RpcError`, access levels, `SessionManager`. | required |
| `/docs/api/renderer` | Renderer and HTTP | `V8Renderer`, `V8RendererOptions`, `Renderer`, `EarlyHints`, `CspPolicy`, `serve`. | required |
| `/docs/api/assets` | Assets and delivery | `AssetServer`, public paths, transform functions, asset delivery helpers. | required |
| `/benchmarks` | Benchmarks | Equivalent-app SSR smoke test and this repo's alpha.2 → alpha.5 load results, with method and limits. | required |
| `/migrate` | Migration hub | Honest map for four starting points, shared migration sequence and stop conditions. | required |
| `/migrate/nextjs` | From Next.js | App Router/RSC model mapping, cache/actions/metadata equivalents and gaps. | required |
| `/migrate/react-router` | From React Router 8 | Loaders/actions/route modules mapped to Axum handlers, pages, forms and RPC. | required |
| `/migrate/tanstack-start` | From TanStack Start | Server functions, validated inputs, selective SSR and router data mapped to r4 primitives. | required |
| `/migrate/vite-react` | From Vite + React | SPA to HTML-first islands, fetch calls to typed RPC, Vite dev loop to the r4 loop. | required |
| `/architecture` | Architecture | The eight-step request path from connection to hydration, with components and limits. | added |
| `/compare` | Compare | Capability map against Next.js, React Router, TanStack Start, Remix 3 and Astro; no universal winner. | added |
| `/faq` | FAQ and limits | Alpha status, Node usage, RSC/SSG/HMR gaps, caching, deployment, security. | added |
| `/roadmap` | Status and roadmap | Shipped, partial, proposed and out of scope. | added |
| `/demo` | Live demo | Counter island, live typed RPC call and native API panel — the only page that loads React. | added |
| `/about` | About | What this site is, how it is built, project links and a colophon. | added |
| `/llms.txt` | llms.txt | Plain-text orientation for AI agents and docs tools. | added |
| `/sitemap.xml`, `/robots.txt` | Crawler endpoints | Discoverability generated from the same route metadata as the pages. | added |
| `/stream` | Stream demo | Existing real streaming route, linked from the delivery and renderer docs. | kept |

Pages not needed now: a blog/changelog (no reliable release feed to copy), a hosted playground with accounts, and a separate search backend. The `/docs` hub, grouped sidebar and `llms.txt` cover discovery without inventing infrastructure.

## Design direction

- **Editorial technical, not generic SaaS.** Warm paper background, ink text, electric blue and cyan inherited from the r4 mark, a single sharp lime highlight. Oversized tight display headings; monospace eyebrows and labels.
- **A visible system.** Blueprint grid motifs, numbered steps, pipeline cards and section rules make the architecture legible. The design is made from typography, CSS and inline SVG — no external fonts, images or icon packages.
- **Readable docs.** `DocPage` pairs a shared top bar/footer with a section sidebar, readable measure, scrollable tables/code, optional right-hand contents, and previous/next links. Mobile uses a native `<details>` navigation, so no JavaScript-menu island is needed.
- **Motion with restraint.** A single hero pulse and hover/focus transitions; everything is wrapped in `prefers-reduced-motion`. Content never depends on animation.
- **Accessibility.** Semantic landmarks and heading order, visible focus rings, skip link, labelled sections/tables, contrast-safe text, 44px touch targets for primary controls, no color-only meaning.
- **Performance.** No web fonts. Home, features and docs have zero islands and therefore do not fetch React. Only `/demo` hydrates `counter` and `bff`. Sidebar and page links use `data-r4-link` so navigation stays with the r4 client router.

### Tokens (initial)

`--paper #f6f3eb`, `--paper-2 #fffdf8`, `--ink #111816`, `--muted #5b6660`, `--line #d8d8cc`, `--blue #2563eb`, `--cyan #06b6d4`, `--lime #c8f15a`, `--night #0b1420`. Display type uses a system serif display stack; UI and body use the system sans stack; labels and code use the monospace stack.

## Implementation shape

1. **Shared server-rendered chrome and primitives** — new `MainProps` (`description`, `path`), metadata in `<head>`, skip link, top navigation, mobile `<details>` navigation, footer, active link state. Components: `SiteHeader`, `SiteFooter`, `DocPage`, `Breadcrumbs`, `PageToc`, `PagePager`, `CodeBlock` (server-side token colouring), `Callout`, `Pill`, `Icon`, `FeatureCard`, `BenchBar`, `StepList`.
2. **Content model** — content pages render through one TSX handle, `content`, with separate components in `app/web/content/*.tsx` and a registry keyed by path. Rust maps each route to `Page::new(ContentProps { path }, layout_props(...))`; page metadata, cache policy and `sitemap.xml` come from one Rust table. Page HTML is cached (docs/marketing: `public, max-age=300, stale-while-revalidate=600`).
3. **Home and demo pages** — dedicated `home.tsx` and `demo.tsx` handles. Home has no islands. Demo embeds the existing counter and an upgraded BFF island with a typed greeting form; `not-found` gets helpful links; `about` joins the content pages; `/stream` remains intact.
4. **Routes and ops** — all page routes in the `routes!` manifest (including each content page, so the client router matches them); native `/sitemap.xml`, `/robots.txt` and `/llms.txt` handlers built from shared data; no auth or session demo beyond the existing anonymous greeting; keep all BFF endpoints.
5. **Content** — write all pages against the r4 alpha.5 source, docs and benchmark evidence. Code samples must compile conceptually against the documented API and match this repo's structure where they describe it.
6. **Tests and docs** — update the existing 52 HTTP/compat tests for the new information architecture while keeping feature coverage (pages/RPC/stream/assets/cache/security), update VRT snapshots and flows, add content/route/a11y/SEO assertions, update README/benchmark docs.

## Verification and quality gate

- Build: `pnpm build`, debug app build, `pnpm typecheck`, codegen checks.
- Tests: `pnpm test` (HTTP, features, compat, dev, codegen) and `pnpm test:vrt`; refresh intentional snapshots. Add focused tests for every new route, titles/descriptions, the route manifest, sitemap/robots/llms, no-island marketing pages, and demo island hydration/RPC input.
- Browser QA: inspect desktop and mobile screenshots for all page families, keyboard navigation, skip link, mobile menu, contrast, overflow, console errors, 404 and client navigation without reload.
- Performance: use the same `.tmp/perf-probe.mjs` before and after for uncached SSR, cached SSR, API health and streaming, plus artifact sizes. This change deliberately adds content and CSS; asset/bundle growth from the new pages is called out explicitly and is not disguised as a regression. Avoid adding any production dependency, font, image or client React to non-demo pages. If unchanged paths regress in throughput or memory beyond noise, flag it before finishing.

## Non-goals / honesty guardrail

Do not call r4 production-ready, all-Rust, zero-build, or a drop-in replacement. Node 26 remains the build/dev CLI. RSC, PPR, HMR, an app SSG pipeline, nested layouts, a client data router and built-in database/auth screens are not shipped. Cache L1 is per process. Benchmarks are local, single-host snapshots, not a framework verdict.

## Implementation outcome

Status: implemented and verified; the quality-gate deltas below were explicitly accepted by the user on 2026-12-30.

- 31 pages in `/routes.json`: home, demo, and 29 content pages sharing the `content` handle. `/stream` and the branded 404 remain outside the manifest.
- New `/docs/api/*`, `/features/*`, `/migrate/*`, `/why`, `/philosophy`, `/architecture`, `/benchmarks`, `/compare`, `/faq`, `/roadmap` and `/about` pages are server-rendered React content behind a shared `DocPage`.
- Only `/demo` has islands (`counter`, `greet`, `bff`). No other public page has an island marker; a browser-level test confirms they request no React vendor, island registry or island module.
- `AssetServer::from_public_paths` with a `PUBLIC_ASSETS` allowlist replaces the app-root scan for browser publishing. Server-only pages/components/content/build files return 404 and are absent from the import map. The import map shrank from 81 entries / 6,479 B to 56 entries / 4,619 B.
- Added `/sitemap.xml`, `/robots.txt` and `/llms.txt`, generated from the same `CONTENT_PAGES` metadata as routes and document titles. `/sitemap.xml` and `/robots.txt` honour `X-Forwarded-Host` / `X-Forwarded-Proto`.
- Added the upgraded BFF island, the `greet` typed-RPC island, the branded 404, the live demo, metadata (description, Open Graph, Twitter), skip link, responsive mobile navigation and current-section states.
- `app/web/build.mjs` now minifies the V8 server bundle; baseline and final artifacts are measured below.

Verification run after the final edits:

| Check | Result |
| --- | --- |
| `pnpm typecheck` | pass |
| `pnpm test` | 63 Node tests pass + 1 dev-supervisor test passes + view/typegen drift checks pass |
| `pnpm test:vrt` | 27 Playwright tests pass (21 snapshot files, 14 desktop pages, mobile, behavior, flow) |
| `.tmp/visual-audit.mjs` (39 desktop/mobile visits) | 0 problems; one h1 per page, no horizontal overflow, no console/page errors, no missing alt/labels, 0 React/island requests on home, 8 expected module requests on demo |
| `git diff --check` | clean |
| Browser QA | reviewed home, docs, demo, benchmarks, architecture, philosophy, about and 404 screenshots at 1440 and 390 widths; fixed duplicate brand word, missing runtime-panel padding, Ext-link icon wrapping and mobile code-block overflow |

## Quality-gate review (accepted)

Measured on the same Apple host, same repository worktree, before any edit (baseline commit `15abe20`) and after the final build. The quality gate treats any regression in performance, memory or bundle size as a blocking no-go until the user explicitly accepts the measured delta. **These deltas were flagged and then explicitly accepted by the user on 2026-12-30; the measurements remain recorded here.**

### Artifact and payload sizes

| Metric | Baseline | Final | Change |
| --- | ---: | ---: | ---: |
| V8 server bundle `app/bundle.js` | 501,971 B | 762,118 B (minified; 1,242,537 B before minification) | +260,147 B / +51.8% |
| Import map JSON | 6,479 B / 81 entries | 4,619 B / 56 entries | −1,860 B / −28.7% |
| Source stylesheet `app/web/style.css` | 1,779 B (gzip 674 B) | 69,156 B | +67,377 B |
| Production-minified stylesheet actually served | not captured before edit | 54,214 B (gzip 11,253 B) | new design; cannot compare like-for-like |
| `/about` HTML (identity) | 7,577 B (gzip 1,362 B) | 26,694 B (gzip 5,603 B) | +19,117 B / +252%, gzip +311% |
| Home HTML (identity) | not captured before edit (baseline shell was comparable to `/about`) | 50,974 B (gzip 8,752 B) | content addition |
| Debug app binary | 166,903,632 B | 167,073,744 B | +170,112 B / +0.10% |

The server bundle grew because the server renders 31 pages of original content and code samples inside V8; minifying it cut 480,419 B and kept the final growth to 51.8% rather than 147.5%. The stylesheet and HTML growth is the new information architecture, design system and content. No dependency, font, image package, analytics or non-demo client React was added.

### Load probe (same `.tmp/perf-probe.mjs`; debug binary; 16 connections, 2.5 s per scenario)

| Scenario | Baseline req/s | Final req/s | Change | Baseline → final p50 |
| --- | ---: | ---: | ---: | ---: |
| `ssr-uncached` (`GET /?bench=<random>`) | 4,085 | 1,079 | −73.6% | 3.60 → 13.64 ms |
| `ssr-cached` (`/about`) | 7,396 | 2,816 | −61.9% | 1.98 → 5.18 ms |
| `api-health` (native Axum, unchanged handler) | 20,180 | 21,052 | +4.3% | 0.72 → 0.70 ms |
| `stream` (unchanged stream path) | 7,299 | 6,891 | −5.6% (within approximate noise) | 0.98 → 0.99 ms |
| Peak RSS (`/metrics`, after all scenarios) | 420,184,064 B | 526,778,368 B | +106,594,304 B / +25.4% | — |

- The two SSR scenarios now render and transfer the requested full website content: home is ~51 KB raw HTML and the cached `/about` route is ~26.7 KB instead of the earlier 7.6 KB shell. The likely causes of the SSR throughput drop are the larger React trees (especially home) and the larger response bodies, not a change to the r4 runtime or its Cargo pin. The native health route and the streaming route are unchanged code paths and stayed in the noise band.
- Peak RSS rose during the unique-query run, which retained thousands of ~51 KB home pages in L1 while ten V8 lanes held the larger server bundle. This was not separately isolated or tuned. No CPU-per-request figure or Lighthouse score was captured for the redesigned site, so no claim is made for those.
- No production dependency, web font, image, external icon package, analytics, or React on any public page other than `/demo` was added. `api-health`, `stream`, CSP, ISR, manifest, asset, RPC and compatibility tests remain green.

**User decision (2026-12-30): accepted.** In-session, the user explicitly selected “Yes — I accept the deltas” for the content-driven size, SSR-throughput and peak-RSS increases listed above. The quality gate is therefore accepted for this change. The measurements and the open tradeoffs remain recorded here.
