import type { TocItem } from "../components/doc-page.js";
import { DocPage } from "../components/doc-page.js";
import { A, CheckList, CodeBlock, Ext } from "../components/ui.js";

const COMPARE_TOC: TocItem[] = [
  { id: "how-to-use", label: "How to read the table" },
  { id: "capability-map", label: "Capability map" },
  { id: "versions", label: "Versions and caveats" },
];

const COMPARE_COLUMNS = [
  "r4 0.0.1-alpha.5",
  "Next.js 16.5.3",
  "React Router 8.5.5",
  "TanStack Start 1.170.3",
  "Remix 3 3.5.0",
  "Astro 7.5.3",
];

type CompareRow = { area: string; cells: string[] };

const COMPARE_ROWS: CompareRow[] = [
  {
    area: "Runtime and server ownership",
    cells: [
      "Rust: Axum and Tokio own HTTP. React 19 SSR runs in-process in V8 isolates.",
      "Node.js server. React Server Components and Server Actions are central.",
      "React on Node or platform adapters. Vite handles dev and build.",
      "Isomorphic code on Vite or Rsbuild. Node 22.12+ or compatible.",
      "TypeScript Fetch handlers on Node 24.3+, Bun or Workers. No bundler.",
      "Vite 8. Static output or on-demand SSR adapters.",
    ],
  },
  {
    area: "Rendering and hydration",
    cells: [
      "Buffered and streamed SSR. Strict islands: only named island modules hydrate, and pages without markers ship no React. No RSC.",
      "RSC, SSR, SSG, ISR and streaming. “use client” marks client modules.",
      "SSR, SPA, static prerender, streaming. Full route-tree hydration; RSC framework mode is unstable.",
      "Full-document SSR, selective SSR, SPA, prerender. RSC and deferred hydration are experimental.",
      "Server-rendered tree, streaming Frames, clientEntry partial hydration, SPA. No RSC.",
      "Static-first, on-demand SSR, client islands and server islands.",
    ],
  },
  {
    area: "Page cache and ISR",
    cells: [
      "Opt-in ISR via Cache-Control: memory L1, optional memory or Redis L2, SWR single-flight, query-aware keys, tags. 1 MiB records.",
      "ISR, use cache, cacheLife, cacheTag, revalidateTag. Cache Components needs the Node runtime.",
      "No built-in ISR. Prerender plus loader revalidation and HTTP caching headers.",
      "No ISR scheduler. Prerender plus Cache-Control and a CDN; router-level SWR.",
      "No ISR engine. Cache-Control, ETag, Vary and CDN caching.",
      "Route caching via a configured provider; adapter CDN providers are experimental.",
    ],
  },
  {
    area: "Typed server calls",
    cells: [
      "#[rpc], ts-rs typegen, generated TS client; authenticated by default, scopes, sessions, CSRF.",
      "TypeScript Server Functions and Server Actions.",
      "Typed loaders and actions; no stable RPC layer.",
      "Typed createServerFn with validators, streaming and progressive enhancement.",
      "No documented typed RPC or server-function layer.",
      "Typed Zod-validated Actions and sessions; no general-purpose RPC layer.",
    ],
  },
  {
    area: "Deployment",
    cells: [
      "One platform-specific Rust binary with embedded V8; optional Redis. No serverless adapter.",
      "Node or Docker, Vercel, adapters, static export.",
      "Node, Docker, serverless, edge and static hosting via adapters.",
      "Nitro Node or Docker, Rsbuild servers, serverless and platform guides.",
      "Fetch handler on Node, Bun, Workers and other fetch runtimes.",
      "Static files or SSR adapters for the target host.",
    ],
  },
  {
    area: "Maturity and ecosystem",
    cells: [
      "0.0.1-alpha.5. Core Rust crate is publish = false. Small ecosystem.",
      "Mature, widely deployed, deep ecosystem and platform tooling.",
      "Mature React routing line; v8 is ESM-only.",
      "Stable v1 since October 2026; many separately versioned packages.",
      "New 3.5.0 line with its own runtime; the Remix 2 React ecosystem did not carry over. Docs unfinished.",
      "Mature content platform; mixed-framework islands and a broad adapter ecosystem.",
    ],
  },
];

export function ComparePage() {
  return (
    <DocPage
      path="/compare"
      title="r4 compared with five frameworks"
      lede="A capability map of r4 0.0.1-alpha.5 beside Next.js 16.5.3, React Router 8.5.5, TanStack Start 1.170.3, Remix 3 3.5.0 and Astro 7.5.3, checked on 2026-12-27. It records documented capabilities, not a verdict."
      toc={COMPARE_TOC}
      summary={
        <ul>
          <li>r4 is Rust-first: Axum and Tokio own HTTP, and React 19 SSR runs in-process in V8.</li>
          <li>It is alpha, with a small ecosystem, no RSC, PPR or Server Actions, no HMR and no serverless adapter.</li>
          <li>Weigh it against team language, runtime, cache topology and how much client React you want.</li>
        </ul>
      }
    >
      <h2 id="how-to-use">How to read the table</h2>
      <p>
        “Built in” means the project documents a capability as first-class. “Via adapter or CDN”
        means it relies on a host, an adapter or a standard HTTP header. Extra code can close most
        gaps. The table records documented capability only, not quality, stability or fit.
      </p>
      <h2 id="capability-map">Capability map</h2>
      <div
        className="table-wrap"
        role="region"
        aria-label="Capability comparison of r4 with five frameworks, checked 2026-12-27"
        tabIndex={0}
      >
        <table>
          <thead>
            <tr>
              <th scope="col">Capability</th>
              {COMPARE_COLUMNS.map(column => (
                <th key={column} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {COMPARE_ROWS.map(row => (
              <tr key={row.area}>
                <td>{row.area}</td>
                {row.cells.map((cell, index) => (
                  <td key={index}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2 id="versions">Versions and caveats</h2>
      <p>
        Stable versions were checked on 2026-12-27 against the public npm registry or JSR and the
        official documentation and changelogs: Next.js 16.5.3, React Router 8.5.5, TanStack Start
        1.170.3, Remix 3 3.5.0 and Astro 7.5.3. r4 is this repository’s pinned 0.0.1-alpha.5 tag;
        the equivalent-app benchmark was measured on 2026-12-28 and this page was written on
        2026-12-30. Versions move quickly; re-check a cell before you rely on it.
      </p>
      <p>
        This is not a verdict. The <A href="/benchmarks">benchmarks</A> are single-host,
        equivalent-app smoke tests. If you are moving from one of these frameworks, use the{" "}
        <A href="/migrate">migration guides</A>.
      </p>
    </DocPage>
  );
}

const FAQ_TOC: TocItem[] = [
  { id: "status", label: "Status and stability" },
  { id: "runtime", label: "Node, Axum and React" },
  { id: "operations", label: "Caching, deployment and security" },
  { id: "start", label: "Where to start" },
];

export function FaqPage() {
  return (
    <DocPage
      path="/faq"
      title="r4 FAQ: status, limits and next steps"
      lede="Short answers to the questions developers ask before trying r4 0.0.1-alpha.5."
      toc={FAQ_TOC}
      summary={
        <ul>
          <li>Status: 0.0.1-alpha.5, for evaluation and prototypes. Pin the version; APIs may move.</li>
          <li>Node 26 runs the build and dev loop. Axum and Tokio serve requests from one Rust binary.</li>
          <li>No RSC, PPR, Server Actions, HMR, app-level SSG or client data router.</li>
          <li>Opt-in ISR with per-process L1 and optional Redis L2; no distributed scheduler.</li>
        </ul>
      }
    >
      <h2 id="status">Status and stability</h2>
      <h3>Is r4 production-ready?</h3>
      <p>
        No. r4 is 0.0.1-alpha.5: use it for evaluation and prototypes, pin the Rust dependency tag
        (<code>v0.0.1-alpha.5</code>) and the matching CLI release, and expect API and deployment
        changes. There is no stability promise, large ecosystem or complete platform.
      </p>
      <h3>How stable is the API?</h3>
      <p>
        Alpha APIs may move. alpha.3 made RPC authenticated by default, required{" "}
        <code>application/json</code> for RPC and made cache keys keep query order. Generated-view
        and typegen drift checks catch accidental drift within a pinned version; they cannot
        prevent intentional churn.
      </p>
      <h2 id="runtime">Node, Axum and React</h2>
      <h3>Is Node still required?</h3>
      <p>
        Yes for the build and dev loop, which use Node 26. No for serving: the production Rust
        binary embeds V8 and serves HTML, assets, RPC and streams, and this repository’s Docker
        runtime image has no Node. <code>r4 start</code> is a Node CLI that reads the manifest and
        launches the binary: a launcher, not a request handler.
      </p>
      <h3>Does r4 replace Axum?</h3>
      <p>
        No. r4 is built on Axum 0.8 and Tokio. Handlers are ordinary Axum handlers: extractors,
        <code>Form</code>, <code>Redirect</code> and Tower layers still apply. r4 adds{" "}
        <code>Page</code>, the ISR <code>Cache</code>, <code>routes!</code>, the V8 renderer, the
        asset server and typed RPC. Native Axum routes can sit beside the renderer; this site’s{" "}
        <code>/api/*</code> endpoints do.
      </p>
      <h3>What React features are missing?</h3>
      <p>
        No React Server Components, Flight, Partial Prerendering or Server Actions. Pages get data
        from Rust handlers and serializable props; mutations use native forms, handlers and typed
        RPC. There is no app-level SSG pipeline (<code>r4 build</code> does not prerender routes; a
        core <code>ssg</code> utility exists for fixture bundles), no HMR or Fast Refresh (dev
        rebuilds and reloads the page), no nested layouts (one layout per page), no file-based
        routing and no client data router. Styling is plain CSS and CSS Modules only: no Tailwind
        integration, Sass or Less, and no image or font optimizer. If RSC is central to your app,
        r4 is the wrong shape.
      </p>
      <h2 id="operations">Caching, deployment and security</h2>
      <h3>Is caching automatic or distributed?</h3>
      <p>
        Neither by default. A handler opts in with <code>Cache-Control</code>: <code>max-age</code>,
        <code>s-maxage</code> and <code>stale-while-revalidate</code> set the policy. The page cache
        has memory L1, optional memory or Redis L2, query-aware keys, tags and one background refresh
        per key. Records top out at 1 MiB; streams and responses with custom headers or cookies
        bypass the cache; L1 invalidation is not broadcast. <code>x-cache</code> and{" "}
        <code>/metrics</code> show what happened.
      </p>
      <h3>How do I deploy it?</h3>
      <p>
        As one platform-specific Rust binary that embeds V8; Redis is optional. Containers work:
        the repository’s <code>Dockerfile</code> builds a multi-stage image for Render. Serverless is
        not a packaged target: no adapter ships, and the in-process V8 pool and per-process cache
        assume a long-lived server. Node is needed to build, not to run. Early Hints are HTTP/1.1
        only, first request per connection, GET or HEAD, with a 16 KiB request-head limit; a CDN
        must emit its own 103.
      </p>
      <h3>What security ships?</h3>
      <p>
        Sessions (memory or Redis), per-session CSRF tokens, RPC scopes and authenticated-by-default
        RPC. Production rejects the dev authorizer. CSP hashes, security headers, body caps and RPC
        budgets are built in. Login, password hashing, identity proof, object-level authorization,
        per-client rate limits, quotas and audit logs remain application work. No database, ORM,
        migrations, login UI, identity provider, file-upload service or content layer ships.
      </p>
      <h2 id="start">Where to start</h2>
      <p>
        Read the <A href="/features">features overview</A> for what ships and the{" "}
        <A href="/docs/getting-started">getting-started guide</A> for a first app.{" "}
        <A href="/architecture">Architecture</A> traces one request; the{" "}
        <A href="/roadmap">roadmap</A> lists what is partial or missing.
      </p>
      <p>
        Report API, cache or documentation problems on the{" "}
        <Ext href="https://github.com/r4pidjs/r4">r4 repository</Ext> (private; access required) or{" "}
        <Ext href="https://github.com/r4pidjs/r4-app">this site’s repository</Ext>.
      </p>
    </DocPage>
  );
}

const ROADMAP_TOC: TocItem[] = [
  { id: "shipped", label: "Shipped" },
  { id: "partial", label: "Partial, with limits" },
  { id: "proposed", label: "Proposed" },
  { id: "not-planned", label: "Not planned" },
];

export function RoadmapPage() {
  return (
    <DocPage
      path="/roadmap"
      title="r4 roadmap: shipped, partial and proposed"
      lede="Status of the r4 repository at the pinned 0.0.1-alpha.5 tag, read on 2026-12-30. Alpha APIs may move and no dates are promised."
      toc={ROADMAP_TOC}
      summary={
        <ul>
          <li>Shipped: Rust request path, React 19 SSR through V8, strict islands, opt-in ISR, typed RPC, sessions.</li>
          <li>Partial: cache, Early Hints, auth defaults, renderer pool and dev loop, each with a stated limit.</li>
          <li>Proposed: Phase 14 multi-renderer support and a Phase 15 Rust CLI. Not planned: HMR, a client data router, an SSG pipeline, nested layouts.</li>
        </ul>
      }
    >
      <h2 id="shipped">Shipped in 0.0.1-alpha.5</h2>
      <CheckList
        items={[
          <>Rust <strong>Axum and Tokio</strong> request path, explicit routes with optional generated view handles, one layout per page, buffered and streamed React 19 SSR in V8.</>,
          <>Strict islands plus HTML navigation with the History API, opt-in preload and View Transitions. A page with no island markers ships no React.</>,
          <>ISR with memory L1 and optional memory or Redis L2, SWR single-flight, query-aware keys and tags; strong ETags, compression, Link headers and 103 Early Hints.</>,
          <><code>#[rpc]</code> with ts-rs typegen and a generated client; authenticated-by-default access, scopes, sessions, CSRF; CSP hashes, security headers, body caps and RPC budgets; <code>/healthz</code> and <code>/metrics</code>.</>,
          <>Oxc, Lightning CSS and Rolldown; <code>r4 build</code>, <code>start</code>, <code>dev</code>, <code>typegen</code> and <code>views</code>; dev supervisor, error overlay, V8 snapshot and one Rust binary.</>,
        ]}
      />
      <p>
        The repository’s suites cover HTTP, compatibility, the dev supervisor, codegen drift and
        browser flows. Two upstream examples exist: a small showcase app and an API-backed
        RealWorld storefront with a cart island, Docker and Render configuration and browser tests.
        Neither is a published template package.
      </p>
      <h2 id="partial">Partial, with limits</h2>
      <div
        className="table-wrap"
        role="region"
        aria-label="Limits and partial features of r4 0.0.1-alpha.5"
        tabIndex={0}
      >
        <table>
          <thead>
            <tr>
              <th scope="col">Area</th>
              <th scope="col">Where the edge is</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Page cache</td>
              <td>
                Opt-in, 1 MiB records. Streams and responses with custom headers or cookies bypass
                it. L1 is per process; Redis L2 shares records but does not broadcast L1
                invalidation.
              </td>
            </tr>
            <tr>
              <td>Early Hints</td>
              <td>
                HTTP/1.1 only, first request per connection, GET or HEAD, 16 KiB request-head
                limit. A CDN must emit its own 103.
              </td>
            </tr>
            <tr>
              <td>Renderer pool</td>
              <td>
                Fixed pool sized from the CPU budget; the default clamps workers to 1–4. No
                autoscaler; a synchronous render blocks its lane.
              </td>
            </tr>
            <tr>
              <td>Styling and dev loop</td>
              <td>
                Plain CSS and CSS Modules only: no Sass, Less, Vanilla Extract, Tailwind integration,
                or image and font optimizer. Dev rebuilds and does a full reload; no HMR.
              </td>
            </tr>
            <tr>
              <td>Validation and maturity</td>
              <td>
                Phase 11 real-world validation is partial; the Phase 12 100% coverage gate is active.
                0.0.1-alpha.5, core Rust crate <code>publish = false</code>, small ecosystem.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <h2 id="proposed">Proposed, not promised</h2>
      <p>
        Two phases are written down in the repository. Neither is shipped; both can change, shrink
        or never land. No dates are promised.
      </p>
      <ul>
        <li>
          <strong>Phase 14: multi-renderer support.</strong> Renderer adapters beyond React 19:
          Preact, Solid, Lit, Vue, Angular and optionally Stencil. Rust still owns routing, actions,
          cache and responses; a renderer turns a render job into markup and hydrates an island.
          Scoped to exit after Solid and Lit.
        </li>
        <li>
          <strong>Phase 15: a Rust CLI, build and supervisor.</strong> Replace the Node 26 CLI
          tooling with Rust equivalents while browser code stays JavaScript or TypeScript.
          Rolldown, Oxc and Lightning CSS remain part of the build. Proposed, not started. If it
          lands, Node would no longer be needed to build or run r4.
        </li>
      </ul>
      <h2 id="not-planned">Not planned</h2>
      <p>
        These are decisions, not a backlog: the feature tracker and rejected-features notes record
        them.
      </p>
      <CheckList
        tone="cross"
        items={[
          <>HMR and Fast Refresh: rebuild plus full reload is the dev path.</>,
          <>A client data router: navigation swaps server HTML; no route data payload, loader/action model or pending UI.</>,
          <>An SSG app pipeline: a core <code>ssg</code> utility exists for fixture bundles; app routes use ISR and a CDN.</>,
          <>Full bundle mode: the asset server and import maps are the path.</>,
          <>Nested layouts: one layout per page.</>,
          <>File-system-only routing: routes are explicit Rust; <code>web/pages</code> only generates view handles.</>,
        ]}
      />
      <p>
        For the blunt version, read the <A href="/faq">FAQ</A>; for what exists now, start at the{" "}
        <A href="/features">features hub</A>.
      </p>
    </DocPage>
  );
}

const ABOUT_TOC: TocItem[] = [
  { id: "what-this-is", label: "What this site is" },
  { id: "built-on-r4", label: "How it is built on r4" },
  { id: "verify", label: "Verify it" },
  { id: "sources", label: "Sources" },
];

const ISLAND_CHECK = `curl -sS http://127.0.0.1:3000/about | grep -c 'data-island="' || true`;

export function AboutPage() {
  return (
    <DocPage
      path="/about"
      title="About this site"
      lede="An introduction to r4, built with the 0.0.1-alpha.5 runtime and served by it. It comes from the r4-app repository."
      toc={ABOUT_TOC}
      summary={
        <ul>
          <li>This is a showcase and introduction to r4, not an official r4 product site.</li>
          <li>Rust handlers own requests, React 19 renders to HTML through V8, and only the demo hydrates islands.</li>
          <li>Claims come from the upstream r4 repository at 0.0.1-alpha.5. Benchmarks are single-host smoke tests.</li>
        </ul>
      }
    >
      <h2 id="what-this-is">What this site is</h2>
      <p>
        This site lives in the <Ext href="https://github.com/r4pidjs/r4-app">r4-app repository</Ext>{" "}
        and explains the runtime at the pinned 0.0.1-alpha.5 tag: what ships, what is limited and
        what is missing. It is also a working example of that version, paired with React 19.3.1.
      </p>
      <h2 id="built-on-r4">How it is built on r4</h2>
      <p>
        The site is served by r4 itself. Rust handlers own routes, headers, cache policy and the
        small native Axum BFF under <code>/api/*</code>. Content pages are React 19 rendered to HTML
        through the in-process V8 renderer, with ISR cache headers; same-origin links use the core
        HTML client router.
      </p>
      <p>
        Only <A href="/demo">/demo</A> hydrates islands (three named ones). Pages like this have no
        island markers and ship no React. Content is server-only TSX, one component per page behind
        a single content handler; the shared <code>DocPage</code> supplies the chrome. Icons are
        inline SVG and type is the system stack. No web fonts, CSS framework or analytics. There is
        no pre-rendered marketing build: pages render on request, and the route’s{" "}
        <code>Cache-Control</code> decides what the ISR cache stores. The only images are the brand
        mark and favicons served from the binary. Oxc, Lightning CSS and Rolldown build the assets;
        Node 26 runs the CLI for build and dev, and the request path is the Rust binary.
      </p>
      <h2 id="verify">Verify it</h2>
      <p>
        View the source of this page: no <code>data-island</code> markers means the island registry
        and React vendor are never requested. The generated <A href="/routes.json">route manifest</A>,
        <A href="/sitemap.xml">sitemap</A> and <A href="/llms.txt">llms.txt</A> are public. Response
        headers show the delivery behavior: <code>x-cache</code>, <code>ETag</code> and{" "}
        <code>Link</code>.
      </p>
      <CodeBlock
        compact
        lang="bash"
        title="Island-free check"
        code={ISLAND_CHECK}
        caption="Prints 0 when the page has no island markers."
      />
      <h2 id="sources">Sources</h2>
      <p>
        Framework claims come from the upstream r4 repository at 0.0.1-alpha.5: its README, design
        philosophy, feature guides, technical appendix and benchmark. Stable versions were checked
        2026-12-27; the equivalent-app benchmark was measured on 2026-12-28; this page was written
        on 2026-12-30.
      </p>
      <p>
        Benchmark numbers are single-host smoke tests on an Apple M1 Max (10 logical CPUs, 64 GB,
        macOS 27.3.1), with the load generator and servers sharing the machine. Read the{" "}
        <A href="/benchmarks">benchmarks</A> for method and caveats before quoting a number. These
        are server-response smoke tests, not a framework verdict. The benchmark bars on the{" "}
        <A href="/">home page</A> quote the upstream equivalent-app run measured 2026-12-28; they
        are separate from this repository’s alpha.5 load numbers and should not be mixed with
        them. Where this site and upstream differ, the pinned source and this repository’s usage
        win.
      </p>
      <p>
        Report stale claims in the <Ext href="https://github.com/r4pidjs/r4">r4 issue tracker</Ext>
        (private; access required) or <Ext href="https://github.com/r4pidjs/r4-app">r4-app</Ext>.
        Next, follow one request through the <A href="/architecture">architecture</A>.
      </p>
    </DocPage>
  );
}
