# Dark mode, view transitions and the official r4 mark

Date: 2026-12-31. This follow-up addresses two direct user requests: support dark mode and use the document View Transition API; and stop using the invented "R4 + React" gradient lockup, because the project is r4 only.

## The official brand is r4 only

The previous iteration wrongly kept the first site build's invented gradient square and "R4 + React" wordmark as if they were r4's logo. They have been removed:

- The official mark is the r4pidjs GitHub organization avatar: **https://avatars.githubusercontent.com/u/355323739?v=4** — a white "r" and orange "4" on a black square. It is stored untouched as `app/static/r4-logo.png` (460×460).
- The header and footer show that PNG at 30 px (27 px on narrow screens), with the accessible name "r4 home". There is no "+ React" lockup anywhere in the chrome. The product copy can still describe React 19, but the mark and name are r4.
- `scripts/brand.mjs` now renders the favicon and touch icon from the official PNG using Playwright. `favicon.ico` is 8,003 B and `apple-touch-icon.png` is 2,579 B, replacing the 59 KB/17 KB generated from the invented SVG.
- `app/static/icon.svg` and `app/static/logo.svg` were deleted, as were their routes. `/icon.svg` and `/logo.svg` now return the 404 page. The r4 route list has `/r4-logo.png`, `/favicon.ico`, `/apple-touch-icon.png` and `/apple-touch-icon-precomposed.png`; the Cloudflare exporter captures the logo and theme script too.
- No mark was redrawn, traced or re-generated. The source PNG is the organization avatar itself.

## Dark mode

The palette is now the official mark's exact triad: black **#0a0b0d**, orange **#ff4d1c** and off-white **#f4f4f2**. Both modes use those exact three colors — no warm cream, no darkened or hue-shifted orange. Light mode is paper #f4f4f2, ink #0a0b0d, accent #ff4d1c. Dark mode is paper #0a0b0d, ink #f4f4f2, accent #ff4d1c. Surfaces, muted text and rules are `color-mix()` values between the mark's black and off-white; soft accent surfaces are mixes with the mark's orange; code blocks are the mark's black with its off-white text.

Exact orange is 5.94:1 on the logo's black and 2.97:1 on its off-white, so light mode does not use it for small text. Links are ink with exact-orange underlines; kickers use ink with an orange square; the hero's second line is exact orange on a brand-black block (5.94:1); buttons are exact orange with brand-black text. Focus rings use ink in light and orange in dark. This replaces the previous substituted oranges (#e84412 and #b6380c) that did not match the mark. Theme-dependent color values are paired with CSS `light-dark()` in the main token block in `app/web/style.css`: paper, surface, ink, muted, rules, accent, warning, code background, diagram skeletons and error states. `:root { color-scheme: light dark; }` lets a browser without JavaScript follow the OS setting automatically. `:root[data-theme="light"]` and `:root[data-theme="dark"]` set the used color scheme when the toggle has chosen one.

- **System first:** on first load without a stored choice, `theme.js` follows `prefers-color-scheme`; later OS changes are followed only while no explicit choice is stored.
- **Manual toggle:** an icon button in the header, labelled "Switch color theme", has a moon icon in light and a sun icon in dark. It is hidden until the theme script has marked the root with `js`, so it never appears as a dead control without JavaScript. Its accessible name is stable; the icon changes.
- **Persistence:** the choice is stored in `localStorage` under `r4-theme` and restored before the page body renders. It survives reloads and the router's client-side swaps (the attribute lives on `<html>`).
- **No flash:** `app/static/theme.js` is a 3.8 KB self-hosted classic script placed in the head after the stylesheet links and before the module router. It sets `data-theme`, `js` and the `theme-color` meta before first paint, and later handles the guide prompt Copy prompt button and the per-page description/social metadata after `r4:page` navigation. It needs no CSP change because it is same-origin, not inline.
- **Browser chrome:** `<meta name="color-scheme" content="light dark">` plus a `theme-color` meta that the script updates (`#f4f4f2` light, `#0a0b0d` dark).
- **Brand and components:** the official logo sits on its exact black or exact off-white in each mode. Code blocks/API panel are brand black with brand off-white text; borders, diagram skeleton fills, form input backgrounds, error states and selection/focus colors use derived tokens so they do not invert incorrectly.

## document.startViewTransition

Clicking the toggle calls `document.startViewTransition(() => commit(theme))` when the API exists and when `prefers-reduced-motion: reduce` is not set. The callback sets the root attribute, meta color and storage. Browsers without the API, or users who request reduced motion, get the same theme change without animation. A 220 ms root cross-fade is defined for `::view-transition-old(root)` and `::view-transition-new(root)`, with a reduced-motion override to disable it.

This matches r4's router, which already uses `document.startViewTransition` for page swaps unless the layout sets `data-view-transition="off"`. The site does not opt out, so navigation and theme switches use the same document transition mechanism.

## Verification

- `pnpm typecheck` passes.
- `pnpm test` passes 69 Node tests plus the dev-supervisor and codegen checks. New assertions cover theme.js presence/order, the toggle markup, the official logo route, the absence of old icon/logo routes, and the guide prompt markup plus architecture/CPU-RSS claims.
- `pnpm test:vrt` passes 36 Playwright tests, including the guide prompt clipboard and per-button feedback tests, client-navigation metadata sync, the new dark screenshots (home, API reference, demo), system dark on load, toggle state, storage, the view-transition call count, reduced-motion fallback, client-navigation persistence, and refreshed baselines for the official logo/theme toggle on every page.
- `workers/r4js/verify.mjs` passes 19 checks against Wrangler: official brand/theme assets and 404s for old marks, browser system dark, toggle, persistence and exactly one `document.startViewTransition` call, plus the existing HTTP, markdown, CSP and island checks.
- Responsive audit: all 31 routes at 320, 390, 768, 961, 1024, 1100 and 1280 px, with zero horizontal overflow after the header control was added.
- Manual review: light/dark home, API reference and demo screenshots at desktop and mobile; no console or runtime errors.

## Size and performance note

Dark mode adds real code. At the exact-theme step, `theme.js` was 2,256 B, the stylesheet 45,042 B source / 35,825 B served / 7,411 B gzipped, and home HTML 28,343 B. Unused icon definitions and old helper CSS/JS were removed at that point, so the server bundle was 576,308 B (581,045 B after the redesign, −4.7 KB).

With the guide prompt copy button, the architecture/benchmark additions and the review fixes, the current `theme.js` is 3,780 B, the stylesheet 46,549 B source / 37,024 B served / 7,554 B gzipped, and the server bundle 593,813 B. The exported snapshot has 806,571 B of page HTML and 314,109 B of assets (up from 311,386 B after the exact-theme step); home HTML is 28,534 B (28,343 B at the exact-theme step, after the diagram label began showing N lanes). The later client additions are 1.5 KB of source CSS and 1.5 KB added to `theme.js` for the copy handler and navigation metadata sync; the rest is server-rendered guide, architecture and benchmark content.

## Related

- [Redesign](redesign.md), [Cloudflare deployment](cloudflare.md), [Website plan](website-plan.md).
