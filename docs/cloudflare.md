# Cloudflare Workers deployment

Live showcase: **https://r4js.motss.workers.dev**

This is a static snapshot of the site's pages and browser assets, served through a small Cloudflare Worker that emulates the JSON endpoints used by the live demo. It is not the Rust r4 runtime: Cloudflare Workers cannot run the native Axum + V8 binary directly. The full r4 app remains the source of truth and the Render/Docker deployment.

## Hostname

Cloudflare's workers.dev URLs take the form:

```text
<worker-name>.<account-subdomain>.workers.dev
```

The current Cloudflare account's workers.dev subdomain is `motss`. A bare `r4js.workers.dev` is therefore not an assignable Workers hostname. The Worker is named `r4js`, so its URL is:

```text
https://r4js.motss.workers.dev
```

A custom domain can be attached to the Worker later if a shorter hostname is wanted. Changing the account's workers.dev subdomain would affect every existing `*.motss.workers.dev` Worker, so this deployment does not do that.

## What gets deployed

Files under `workers/r4js/`:

| Path | Purpose |
| --- | --- |
| `wrangler.jsonc` | Worker `r4js`; static assets binding `ASSETS`; `run_worker_first: true`; `html_handling: none` so exact paths, trailing slashes and 404s stay under Worker control |
| `src/worker.mjs` | Request router, security headers, asset cache policy, API/RPC/crawler emulation, dynamic 404 |
| `export.mjs` | Boots the real built r4 server locally, captures pages/assets/metadata/CSP headers, writes Markdown mirrors, rewrites crawler-file origins |
| `verify.mjs` | 19 HTTP + Playwright checks for a local or live URL |
| `public/` | Generated snapshot (ignored by git) |
| `src/site.generated.mjs` | Generated page/asset metadata and captured headers (ignored by git) |

The export captures:

- all 31 manifest pages and `/stream` from the built app, plus a `/missing` 404 template;
- every fingerprinted target in the allowlisted import map, the versioned router and route manifest, stable router/manifest paths, import map JSON, the official r4 logo, the generated favicon/touch icons, and the self-hosted `theme.js`;
- the prepared `robots.txt`, `sitemap.xml`, `llms.txt` and `llms-full.txt`, generated against a placeholder origin and rewritten by the Worker to the request origin;
- a Markdown mirror for every one of the 31 manifest pages in `public/__markdown`, derived from the rendered HTML snapshot (including labelled descriptions of diagrams and proper code fences);
- the layout's `Link` header, page `Cache-Control`, the CSP (including the import-map script hash) and the other security headers from the r4 responses.

Snapshot internals are never public paths. Requests for `/__pages/*`, `/__crawlers/*`, the server bundle, source modules or any other unpublished file get the 404 page with status 404.

## Worker behaviour

| Request | Response |
| --- | --- |
| Any page path in the manifest | Captured HTML, original page cache policy and `Link` header, captured security headers. Island scripts hydrate from the captured assets. |
| `/stream` | Captured final HTML of the streaming demo; it is not streamed chunk by chunk on Workers. |
| `/routes.json`, `/__r4/router.js` | `Cache-Control: no-cache` |
| Fingerprinted JS/CSS, versioned router and route manifest | `public, max-age=31536000, immutable` |
| Brand icons, `/r4-logo.png`, `/theme.js` | Captured static assets; the official r4 logo and favicon/touch icons. `/theme.js` initialises and toggles the light/dark theme (including `document.startViewTransition`); old `/icon.svg` and `/logo.svg` return 404 |
| `/api/health`, `/api/metrics` | Worker-emulated JSON with real numbers for this isolate's page/RPC counters |
| `/api/hello?name=Ada`, `/api/echo` | Worker-emulated plain-text / JSON responses with the same validation and error shapes |
| `/_rpc/bff.greet` | Worker-emulated typed greeting envelope; `no-store`; validates empty names, JSON-only, 400/404/415 responses |
| `/healthz`, `/metrics` | Worker-emulated plain text for the platform check and Prometheus-style counters |
| `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt` | Captured templates with the placeholder origin replaced by `new URL(request.url).origin` |
| `/docs/getting-started.md`, `/index.md`, `/architecture.md`, … | The page's generated Markdown mirror, `text/markdown; charset=utf-8`, cache 5 min with stale-while-revalidate |
| A page URL with `Accept: text/markdown` | The same Markdown mirror at the HTML URL. HTML responses carry `Vary: Accept` and a `Link` entry `rel="alternate"; type="text/markdown"` |
| Unknown path | 404 page with the requested path interpolated into the sentence "Nothing is routed at …", status 404, `no-store` |

The Worker applies the captured CSP and security headers to every response. Dynamic endpoints also return `Allow` headers for rejected methods. A `HEAD` request gets the same headers with no body.

## Agent-readable output on the Workers deployment

The Cloudflare export adds an LLM surface on top of the regular HTML:

- **`/llms.txt`** is the existing r4 index, with an added "Markdown on this host" section that names the per-page mirrors and the `Accept` negotiation.
- **`/llms-full.txt`** is the one-file guide served by the r4 app (origin-aware). It covers the short version, request path, code shape, features, limits, comparisons and links.
- **Every manifest page has a `.md` mirror** generated at export time from the same HTML snapshot the Worker serves. Examples: `/index.md`, `/docs/getting-started.md`, `/architecture.md`. The mirror includes the page summary, headings, lists, tables, code fences, and labelled diagram descriptions.
- **Content negotiation:** adding `Accept: text/markdown` to a page URL returns its Markdown mirror with `Vary: Accept`.
- **Discovery:** HTML page responses carry `Link: <…md>; rel="alternate"; type="text/markdown"`; the layout also links `/llms.txt` as an alternate.

These Markdown mirrors are generated and served only by the Cloudflare deployment; the r4 origin serves `/llms.txt` and `/llms-full.txt` directly. See [redesign.md](redesign.md) for the content changes behind them.

## What is deliberately not emulated

- **No Rust/V8 runtime.** Pages are snapshots; there is no per-request React SSR, no ISR state machine, no queue or deadline, and no r4 renderer. Changing source files changes the live site only after a new export + deploy.
- **No security boundary for RPC.** The greeting is anonymous. Sessions, CSRF-token validation, RPC route authorization and rate limits are not enforced by the Worker shim. Do not put private data behind these emulated endpoints.
- **Ephemeral counters.** `/api/metrics`, `/healthz` and the Prometheus endpoint report in-memory counters for the current Worker isolate. They are illustrative, not aggregate r4 metrics, and reset on isolate eviction.
- **No streaming transport.** `/stream` is the completed HTML snapshot.
- **No strong ETag logic from r4.** Cloudflare static assets handle HTTP validation and caching for snapshotted files.
- **No cache-purge API or `Cache-Tag`.** The snapshot preserves page cache-control but not r4's tag invalidation.
- **No 103 Early Hints.** Viewing this on workers.dev does not exercise r4's origin 103 path.

For the real runtime, SSR/ISR/RPC/session/security behaviour, use the Render/Docker deployment described in [deploy.md](deploy.md), which runs [app/src/app.rs](../app/src/app.rs) directly.

## Reproduce and deploy

`pnpm export:cf` builds/typegens the app, builds the debug binary and starts it on a loopback port:

```sh
pnpm install
pnpm export:cf
```

Output goes to `workers/r4js/public` and `workers/r4js/src/site.generated.mjs` (both ignored by git). Use `CF_EXPORT_PORT` to choose another loopback port for the temporary server.

Preview and verify locally (two terminals; Wrangler is fetched through `pnpm dlx` and pinned to `4.177.0`):

```sh
pnpm preview:cf
# in another terminal
CF_VERIFY_URL=http://127.0.0.1:4492 pnpm verify:cf
```

Deploy with a Cloudflare API token that can edit Worker scripts and assets, and the account ID:

```sh
export CLOUDFLARE_API_TOKEN="…"        # Workers Scripts:Edit, Workers Routes:Edit
export CLOUDFLARE_ACCOUNT_ID="…"
pnpm deploy:cf
pnpm verify:cf                           # defaults to https://r4js.motss.workers.dev
```

If a local session already exports a differently named token, map it for this command instead of copying its value into a file:

```sh
CLOUDFLARE_API_TOKEN="$CF_API_TOKEN_MOTSS_FYI" CLOUDFLARE_ACCOUNT_ID="…" pnpm deploy:cf
```

Wrangler is intentionally not a dependency of the r4 app; `pnpm dlx` runs it without changing the lockfile. The only new dev dependency for this deployment tooling is `linkedom`, used by the export script for HTML-to-Markdown conversion; it is not in the client or server bundle. `pnpm install --frozen-lockfile` passes.

## Verification

The deployment was verified live with:

```sh
pnpm verify:cf
```

Local and live runs pass all 19 checks:

- 31-page manifest and 32 HTML routes with unique titles/descriptions; all 29 content pages have a one-paragraph "In short" block with 2–4 bullets and a 2–5 section TOC; six guides include a copy-ready AI prompt at #ai-prompt;
- official r4 brand: the header/footer use `/r4-logo.png`, no old `icon.svg`/`logo.svg` or "R4 + React" markup, `theme.js` and its toggle are present, and the old logo paths return 404;
- the home diagram plus the seven feature/architecture diagrams are present and accessible;
- CSP and all security headers, page cache policy, immutable fingerprinted assets and no-cache stable assets;
- all 32 HTML routes served with status 200, including bare `/stream`;
- `/api/health`, `/api/metrics`, `/api/hello`, `/api/echo`, `/healthz`, `/metrics`, `/_rpc/bff.greet` success and error envelopes;
- `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt` using the live origin;
- Markdown mirrors: `.md` pages, `/index.md`, documents with `In short`, guide AI prompts and code fences, `Accept: text/markdown`, `Vary: Accept`, the `Link` alternate and the llms.txt Markdown note;
- six guide AI prompts: one block, TOC link and guide/llms-full links on Get started, CLI and the four framework migration guides; none on other pages; Markdown mirrors keep the prompt heading and text;
- dynamic 404 and blocking of five snapshot/server-only paths;
- browser: home has no island markers and makes zero React/island requests; `/demo` hydrates all three islands, increments the counter, calls the typed greeting, reads the BFF panel;
- browser: client-side navigation, active nav state, browser back;
- browser: system `prefers-color-scheme: dark` uses the dark palette; the labelled toggle changes theme, persists in localStorage through reload, and calls `document.startViewTransition` exactly once (with a no-animation fallback under reduced motion, covered by the VRT suite);
- browser: no runtime or console errors, 404 page, and no horizontal overflow at 390 px on all 31 manifest pages and `/stream`.

## Change flow

After changing site content or design:

```sh
pnpm deploy:cf
pnpm verify:cf
```

`pnpm deploy:cf` always rebuilds the app, re-exports the snapshot and deploys it, so a stale static snapshot cannot silently be promoted. The export reads the CSP hash and asset fingerprints from the same build, so they stay consistent.
