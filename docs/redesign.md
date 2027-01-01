# Redesign: quieter, shorter, easier to read

Date: 2026-12-31. This iteration responds to direct user feedback on the first complete site:

1. some pages explain too much in prose when a picture would carry the idea;
2. the UI read as AI-generated marketing;
3. there was too much information and no clear direction;
4. the site was not friendly to LLM readers;
5. do not reinvent the r4 logo.

## Design direction: from editorial marketing to a technical manual

The old look used oversized serif italics, lime and rainbow card tones, repeated eyebrow slogans and a large call-to-action footer on every page. The new system uses:

- warm paper (#f7f5ef), ink, one blue accent and thin rules *(the accent was later resampled from the official logo: orange #ff4d1c on #0a0b0d — see [theme.md](theme.md))*;
- one sans-serif family for display and body, with monospace only for labels and code;
- a 64 px header, a small footer without a repeated CTA, and a quiet documentation shell;
- flat feature rows, simple tables and understated code blocks instead of gradient cards, badges and stacked callouts;
- 2–4 section headings per content page with one "In short" summary before the body.

**Branding correction (follow-up, same day).** This redesign initially reused the invented gradient square and "R4 + React" lockup from the first site build, and wrongly called them r4's logo. They were not. The invented `app/static/icon.svg` and `app/static/logo.svg` were deleted; the site now uses the official r4 mark — the r4pidjs GitHub organization avatar (white "r" and orange "4" on black), untouched as `app/static/r4-logo.png`. Header/footer use that 30 px mark with no "+ React" lockup, and favicons/touch icons are rendered from it. `/icon.svg` and `/logo.svg` now 404. No logo was redrawn. See [theme.md](theme.md).

## Direction instead of a wall of text

The home page has one clear headline and one narrative: what r4 is → how a request works → four jobs r4 does → the alpha trade → the benchmark → choose your next path. It no longer carries a hero mock trace, a second feature grid, a code showcase, four migration cards and two separate honesty sections.

All 29 content pages now have an "In short" summary (2–4 concrete bullets) while keeping 2–4 h2 sections. Duplicated slogans, repeated alpha disclaimers and repeated "next page is yours" copy were removed. The longest page body is now about 9.2k characters; the API reference pages remain the densest by design.

| Measure | Before | After |
| --- | --- | --- |
| Home main text | 7,739 chars | 4,110 chars (−47%) |
| Getting started main text | 15,002 chars | 7,298 chars (−51%) |
| Seven Features pages, main text | 55,816 chars | 36,069 chars (−35%) |
| All 32 page bodies, main text | 292,955 chars | ~162,000 chars (−45%) |
| Home page height at 1440 px | 7,448 px | 3,726 px |
| Home HTML response | 50,974 B | 27,507 B |
| Server bundle | 762,118 B | 581,045 B (−24%) |
| Served CSS | 54,214 B raw / 11,253 B gzip | 32,937 B raw / 7,067 B gzip |

The text measurements count main content with tags and whitespace stripped, using the same method before and after.

## Pictures that carry the idea

Seven hand-authored SVG diagrams now do explanatory work on eight pages:

- **Request flow** — home and Architecture: Axum → V8 lane → HTML/islands, with native API/RPC bypassing V8.
- **Render lanes** — React SSR: request queue, V8 isolate lanes, buffered/streamed output.
- **Island boundary** — Islands: an island-free page next to a page where only marked regions hydrate.
- **Cache lifecycle** — Caching: fresh, stale and expired ranges on one timeline, plus L1/L2.
- **RPC pipeline** — Typed RPC: Rust types → ts-rs typegen → generated TS client → JSON POST.
- **Asset pipeline** — Assets: source → Oxc/Lightning CSS/Rolldown → fingerprinted import map → browser cache.
- **Response anatomy** — Delivery: optional 103 Early Hints, then HTTP headers and the browser path.

Each diagram is inline SVG (no new asset requests), uses the page palette, has an accessible name, a visible caption, and a mobile scroll hint. The diagrams replace prose; the same pages keep only the surrounding explanation a reader needs.

## LLM-friendly surfaces

- `/llms.txt` — existing index, now links to the full guide. On the Cloudflare deployment it also explains the Markdown mirrors.
- `/llms-full.txt` — one self-contained, origin-aware guide to r4, its request path, core APIs, limits, comparisons, and links. Served by the r4 app (`app/llms-full.txt`) and captured by the Worker with the request origin substituted.
- **Per-page Markdown** — the Cloudflare export generates a Markdown mirror for every one of the 31 manifest pages from the rendered HTML snapshot. Examples: `/docs/getting-started.md`, `/index.md`, `/architecture.md`. These are Worker-only generated files (under the ignored public snapshot), so they cannot drift from the page HTML at deploy time.
- **Content negotiation** — a page URL with `Accept: text/markdown` returns the Markdown mirror at the same URL. HTML page responses carry `Vary: Accept` and a `Link` entry `rel="alternate"; type="text/markdown"`; the layout also declares `/llms.txt` as a text/markdown alternate.
- **Clean source shape** — one h1, 2–4 scannable h2 sections, explicit summaries, concrete examples and tables, no decorative pseudo-headings. Missing spaces around inline code, links and emphasis were also fixed (125 JSX boundary fixes).

The Worker-only mirrors derive from the rendered snapshot, including the SVG diagram descriptions. The r4 origin serves `/llms.txt` and `/llms-full.txt`; the Markdown mirrors and content negotiation are added by the Cloudflare Worker at export/deploy time. See [cloudflare.md](cloudflare.md).

## Verification

- `pnpm typecheck` passes.
- `pnpm test` passes 67 Node tests (66 at the redesign; one added with the dark-mode follow-up), the dev-supervisor test and codegen checks. Tests cover summaries, diagram presence, content budgets, `/llms-full.txt`, the text/markdown alternate link and theme.js.
- `pnpm test:vrt` passes 33 Playwright tests (27 before the three dark screenshots and three theme behaviour tests were added).
- `workers/r4js/verify.mjs` passes 19 checks against the Wrangler local Worker (17 at the redesign; official brand and browser dark/view-transition checks were added): health/RPC/echo; metadata and security headers; every page and its summary/diagram; markdown mirrors and negotiation; link/robots/sitemap; 404 and blocked internals; cache headers; browser hydration, counter, RPC and BFF panel; client navigation; 404; all pages at 390 px without horizontal overflow.
- A separate inline-space scanner found 125 JSX text/element boundaries that React trimmed; all were fixed and a rescan reports zero missing boundaries.
- No inline styles are used under the CSP. No external fonts, images or icon packages were added. The new `linkedom` dev dependency is only for HTML-to-Markdown export; `pnpm install --frozen-lockfile` passes.

## Related

- [Website plan](website-plan.md) — original content and information architecture (its visual direction is superseded by this note).
- [Cloudflare deployment](cloudflare.md) — Worker architecture, hostname constraint, Markdown surface, commands and limitations.
- [Deploy](deploy.md) — the full runtime on Render/Docker.
- [Dark mode, view transitions and the official r4 mark](theme.md) — the follow-up that corrected the brand, added dark mode and used `document.startViewTransition`.
