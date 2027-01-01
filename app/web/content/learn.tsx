import { DocPage } from "../components/doc-page.js";
import { ScaleDiagram } from "../components/diagrams.js";
import { A, ArrowLink, Callout, CodeBlock } from "../components/ui.js";

const WHY_TOC = [
  { id: "who", label: "Who it is for" },
  { id: "wager", label: "The design wager" },
  { id: "what-you-get", label: "What you get" },
  { id: "when-not", label: "When not to use it" },
];

export function WhyPage() {
  return (
    <DocPage
      path="/why"
      title="Why r4"
      lede="r4 is an HTTP-first framework for React 19: Axum and Tokio own the request path in Rust, an in-process V8 pool renders components to HTML, and the browser runs React only for marked islands."
      summary={
        <ul>
          <li>Axum and Tokio own HTTP. React 19 renders inside a bounded V8 pool only when a route needs it.</li>
          <li>A page without island markers ships no React JavaScript. Marked islands hydrate independently.</li>
          <li>Cache policy, preload hints and validators are standard HTTP headers.</li>
          <li>The API is 0.0.1-alpha.5 and the ecosystem is small.</li>
        </ul>
      }
      toc={WHY_TOC}
    >
      <h2 id="who">Who it is for</h2>
      <p>
        r4 is for teams with React experience who want Rust to own the HTTP server: routing, body
        limits, timeouts, compression and cache policy. It fits products where most pages are content or
        transactions that need little client React, and where ISR, typed browser calls and CSP
        defaults should come from the framework rather than from separate tools.
      </p>
      <ul>
        <li>You want the deployment artifact to be one Rust binary.</li>
        <li>Most pages are HTML, with a known, enumerable set of interactive islands.</li>
        <li>
          You want <code>Cache-Control</code>, <code>ETag</code> and <code>Link</code> to drive
          caching and preloads.
        </li>
        <li>You can accept alpha APIs while evaluating the architecture.</li>
      </ul>

      <h2 id="wager">The design wager</h2>
      <p>
        Most React frameworks put a JavaScript server in the request path. r4 starts from a different
        split. Axum and Tokio own HTTP. React 19 renders inside a V8 isolate lane in the same
        process, and HTML is the navigation format. The browser hydrates only the islands the page
        marks. A native Axum handler can answer JSON without entering V8 at all.
      </p>
      <p>
        The trade is deliberate. A page without island markers never requests React, and a page with
        islands loads only their modules plus one shared vendor. Cache policy is read from{" "}
        <code>Cache-Control</code> and expressed in response headers. The cost is Rust on the server
        side and a narrower feature set than the main React frameworks.
      </p>

      <h2 id="what-you-get">What you get</h2>
      <ul>
        <li>
          <strong>A real client budget.</strong> Island-free pages request no React vendor.
          Interactive pages hydrate only the islands that exist in their HTML.
        </li>
        <li>
          <strong>Cache behaviour you can explain.</strong> <code>Cache-Control</code>,{" "}
          <code>x-cache</code>, <code>ETag</code> and <code>Link</code> are visible in the response,
          and the page cache reads the same policy a CDN would.
        </li>
        <li>
          <strong>One source for the server boundary.</strong> Rust handlers own the data and the
          response. With <code>#[rpc]</code> and typegen, Rust stays the source of truth for
          TypeScript calls too.
        </li>
        <li>
          <strong>Fewer runtime moving parts.</strong> One Rust process serves HTTP and renders React.
          Redis is optional for a shared L2 cache, not a second application server.
        </li>
        <li>
          <strong>Axum stays available.</strong> Native BFF routes, extractors, Tower layers and custom
          servers work beside the r4 page path.
        </li>
        <li>
          <strong>Fail-closed defaults.</strong> RPC routes are authenticated by default, inline script
          CSP uses hashes, and the dev authorizer cannot be installed in a production application.
        </li>
      </ul>

      <h2 id="when-not">When not to use it</h2>
      <ul>
        <li>
          You depend on React Server Components, Server Actions, HMR, nested file-based layouts or a
          mature client data router. r4 has none of these.
        </li>
        <li>
          You want a large hiring pool, many maintained adapters, or a bundled database, auth UI,
          image optimiser or content layer.
        </li>
        <li>You cannot take on Rust to extend the server, or pre-1.0 API churn. r4 is 0.0.1-alpha.5.</li>
        <li>
          You need a Node-free toolchain. The CLI and build use Node 26 and Cargo; “no Node” describes
          the request path only.
        </li>
      </ul>

      <Callout kind="warn" title="Alpha status">
        r4 is ready to explore, not turnkey production infrastructure. See{" "}
        <A href="/faq">the FAQ and limits</A> and <A href="/roadmap">the roadmap</A> before treating
        it as a production commitment.
      </Callout>

      <p>
        <ArrowLink href="/philosophy">Read the design rules</ArrowLink>
      </p>
    </DocPage>
  );
}

const PHILOSOPHY_TOC = [
  { id: "rules", label: "The rules" },
  { id: "optional", label: "Conveniences stay optional" },
  { id: "rejected", label: "What r4 rejects" },
  { id: "review", label: "Review questions" },
];

const OPTIONAL_CONVENIENCES = [
  ["routes! macro", "Optional sugar. A plain Axum route table is the contract."],
  ["Generated view handles", "Optional codegen. Explicit PageHandle and LayoutProps impls remain valid."],
  ["r4 typegen client", "Optional. Generated types plus plain fetch work without it."],
  ["Cache-Tag", "Optional CDN extension. Cache-Control is the core policy."],
  ["Islands folder", "Convention. An explicit hydration boundary remains possible."],
  ["r4 build", "Optional. A custom Axum server must work without it."],
];

const REJECTED_ITEMS = [
  "A custom cache config file when Cache-Control exists.",
  "A client data router that fetches JSON to decide what a page looks like.",
  "A mandatory build step.",
  "File-based routing as the only way to declare routes.",
  "A private RPC protocol that cannot be called with fetch.",
  "Next.js-style proprietary behaviour that requires learning a parallel platform.",
];

export function PhilosophyPage() {
  return (
    <DocPage
      path="/philosophy"
      title="Design philosophy"
      lede="r4's feature decisions follow a short set of rules: use standard HTTP and web APIs, declare boundaries, and keep every convenience optional."
      summary={
        <ul>
          <li>HTTP methods, status codes, headers and streams are the API.</li>
          <li>Cache policy is Cache-Control. Typed calls are fetch plus JSON.</li>
          <li>A helper must stay removable without rewriting the app.</li>
          <li>A mandatory build step or a private protocol is rejected.</li>
        </ul>
      }
      toc={PHILOSOPHY_TOC}
    >
      <h2 id="rules">The rules</h2>
      <ol>
        <li>
          <strong>HTTP is the API.</strong> Use methods, paths, status codes, headers and streams. If a
          capability cannot be explained as HTTP, that is a warning sign.
        </li>
        <li>
          <strong>Prefer web primitives.</strong> <code>Cache-Control</code>, <code>ETag</code>,{" "}
          <code>Vary</code>, <code>FormData</code>, <code>fetch</code>, ESM and import maps are the
          vocabulary.
        </li>
        <li>
          <strong>Do not invent a private protocol.</strong> No private cache format, client data
          format or RPC transport that plain <code>fetch</code> cannot speak.
        </li>
        <li>
          <strong>Prefer explicit boundaries.</strong> A client entry, route table or type boundary is
          declared, not inferred from a folder name alone.
        </li>
        <li>
          <strong>Keep helpers removable.</strong> A helper must compile to standard behaviour. If
          removing it means rewriting the app, it has become a platform instead of a convenience.
        </li>
        <li>
          <strong>No mandatory build step.</strong> A build is an optimisation. A custom Axum server
          must still work without it.
        </li>
      </ol>

      <h3>Where the rules land</h3>
      <div
        className="table-wrap"
        role="region"
        aria-label="r4 features mapped to standard HTTP primitives"
        tabIndex={0}
      >
        <table>
          <thead>
            <tr>
              <th scope="col">Feature</th>
              <th scope="col">Standard primitive</th>
              <th scope="col">r4 default</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Routing</td>
              <td>HTTP method + path</td>
              <td>Explicit Rust route table; <code>routes!</code> is optional sugar</td>
            </tr>
            <tr>
              <td>ISR</td>
              <td><code>Cache-Control</code> + <code>ETag</code></td>
              <td>Cache parses response headers; <code>Cache-Tag</code> is an optional CDN extension</td>
            </tr>
            <tr>
              <td>Static generation</td>
              <td>Static files + <code>Cache-Control</code></td>
              <td>No app SSG pipeline</td>
            </tr>
            <tr>
              <td>Assets</td>
              <td>ESM + HTTP caching</td>
              <td>Rolldown, Oxc and Lightning CSS through the asset server</td>
            </tr>
            <tr>
              <td>Typed calls</td>
              <td><code>fetch</code> + JSON</td>
              <td>ts-rs types; the generated client is optional</td>
            </tr>
            <tr>
              <td>Dev reload</td>
              <td>HTTP + SSE</td>
              <td>Full page reload; HMR and Fast Refresh are out of scope</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 id="optional">Conveniences stay optional</h2>
      <p>Each convenience must remain optional.</p>
      <div
        className="table-wrap"
        role="region"
        aria-label="r4 conveniences and how they stay optional"
        tabIndex={0}
      >
        <table>
          <thead>
            <tr>
              <th scope="col">Convenience</th>
              <th scope="col">How it stays optional</th>
            </tr>
          </thead>
          <tbody>
            {OPTIONAL_CONVENIENCES.map(([name, note]) => (
              <tr key={name}>
                <td><code>{name}</code></td>
                <td>{note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 id="rejected">What r4 rejects</h2>
      <ul>
        {REJECTED_ITEMS.map(item => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <h2 id="review">Review questions</h2>
      <p>Every feature has to answer these before it ships:</p>
      <ol>
        <li>What standard HTTP or web primitive does this use?</li>
        <li>What happens if the developer writes the standard version by hand?</li>
        <li>Can the convenience be removed without rewriting the app?</li>
        <li>Is it opt-in?</li>
        <li>Does it reduce real complexity, or create a new model to learn?</li>
      </ol>
      <p>
        Weak answers mean the feature does not ship. A new runtime protocol is a separate product
        decision.
      </p>

      <p>
        <ArrowLink href="/architecture">See the architecture</ArrowLink>
      </p>
    </DocPage>
  );
}

const ARCHITECTURE_TOC = [
  { id: "scale", label: "Tokio and N isolates" },
  { id: "request-path", label: "The request path" },
  { id: "components", label: "Components" },
  { id: "limits", label: "Boundaries and limits" },
];

const COMPONENTS = [
  {
    name: "AppState",
    where: "r4::app",
    owns: "Renderer, cache, assets, CSP, RPC router, sessions and route manifest.",
  },
  {
    name: "Page + IsrCache",
    where: "r4::app",
    owns: "Typed props, one layout, cache policy and headers; fresh / stale / miss state, single-flight refresh, query-aware keys, L1 memory and optional L2.",
  },
  {
    name: "V8Renderer",
    where: "r4::v8_renderer",
    owns: "A bounded pool of V8 lanes for buffered and streamed React 19 renders, with deadlines and recycling.",
  },
  {
    name: "AssetServer",
    where: "r4::app::AssetServer",
    owns: "Allowlisted browser source, in-process Oxc and Lightning CSS transforms, import maps and fingerprints.",
  },
];

export function ArchitecturePage() {
  return (
    <DocPage
      path="/architecture"
      title="Architecture"
      lede="One Rust process: Tokio handles HTTP and I/O asynchronously, N V8 isolate lanes render React in parallel, and the browser hydrates only marked islands."
      summary={
        <ul>
          <li>Tokio multiplexes in-flight HTTP and I/O on worker threads. CPU-bound React work spreads across N V8 isolate lanes; N = <code>R4_RENDER_WORKERS</code>.</li>
          <li>Each lane is one OS thread with one isolate. Lanes share one process, ISR cache, asset server and V8 platform; more cores or processes add capacity.</li>
          <li>Native Axum handlers and cache hits bypass V8. Alpha.5 peaked at 114–121 MiB RSS for health, cached SSR and static, and 287 MiB after uncached SSR (10 workers).</li>
        </ul>
      }
      toc={ARCHITECTURE_TOC}
    >
      <h2 id="scale">Tokio concurrency, N isolate lanes</h2>
      <ScaleDiagram />
      <p>
        Node's event-loop concurrency comes from async I/O. r4 has the same shape on Tokio: a
        request is an async task, and awaiting a body, socket, timer or cache lookup releases the
        thread to do other work. Tokio's multi-thread runtime keeps many in-flight requests moving
        without one thread per request. Those handlers never wait on a render lane.
      </p>
      <p>
        React rendering is CPU work, so r4 spreads it across a pool of N V8 isolate lanes instead
        of serialising it on one JavaScript thread. Each lane is one OS thread with its own isolate.
        A render job waits in a bounded queue, goes to the least-loaded lane, carries a deadline
        that includes queue time, and a watchdog can recycle a stuck lane.{" "}
        <code>R4_RENDER_WORKERS</code> sets N; this app defaults it to the available CPU budget.
      </p>
      <ul>
        <li>
          <strong>More cores, more lanes.</strong> In the equivalent-app smoke test the same
          uncached page served 25,928 req/s with one V8 worker and 41,617 req/s with ten on the
          10-core benchmark host.
        </li>
        <li>
          <strong>Low CPU per request.</strong> The alpha.5 paired probe measured 0.145 ms of
          server CPU for cached SSR and 0.498 ms for uncached SSR. A native health response took
          0.031 ms.
        </li>
        <li>
          <strong>Memory stays in one process.</strong> Peak RSS with ten workers was 121 MiB for
          cached SSR, 287 MiB for uncached SSR, and 114–118 MiB for health and static CSS. That
          includes the Rust server, V8 isolates, caches and the benchmark app.
        </li>
      </ul>
      <p>
        <ArrowLink href="/benchmarks#cpu-memory">See the CPU, memory and throughput method</ArrowLink>
      </p>

      <h2 id="request-path">The request path</h2>
      <p>
        Axum matches an explicit Rust route. The app router caps request bodies at 64 KiB, attaches
        security headers and CSP, and marks HTML with <code>Cache-Control: no-transform</code>. RPC
        and session routes share a budget of 64 concurrent requests and a 30-second timeout, with a
        256 calls/s window for RPC and 64/s for session creation.
      </p>
      <p>
        <code>Page::send</code> then checks the ISR cache: a fresh hit returns stored HTML, a stale hit
        returns it and starts one background refresh per key, and a miss sends a render job to the
        least-loaded V8 lane. The renderer admits a job within the queue cap and enforces a deadline
        that includes queue wait. Native Axum handlers answer JSON, assets, health checks and crawler
        files without entering the pool.
      </p>
      <p>
        A public <code>Cache-Control</code> opts a page into ISR. r4 parses <code>max-age</code>,{" "}
        <code>s-maxage</code> and <code>stale-while-revalidate</code>; <code>s-maxage</code> wins and
        a bare public policy defaults to 60 s revalidation and 300 s stale. Records are limited to
        1 MiB, memory tiers default to 10,000 entries and 64 MiB, and streams or
        cookie/custom-header responses bypass shared storage. The cache key includes raw query order.
      </p>
      <p>
        Buffered HTML up to 1 MiB is compressed with zstd, Brotli, gzip or deflate and gets a quoted
        SHA-256 <code>ETag</code> over the exact encoded bytes. Document resources are merged into a <code>Link</code> preload header
        and stored with the ISR record. In the browser, the HTML router swaps the page root via the
        History API. Without <code>data-island</code> markers, React is never imported; with them,
        it loads only the named islands and one shared vendor.
      </p>
      <p>
        <code>AssetServer</code> publishes only allowlisted browser source, transforms TypeScript,
        TSX, JSX and CSS in process with Oxc and Lightning CSS, and maps stable specifiers to
        content-fingerprinted URLs. Production assets are immutable for a year; stable URLs revalidate
        with <code>no-cache</code>. Server-only pages, the server bundle and Cargo source stay out of
        the import map and <code>/__assets</code>.
      </p>

      <h2 id="components">Components</h2>
      <p>Four values carry most of the architecture. All of them live in the same Rust process.</p>
      <div className="table-wrap" role="region" aria-label="r4 architecture components" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Component</th>
              <th scope="col">Module</th>
              <th scope="col">Owns</th>
            </tr>
          </thead>
          <tbody>
            {COMPONENTS.map(component => (
              <tr key={component.name}>
                <td><code>{component.name}</code></td>
                <td><code>{component.where}</code></td>
                <td>{component.owns}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        <code>routes!</code> builds the Axum routes and the <code>RouteManifest</code> the client
        router reads. <code>RpcRouter</code> and <code>SessionManager</code> handle typed JSON RPC,
        fail-closed access levels, sessions, CSRF and cookie policy in the same process. The{" "}
        <code>@r4pidjs/r4</code> CLI runs on Node 26 for build and dev only.
      </p>

      <h2 id="limits">Boundaries and limits</h2>
      <ul>
        <li>
          <strong>No Node in the request path does not mean no Node anywhere.</strong> The CLI and dev
          supervisor require Node 26; Cargo and the build scripts run at build time.
        </li>
        <li>
          <strong>A synchronous render occupies its lane.</strong> Async work multiplexes, but a
          blocking render cannot. Deadlines protect the server from worst-case stalls; they do not
          make a single render parallel inside one lane. A blocking render past the earliest deadline
          is terminated by the watchdog and the lane is replaced.
        </li>
        <li>
          <strong>Streams and cache are separate paths.</strong> Streamed HTML is not stored in ISR
          and has no buffered strong ETag. Streaming uses a bounded per-request chunk channel with
          backpressure.
        </li>
        <li>
          <strong>Early Hints have conditions.</strong> Origin 103 is HTTP/1.1 first-request only, for
          GET or HEAD with <code>Accept: text/html</code> and <code>Sec-Fetch-Dest</code> absent or
          document. HTTP/2, non-documents and heads over 16 KiB are not classified. It also depends
          on calling <code>r4::app::serve</code>; this showcase calls <code>axum::serve</code>{" "}
          directly, so 103 is not active here. A CDN must build its own hints from the final{" "}
          <code>Link</code> header.
        </li>
        <li>
          <strong>L1 is per process.</strong> Redis L2 can share records, but the cache API has no
          cross-process L1 invalidation or distributed scheduler.
        </li>
        <li>
          <strong>No RSC, PPR, HMR or app SSG pipeline.</strong> This architecture renders React 19 to
          HTML; it does not ship a Flight serialiser or a static-site mode.
        </li>
        <li>
          <strong>The client router is small.</strong> It swaps the whole page root and scrolls to
          the top. There is no client data router, route-level pending UI or full focus and scroll
          restoration.
        </li>
      </ul>

      <p>
        <ArrowLink href="/benchmarks">See the benchmarks and method</ArrowLink>
      </p>
    </DocPage>
  );
}

const BENCHMARK_TOC = [
  { id: "equivalent-app", label: "Equivalent-app SSR test" },
  { id: "cpu-memory", label: "CPU and peak RSS" },
  { id: "app-history", label: "This app: alpha.2 → alpha.5" },
  { id: "limits", label: "Limits and method" },
  { id: "reproduce", label: "Reproduce it" },
];

const EQUIVALENT_RESULTS = [
  { name: "r4", detail: "10 V8 workers", rps: "41,617", trials: "39,596 · 42,254 · 41,617", p50: "0.64 ms", p99: "3.21 ms", bytes: "6,587" },
  { name: "r4", detail: "1 V8 worker", rps: "25,928", trials: "22,715 · 27,316 · 25,928", p50: "1.07 ms", p99: "3.66 ms", bytes: "6,587" },
  { name: "Remix 3", detail: "3.5.0", rps: "13,724", trials: "13,724 · 12,949 · 14,889", p50: "2.02 ms", p99: "5.45 ms", bytes: "6,397" },
  { name: "Astro", detail: "7.5.3 · Node", rps: "5,795", trials: "5,729 · 5,795 · 6,347", p50: "5.13 ms", p99: "13.68 ms", bytes: "7,142" },
  { name: "React Router", detail: "8.5.5", rps: "3,987", trials: "2,921 · 4,108 · 3,987", p50: "7.25 ms", p99: "22.74 ms", bytes: "4,608" },
];

const EQUIVALENT_CPU_MEMORY = [
  { name: "r4", detail: "10 V8 workers", rps: "35,611", cpu: "0.135", rss: "136.8" },
  { name: "r4", detail: "1 V8 worker", rps: "25,313", cpu: "0.074", rss: "47.9" },
  { name: "Remix 3", detail: "3.5.0", rps: "11,915", cpu: "0.080", rss: "291.1" },
  { name: "Astro", detail: "7.5.3 · Node", rps: "4,832", cpu: "0.225", rss: "286.0" },
  { name: "React Router", detail: "8.5.5", rps: "3,810", cpu: "0.326", rss: "274.3" },
];

const ALPHA5_CPU_MEMORY = [
  { scenario: "ssr-uncached", rps: "13,419.2", cpu: "0.498", rss: "286.9" },
  { scenario: "ssr-cached", rps: "37,917.3", cpu: "0.145", rss: "121.1" },
  { scenario: "stream", rps: "11,732.1", cpu: "0.508", rss: "308.6" },
  { scenario: "api-health", rps: "82,651.6", cpu: "0.031", rss: "114.4" },
  { scenario: "static-stylesheet", rps: "83,183.3", cpu: "0.047", rss: "118.4" },
];

const HISTORY_RESULTS = [
  { scenario: "ssr-uncached", a2: "1,980.4", a3: "5,873.5", a4: "3,794.2", a5: "13,419.2", delta: "+577.6%" },
  { scenario: "ssr-cached", a2: "2,131.1", a3: "7,035.3", a4: "4,144.0", a5: "37,917.3", delta: "+1,679.2%" },
  { scenario: "stream", a2: "14,673.1", a3: "15,421.5", a4: "13,827.6", a5: "11,732.1", delta: "−20.0%" },
  { scenario: "api-health", a2: "80,639.2", a3: "88,677.4", a4: "83,123.3", a5: "82,651.6", delta: "+2.5%" },
  { scenario: "static-stylesheet", a2: "68,998.4", a3: "3,253.4", a4: "76,351.4", a5: "83,183.3", delta: "+20.6%" },
];

const REPRODUCE_CODE = [
  "pnpm install",
  "pnpm build",
  "CARGO_TARGET_DIR=target cargo build --release --manifest-path app/Cargo.toml --bin app",
  "",
  "# Local benchmark tools are not app dependencies:",
  "# npm install --prefix .tmp/lighthouse lighthouse@13.9.1",
  "# brew install oha",
  "node benchmarks/run.mjs --label alpha.5",
  "node benchmarks/compare.mjs benchmarks/results/alpha.2.json benchmarks/results/alpha.5.json",
].join("\n");

export function BenchmarksPage() {
  return (
    <DocPage
      path="/benchmarks"
      title="Benchmarks and method"
      lede="Three local measurements: an equivalent-app SSR smoke test across frameworks, a CPU and peak-RSS probe, and this repository's alpha.2 → alpha.5 history. They answer different questions and should not be mixed."
      summary={
        <ul>
          <li>The 2026-12-28 equivalent-app test: r4 at 41,617 req/s with 10 V8 workers (25,928 with one), on the same RealWorld /cart page with no cache.</li>
          <li>The follow-up cost probe: r4 at 35,611 req/s used 0.135 ms CPU per request and 136.8 MiB peak RSS. The Node targets peaked at 274–291 MiB.</li>
          <li>This repo's alpha.5 run: 13,419.2 req/s uncached SSR and 37,917.3 cached SSR. Stream throughput is still below alpha.2.</li>
          <li>Single-host snapshots with three trials. Read the method and caveats before quoting a number.</li>
        </ul>
      }
      toc={BENCHMARK_TOC}
    >
      <Callout kind="warn" title="Read the fine print first">
        Local, single-host snapshots, not a controlled framework verdict. HTML envelopes, hydration
        behaviour, runtime models and engineering tradeoffs sit outside a server-response benchmark.
        Quote them with the hardware, workload, date and method attached.
      </Callout>

      <h2 id="equivalent-app">Equivalent-app SSR smoke test</h2>
      <p>
        Measured 2026-12-28 in Asia/Singapore. r4, Remix 3, React Router 8 and Astro each server-render
        the same RealWorld <code>/cart</code> page on one host with no page cache.
      </p>

      <h3>Workload and parity</h3>
      <ul>
        <li>Every request renders the full page server-side; nothing is cached in front.</li>
        <li>The pages share 203 characters of visible text, 18 class names and the same stylesheet.</li>
        <li>The React ports share the cart component and browser script; Remix 3 uses a client-entry port of the same behaviour.</li>
        <li>Each response includes its framework envelope, so HTML bytes differ; r4's 6,587 bytes include a 4,632-byte inline import map.</li>
      </ul>

      <h3>Setup</h3>
      <ul>
        <li><strong>Host:</strong> Apple M1 Max, 10 cores, 64 GB, arm64, macOS 27.3.1.</li>
        <li><strong>Load:</strong> oha 1.17.0, 10 s, 32 connections, two worker threads, no compression, <code>Accept: text/html</code>, <code>GET /cart</code>.</li>
        <li><strong>Trials:</strong> three measured runs per target after a 3 s warm-up, 1.5 s gaps, rotated order. Medians shown; every trial reported success rate 1.0.</li>
        <li><strong>Builds:</strong> r4 release binary <code>9331e465</code> (0.0.1-alpha.5); Astro with <code>@astrojs/node</code> 11.2.2; React Router with Vite 8.4.6.</li>
      </ul>

      <h3>Results</h3>
      <div className="table-wrap" role="region" aria-label="Equivalent-app SSR benchmark results" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Framework</th>
              <th scope="col">Build</th>
              <th scope="col">Median req/s</th>
              <th scope="col">Trial req/s</th>
              <th scope="col">Median p50</th>
              <th scope="col">Median p99</th>
              <th scope="col">HTML bytes</th>
            </tr>
          </thead>
          <tbody>
            {EQUIVALENT_RESULTS.map(row => (
              <tr key={row.name + row.detail}>
                <td>{row.name}</td>
                <td>{row.detail}</td>
                <td><strong>{row.rps}</strong></td>
                <td>{row.trials}</td>
                <td>{row.p50}</td>
                <td>{row.p99}</td>
                <td>{row.bytes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        r4 runs one worker per available core. The one-worker row is a budget reference, not a
        recommendation. The{" "}
        <a
          href="https://github.com/r4pidjs/r4/blob/main/docs/promotion/appendix.md#equivalent-app-ssr-benchmark"
          rel="noreferrer"
          target="_blank"
        >
          upstream appendix
        </a>{" "}
        has full tables and sources.
      </p>

      <h2 id="cpu-memory">CPU and peak RSS, not only req/s</h2>
      <p>
        Throughput is only half the story. A follow-up probe measured server CPU per request and
        peak RSS for the same five equivalent-app targets, then checked the alpha.5 scenarios.
      </p>

      <h3>Equivalent app: CPU and peak RSS</h3>
      <p>
        Same host, apps, oha arguments and rotated order as the throughput run above; all five
        servers remained up. One 3 s warm-up per target, then three 10 s load rounds. CPU is
        server-process user + system time from <code>ps -o time=</code> before and after each round,
        divided by that round's requests. Peak RSS is the maximum of <code>ps -o rss=</code>
        samples taken every 50 ms. Values are medians of three rounds.
      </p>
      <div className="table-wrap" role="region" aria-label="Equivalent-app CPU and peak RSS probe" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Framework</th>
              <th scope="col">Build</th>
              <th scope="col">Median req/s</th>
              <th scope="col">CPU ms/request</th>
              <th scope="col">Peak RSS (MiB)</th>
            </tr>
          </thead>
          <tbody>
            {EQUIVALENT_CPU_MEMORY.map(row => (
              <tr key={row.name + row.detail}>
                <td>{row.name}</td>
                <td>{row.detail}</td>
                <td><strong>{row.rps}</strong></td>
                <td>{row.cpu}</td>
                <td>{row.rss}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Ten-lane r4 peaked at 136.8 MiB — about half the 274–291 MiB of the three Node servers — and
        used 0.135 ms of CPU per request. That CPU cost was below Astro (0.225) and React Router
        (0.326), above Remix 3 (0.080); r4 served about three times Remix's requests. The one-lane
        row used 0.074 ms and 47.9 MiB at 25,313 req/s. This probe's req/s is lower than the table
        above (35,611 vs 41,617 for r4); local runs vary, so keep each table's numbers together.
      </p>

      <h3>This app: alpha.5 CPU and peak RSS</h3>
      <p>
        CPU is from the paired alpha.4 → alpha.5 probe (3 × 4 s, 16 connections); peak RSS and
        req/s are from the main alpha.5 run (3 × 10 s, 16 connections) on the same M1 Max. The
        columns pair two same-version runs, not one sample.
      </p>
      <div className="table-wrap" role="region" aria-label="This app's alpha 5 CPU and peak RSS" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Scenario</th>
              <th scope="col">Median req/s</th>
              <th scope="col">CPU ms/request</th>
              <th scope="col">Peak RSS (MiB)</th>
            </tr>
          </thead>
          <tbody>
            {ALPHA5_CPU_MEMORY.map(row => (
              <tr key={row.scenario}>
                <td><code>{row.scenario}</code></td>
                <td>{row.rps}</td>
                <td>{row.cpu}</td>
                <td>{row.rss}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Cached SSR used 0.145 ms of CPU and 121 MiB peak RSS at 37,917 req/s. Uncached React SSR
        used 0.498 ms and 287 MiB at 13,419 req/s. Native health and static CSS stayed at
        0.03–0.05 ms and 114–118 MiB. These are this app's costs, not a cross-framework ranking.
      </p>

      <h2 id="app-history">This app: alpha.2 → alpha.5</h2>
      <p>
        The upgrade record uses <code>benchmarks/run.mjs</code> (oha, 16 connections, 3 × 10 s runs
        after a 2 s warm-up) on the same Apple M1 Max, measured 2026-12-27/28. It tracks runtime and
        app changes, not other frameworks.
      </p>
      <div className="table-wrap" role="region" aria-label="This app's alpha 2 to alpha 5 load benchmark" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Scenario</th>
              <th scope="col">alpha.2</th>
              <th scope="col">alpha.3</th>
              <th scope="col">alpha.4</th>
              <th scope="col">alpha.5</th>
              <th scope="col">alpha.5 vs alpha.2</th>
            </tr>
          </thead>
          <tbody>
            {HISTORY_RESULTS.map(row => (
              <tr key={row.scenario}>
                <td><code>{row.scenario}</code></td>
                <td>{row.a2}</td>
                <td>{row.a3}</td>
                <td>{row.a4}</td>
                <td><strong>{row.a5}</strong></td>
                <td>{row.delta}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Values are median req/s. alpha.5 is +577.6% uncached SSR and +1,679.2% cached SSR versus
        alpha.2. The full-run stream number is down 20.0%, but a stream-only recheck on alpha.5
        returned 14,284 / 15,256 / 14,809 req/s (median 14,809), in the alpha.2 range; a paired
        alpha.4 → alpha.5 probe found about −3% stream throughput and +2.6% CPU per request.
        Lighthouse on the pre-redesign pages: 100 Performance, Accessibility, Best Practices; SEO 91
        (90 for <code>/stream</code>).
      </p>

      <h3>What the upgrade record taught us</h3>
      <ol>
        <li>
          <strong>alpha.3: stylesheet discovery.</strong> Uncached SSR fell from 1,980.4 to 282.0
          req/s because stylesheet discovery opened candidate files per request. Caching the resolved
          list restored 5,873.5 req/s; a same-cache control was still 14–15% slower than alpha.2.
          Asset-server CSS fell 95% from per-request path validation. A green Lighthouse score can
          hide a numeric regression.
        </li>
        <li>
          <strong>alpha.4: islands_url on every request.</strong> Asset validation caching restored
          CSS to 76,351.4 req/s, but a per-request <code>islands_url</code> call compiled the registry
          and opened the file twice. Cached SSR fell from 7,035.3 to 4,144.0 req/s; a paired A/B
          probe confirmed it.
        </li>
        <li>
          <strong>alpha.5: compile-path fix and shared asset caches.</strong>{" "}
          <code>validated_file()</code> returns the opened handle, so a cache miss reads the
          descriptor once; validated and compiled caches are shared across{" "}
          <code>AssetServer</code> instances for the same root. Cached SSR reached 37,917.3 req/s.
          Remaining deltas (peak RSS on one scenario +4.9%, release binary +19,600 B, desktop LCP
          +1.2%) were quality-gate flags accepted separately.
        </li>
      </ol>

      <h2 id="limits">Limits and method</h2>
      <ul>
        <li>The equivalent-app run shares one desktop between servers and load generator; no CPU pinning, container limit or thermal control.</li>
        <li>It measures server responses only: no browser startup, hydration timing, TLS, CDN, cold start or p99.9 latency.</li>
        <li>Three measured trials is a smoke test, not a statistically strong ranking. Local variation and background load matter.</li>
        <li>HTML bytes are not like-for-like: framework envelopes, import maps and hydration markers differ.</li>
        <li>Do not compare with separate r4 internal microbenchmarks that use different URLs, concurrency or builds.</li>
        <li>The upgrade history predates this redesign; its Lighthouse figures describe the earlier app pages, not the current site.</li>
      </ul>

      <h2 id="reproduce">Reproduce it</h2>
      <p>
        The upgrade harness needs Node 26, pnpm, Cargo and a release build; Lighthouse and oha are
        gitignored local tools, not app dependencies. See <code>benchmarks/README.md</code> for
        options, scenarios and warning checks.
      </p>
      <CodeBlock code={REPRODUCE_CODE} lang="bash" title="Reproduce the upgrade benchmark" />
      <p>
        For the equivalent-app SSR test, start from the upstream snapshots and use the exact oha
        arguments above. Its appendix has the three-trial data and caveats; do not publish a subset
        as a universal ranking.
      </p>

      <p>
        <ArrowLink href="/compare">Compare r4 with other frameworks</ArrowLink>
      </p>
    </DocPage>
  );
}
