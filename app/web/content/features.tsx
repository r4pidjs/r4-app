import type { ReactNode } from "react";

import { DocPage, type TocItem } from "../components/doc-page.js";
import {
  AssetPipelineDiagram,
  CacheLifecycleDiagram,
  IslandBoundaryDiagram,
  RenderLanesDiagram,
  ResponseAnatomyDiagram,
  RpcPipelineDiagram,
} from "../components/diagrams.js";
import { A, ArrowLink, Callout, CodeBlock } from "../components/ui.js";

function Table({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="table-wrap" role="region" aria-label={label} tabIndex={0}>
      <table>{children}</table>
    </div>
  );
}

const HUB_TOC: TocItem[] = [
  { id: "request-path", label: "One request, three planes" },
  { id: "feature-index", label: "Feature index" },
  { id: "alpha-scope", label: "Alpha scope" },
];

export function FeaturesHub() {
  return (
    <DocPage
      path="/features"
      title="Features in r4 0.0.1-alpha.5"
      lede="r4 is a Rust web runtime with React 19 server rendering. Six pages cover what version 0.0.1-alpha.5 ships and where each feature stops."
      summary={
        <ul>
          <li>Axum owns HTTP and React 19 renders pages in an in-process pool of V8 isolate lanes.</li>
          <li>Complete HTML is the default; only marked islands download React and hydrate.</li>
          <li>Opt-in ISR, typed RPC, an in-process asset pipeline and HTTP delivery helpers surround the renderer.</li>
          <li>0.0.1-alpha.5 is an alpha: APIs can move, and RSC, HMR and an SSG pipeline are not included.</li>
        </ul>
      }
      toc={HUB_TOC}
    >
      <h2 id="request-path">One request, three planes</h2>
      <p>
        A page request is handled by <strong>Axum and Tokio</strong>. Routing, body limits, cache
        policy, RPC access checks and security headers stay in Rust. Only a route that needs HTML
        enters a <strong>V8 isolate lane</strong>, where React 19 renders the page. The browser then
        receives complete HTML: a small router swaps page roots and only marked islands hydrate.
      </p>
      <p>
        Native Axum handlers and <code>#[rpc]</code> calls answer JSON without entering V8. Node 26
        runs the CLI, typegen and the web build, but it is not part of the request path.
      </p>

      <h2 id="feature-index">Feature index</h2>
      <p>Each page describes one mechanism, its API and its limits.</p>
      <ul>
        <li>
          <A href="/features/ssr">React SSR in Rust</A>: V8 isolate lanes, bounded queues, deadlines,
          buffered and streamed HTML.
        </li>
        <li>
          <A href="/features/islands">Islands and HTML navigation</A>: lazy per-island hydration, one
          shared React vendor and the HTML client router.
        </li>
        <li>
          <A href="/features/caching">ISR with Cache-Control</A>: fresh, stale and miss states, L1 and
          Redis L2, tags and ETags.
        </li>
        <li>
          <A href="/features/rpc">Typed RPC and sessions</A>: <code>#[rpc]</code>, ts-rs typegen, a
          generated TypeScript client, access levels, sessions and CSRF.
        </li>
        <li>
          <A href="/features/assets">Assets and the in-process build</A>: Oxc, Lightning CSS,
          Rolldown, import maps and the public-file allowlist.
        </li>
        <li>
          <A href="/features/delivery">HTTP delivery and operations</A>: 103 Early Hints, Link
          headers, ETags, CSP hashes, limits, <code>/healthz</code> and <code>/metrics</code>.
        </li>
      </ul>

      <h2 id="alpha-scope">Alpha scope</h2>
      <p>
        0.0.1-alpha.5 includes buffered and streamed React 19 SSR, lazy per-island hydration, the HTML
        router, opt-in ISR, typed RPC with sessions and CSRF, the Oxc and Lightning CSS asset pipeline,
        Early Hints, security headers and request limits.
      </p>
      <p>
        It does not include React Server Components or Partial Prerendering, HMR, an app SSG pipeline,
        nested layouts, a client data router, a database layer, a login UI or a stability promise.
      </p>
      <Callout kind="warn" title="Alpha means the APIs can still move">
        <p>
          These pages describe 0.0.1-alpha.5. For the status and the limits behind it, read the{" "}
          <A href="/faq">FAQ and limits</A> and the <A href="/roadmap">status page</A>.
        </p>
      </Callout>
      <p>
        <ArrowLink href="/docs/getting-started">Build a first page, island, RPC and cache policy</ArrowLink>
      </p>
    </DocPage>
  );
}

const SSR_TOC: TocItem[] = [
  { id: "where-react-runs", label: "Where React runs" },
  { id: "queues-and-deadlines", label: "Queues and deadlines" },
  { id: "streaming", label: "Streaming and native routes" },
  { id: "limits", label: "Alpha limits" },
];

export function FeatureSsr() {
  return (
    <DocPage
      path="/features/ssr"
      title="React 19 server rendering in Rust"
      lede="An Axum handler that needs HTML hands the page to a V8 isolate lane in the same process. Rust keeps the route, cache, status and headers; React 19 renders the markup."
      summary={
        <ul>
          <li><code>Page::send</code> gives a render job to <code>V8Renderer</code>, a pool of V8 isolate lanes inside the Axum process.</li>
          <li>A lane is one OS thread with one V8 isolate. Each render has a 30-second deadline and the queue is bounded.</li>
          <li><code>renderToString</code> returns buffered HTML. <code>renderToReadableStream</code> streams chunks with per-request backpressure.</li>
          <li>Plain Axum handlers and <code>#[rpc]</code> calls answer JSON without entering V8.</li>
        </ul>
      }
      toc={SSR_TOC}
    >
      <RenderLanesDiagram />
      <h2 id="where-react-runs">Where React runs</h2>
      <p>
        On a cache miss or a bypass, <code>Page::send</code> hands the render to{" "}
        <code>V8Renderer</code>, which picks the least-loaded lane with capacity. The lane’s
        JavaScript bundle runs React 19: <code>renderToString</code> for a buffered response or{" "}
        <code>renderToReadableStream</code> for a stream. Rust keeps the route, the cache entry, the
        status and the headers around the result.
      </p>
      <p>
        A lane is one OS thread holding one V8 isolate, an event loop, a request hub and a watchdog
        thread. Lanes share the Tokio runtime, the cache, metrics, the V8 platform and the bundle’s
        code pages. <code>R4_RENDER_WORKERS</code> sets the lane count; the example binaries default
        to a CPU-aware count and the library to 1–4 lanes. This repo sets a queue of 64 and recycles
        an isolate after 1,000 renders.
      </p>

      <h2 id="queues-and-deadlines">Queues and deadlines</h2>
      <p>The renderer enforces admission: per-lane capacity is the configured queue capacity plus one.</p>
      <Table label="Renderer queue, deadline and recovery behaviour">
        <thead>
          <tr>
            <th scope="col">Condition</th>
            <th scope="col">What happens</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Every lane is full</td>
            <td><code>RenderError::QueueFull</code>; a page request returns 503.</td>
          </tr>
          <tr>
            <td>The 30-second deadline passes</td>
            <td>504; an internal renderer error is 500. The clock starts before dispatch, so queue wait counts.</td>
          </tr>
          <tr>
            <td>A synchronous render blocks past its deadline</td>
            <td>The lane calls <code>terminate_execution</code>. Work in flight on that lane fails and the isolate is replaced.</td>
          </tr>
          <tr>
            <td>An async request expires</td>
            <td>Removed from the hub; returns <code>TimedOut</code> without failing siblings.</td>
          </tr>
        </tbody>
      </Table>
      <p>
        <code>renderToString</code> does not yield, so a synchronous render owns its lane until it
        returns. The watchdog is recovery, not preemption: it fails every request in flight on that
        lane. An isolate is recycled after its render budget; a reload drains active work before
        swapping the bundle, and a failed reload restores the previous bundle. A disconnected lane
        is respawned.
      </p>
      <p>
        Set the deadline with <code>V8Renderer::with_render_timeout</code>; the packaged{" "}
        <code>Server</code> reads <code>RENDER_TIMEOUT_MS</code>.
      </p>

      <h2 id="streaming">Streaming and native routes</h2>
      <p>
        Streaming uses the same lanes through <code>renderToReadableStream</code>. Each stream gets a
        per-request bounded channel of 16 chunks. When it is full, emitting yields instead of
        blocking the isolate, so a slow client applies backpressure only to its own stream. Chunks
        are keyed by request ID; cancellation releases the slot.
      </p>
      <p>
        Axum sends the status and content type when the render is admitted, then forwards chunks
        until completion, error or deadline. Streams bypass the page cache. The handler is short:
      </p>
      <CodeBlock
        lang="rust"
        title="app/src/app.rs (excerpt)"
        code={`async fn stream(State(state): State<AppState>, uri: Uri) -> Response {
  state.stream_page(&uri).await
}`}
        caption="The /stream route in this site calls the renderer directly."
      />
      <p>
        Plain Axum handlers share <code>AppState</code> and return JSON or text without calling the
        renderer; this site’s <code>/api/health</code> and <code>#[rpc]</code> handlers are examples.
        Static assets, health checks and cached pages never enter V8.
      </p>

      <h2 id="limits">Alpha limits</h2>
      <Callout kind="warn" title="Alpha limits of the renderer">
        <ul>
          <li>No React Server Components or Partial Prerendering; pages are server-rendered markup plus islands.</li>
          <li>The lane is not Node: the bundle uses React’s browser server build, and Node built-ins are not a compatibility layer.</li>
          <li>A synchronous render blocks its lane. The watchdog is recovery, not preemption, and <code>R4_RENDER_WORKERS=1</code> serializes renders.</li>
          <li>A full pool returns 503, and streams bypass the page cache. Node 26 still runs the CLI, typegen and build.</li>
        </ul>
      </Callout>
      <p>
        <ArrowLink href="/features/islands">Next: islands and HTML navigation</ArrowLink>
      </p>
    </DocPage>
  );
}

const ISLANDS_TOC: TocItem[] = [
  { id: "html-first", label: "HTML is the page" },
  { id: "islands", label: "Islands hydrate on demand" },
  { id: "navigation", label: "The HTML router" },
  { id: "limits", label: "Alpha limits" },
];

export function FeatureIslands() {
  return (
    <DocPage
      path="/features/islands"
      title="Islands and HTML navigation"
      lede="An r4 page is complete HTML. Marked islands load and hydrate their own modules, and a small client router swaps page roots. A page without island markers never downloads React."
      summary={
        <ul>
          <li>A <code>[data-island]</code> marker is the boundary. No marker means no React download.</li>
          <li>The generated registry lazy-loads only the islands present; one shared React vendor serves them all.</li>
          <li>The client router swaps the <code>[data-r4-root]</code> element over the History API and hydrates the new islands.</li>
          <li>React state does not survive a page navigation. There is no loader payload or route-level pending UI.</li>
        </ul>
      }
      toc={ISLANDS_TOC}
    >
      <IslandBoundaryDiagram />
      <h2 id="html-first">HTML is the page</h2>
      <p>
        Server-rendered markup is the document; there is no empty root waiting for a client bundle. A
        component opts into interactivity with the <code>Island</code> helper:
      </p>
      <CodeBlock
        lang="tsx"
        title="An island boundary"
        code={`import { Island } from "../island.jsx";

export function CounterPanel() {
  return (
    <section>
      <h2>Counter</h2>
      <Island name="counter" props={{ start: 0 }} />
    </section>
  );
}`}
        caption="The wrapper server-renders the island and writes the marker. The name must exist in the generated registry, and props must be JSON-serializable."
      />
      <p>
        The output is a <code>div[data-island]</code> with a name and a JSON <code>data-props</code>{" "}
        attribute. That is the whole contract. The server runs the component once to produce HTML;
        the browser finds the marker and hydrates it with the same props. A document with no markers
        skips the island registry and React entirely; it still loads the HTML, CSS and the core
        router.
      </p>

      <h2 id="islands">Islands hydrate on demand</h2>
      <p>
        Hydration is per island. The generated registry maps island names to dynamic import loaders.{" "}
        <code>hydrateIslands</code> reads the names present in the DOM, imports only those modules
        and calls <code>hydrateRoot</code> on each marker with its parsed props. The same step runs
        after every client-side page swap.
      </p>
      <p>
        React is shared through the import map: <code>react</code>, <code>react-dom/client</code> and{" "}
        <code>react/jsx-runtime</code> resolve to thin wrappers around one <code>vendor.js</code>{" "}
        module, built once by Rolldown. Hooks therefore see one React instance across island
        modules. The registry URL arrives in <code>data-islands</code> on the router script, and
        island modules may be TSX because the asset server transforms them on demand.
      </p>

      <h2 id="navigation">The HTML router</h2>
      <p>
        A small core client router ships with the page. It reads the GET routes from the manifest in{" "}
        <code>data-routes</code> (falling back to <code>/routes.json</code>) and sets{" "}
        <code>html[data-r4-ready]</code> after that fetch. It is an enhancement: without it, anchors
        still navigate and forms still submit.
      </p>
      <ul>
        <li>
          It intercepts unmodified primary clicks on <code>a[data-r4-link]</code> when the URL
          matches a routable GET page. The shared <code>A</code> component sets that attribute.
          Modifier clicks, downloads, non-self targets and hash links go to the browser.
        </li>
        <li>
          Same-origin GET forms marked <code>data-r4-form</code> are serialized into the query string
          when their action is routable. Other forms submit normally.
        </li>
        <li>
          A navigation sends <code>Accept: text/html</code>, rejects non-OK, redirected or non-HTML
          responses, then replaces only the <code>[data-r4-root]</code> element. It updates{" "}
          <code>document.title</code>, dispatches <code>r4:page</code>, pushes or replaces history
          state, scrolls to the top and hydrates the new islands. A newer navigation cancels an older
          response.
        </li>
        <li>
          If <code>document.startViewTransition</code> exists and the layout has not set{" "}
          <code>data-view-transition="off"</code>, the swap runs in a view transition.
        </li>
        <li>
          Preloading is opt-in: <code>data-preload</code> is <code>hover</code> or <code>all</code>,
          and the default is <code>none</code>. This site keeps <code>none</code>; prefetched HTML is
          held in memory by path.
        </li>
      </ul>
      <CodeBlock
        lang="html"
        title="Router script attributes"
        code={`<script
  type="module"
  src="/__r4/router.js"
  data-r4-router
  data-routes="/routes.json"
  data-islands="/__assets/islands.js"
  data-preload="none"
></script>`}
        caption="Production points the router, route manifest and island registry at content-versioned URLs."
      />

      <h2 id="limits">Alpha limits</h2>
      <Callout kind="warn" title="Alpha limits of the HTML model">
        <ul>
          <li>There is no client data router: no loader payloads, route-level pending UI, route-data cache or React tree reconciliation across pages.</li>
          <li>A navigation replaces the old root and its React roots. A counter returns at its server-rendered value; keep durable client state in storage or on the server.</li>
          <li>Scroll restoration is always to the top, and focus is not restored. There is no HMR; the dev loop reloads the page.</li>
          <li>This site is an example: only <code>/demo</code> has markers (<code>counter</code>, <code>greet</code>, <code>bff</code>). Every other page loads no React.</li>
        </ul>
      </Callout>
      <p>
        <ArrowLink href="/demo">Open the live island demo</ArrowLink>
      </p>
    </DocPage>
  );
}

const CACHING_TOC: TocItem[] = [
  { id: "opt-in", label: "Opt in with Cache-Control" },
  { id: "states", label: "Fresh, stale and miss" },
  { id: "tiers", label: "L1, L2, tags and ETags" },
  { id: "limits", label: "Alpha limits" },
];

export function FeatureCaching() {
  return (
    <DocPage
      path="/features/caching"
      title="ISR with Cache-Control"
      lede="Page caching is opt-in. A public Cache-Control header lets r4 store buffered HTML in a process L1 and optional Redis L2, serve stale while one refresh runs, and revalidate with an ETag over the encoded bytes."
      summary={
        <ul>
          <li>A <code>Page</code> defaults to <code>no-store</code>. Opt in with <code>Page::cache</code> or a <code>public</code> <code>Cache-Control</code> header.</li>
          <li>Fresh hits come from storage; stale hits answer immediately and refresh once per key; a miss renders React and stores the result.</li>
          <li>L1 is process memory; Redis is an optional L2. Defaults: 10,000 entries, 64 MiB per tier, 1 MiB per record.</li>
          <li>Streams, private or no-store responses, and requests with cookies or authorization bypass the cache.</li>
        </ul>
      }
      toc={CACHING_TOC}
    >
      <CacheLifecycleDiagram />
      <h2 id="opt-in">Opt in with Cache-Control</h2>
      <p>
        There is no route config or revalidate field: the cache parses the response’s{" "}
        <code>Cache-Control</code> after the handler returns. A page defaults to <code>no-store</code>;
        opt in with the <code>Cache</code> block or a plain Axum header.
      </p>
      <CodeBlock
        lang="rust"
        title="A public page cache policy"
        code={`Page::new(HomeProps { count: 3 }, layout_props(&state, "Home"))
  .cache(Cache {
    control: Some("public, max-age=120, stale-while-revalidate=300".to_owned()),
    tag: Some("home".to_owned()),
  })
  .send(&state, &uri)
  .await`}
        caption="The Cache block sets the header and an optional tag; the same value works on a plain Axum response."
      />
      <p>
        The parser reads <code>public</code>, <code>max-age</code>, <code>s-maxage</code>,{" "}
        <code>stale-while-revalidate</code>, <code>no-store</code>, <code>private</code> and{" "}
        <code>no-cache</code>; other directives are ignored. <code>s-maxage</code> wins over{" "}
        <code>max-age</code>; a bare <code>public</code> means 60 seconds revalidation and 300
        seconds stale. The last three bypass, and <code>Cache::no_store()</code> is the explicit
        opt-out.
      </p>

      <h2 id="states">Fresh, stale and miss</h2>
      <Table label="ISR response states and their x-cache values">
        <thead>
          <tr>
            <th scope="col"><code>x-cache</code></th>
            <th scope="col">The caller receives</th>
            <th scope="col">What r4 does</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>fresh</code></td>
            <td>Stored HTML and its <code>Link</code> header.</td>
            <td>Answers immediately; the renderer is not called.</td>
          </tr>
          <tr>
            <td><code>stale</code></td>
            <td>Stale stored HTML immediately.</td>
            <td>One background refresh per key behind a shared guard; a failure keeps the old record until it expires.</td>
          </tr>
          <tr>
            <td><code>miss</code></td>
            <td>HTML rendered by a V8 lane.</td>
            <td>Stores only a 200 public response without <code>Set-Cookie</code>, <code>Vary</code> or representation headers, with standard cache headers, at most 1 MiB.</td>
          </tr>
          <tr>
            <td><code>bypass</code></td>
            <td>A normal response that was not stored.</td>
            <td><code>no-store</code>, <code>private</code>, <code>no-cache</code>, requests with cookies, authorization, a body or cache-control instructions, or per-request response headers. Streams bypass.</td>
          </tr>
        </tbody>
      </Table>
      <p>
        Single-flight is per cache instance, not across processes.
      </p>

      <h2 id="tiers">L1, L2, tags and ETags</h2>
      <p>
        <code>IsrCache</code> keeps a memory L1 and calls a pluggable L2 <code>CacheStore</code>. The
        packaged <code>Server</code> uses Redis when <code>REDIS_URL</code> is set, otherwise memory.
        Defaults are 10,000 entries and 64 MiB per tier; a record is at most 1 MiB including key, HTML
        and metadata. The key is the path plus the raw query string. Redis adds an L2, not coherence:
        there is no cross-cell invalidation or broadcast, and deployments sharing a Redis instance
        should use separate databases.
      </p>
      <p>
        A <code>Cache-Tag</code> response header, or the <code>tag</code> field on <code>Cache</code>,
        stores a tag. Rust code can clear matching entries from the cache it owns:
      </p>
      <CodeBlock
        lang="rust"
        title="Tag purge is an API call"
        code={`state.cache().purge_tag("home").await;`}
        caption="purge_tag clears matching entries from L1 and the configured L2. It is an API call, not an HTTP endpoint, and not a broadcast."
      />
      <p>
        Buffered HTML can carry a strong ETag when the response is a 200, not <code>no-store</code>,
        has no ETag and is at most 1 MiB. After HTML compression, r4 hashes the exact encoded bytes with
        SHA-256, adds the quoted tag and sets <code>Content-Length</code>. Each content coding gets its
        own ETag; HTML also gets <code>Cache-Control: no-transform</code>.
      </p>

      <h2 id="limits">Alpha limits</h2>
      <Callout kind="warn" title="Alpha limits of the cache">
        <ul>
          <li>L1 is per process: no cross-cell invalidation or purge broadcast. <code>purge_tag</code> clears only its own cache.</li>
          <li>A record is limited to 1 MiB including metadata; strong ETags cover buffered HTML only, and streams bypass the cache.</li>
          <li>No route-pattern policy, tag-purge endpoint or CDN coordination. Caching is off in development; a public policy promises the same HTML and headers to every caller.</li>
        </ul>
      </Callout>
      <p>
        <ArrowLink href="/features/rpc">Next: typed RPC and sessions</ArrowLink>
      </p>
    </DocPage>
  );
}
const RPC_TOC: TocItem[] = [
  { id: "handler", label: "One handler, one contract" },
  { id: "typegen", label: "Typegen and the client" },
  { id: "access", label: "Access, sessions and CSRF" },
  { id: "limits", label: "Alpha limits" },
];

export function FeatureRpc() {
  return (
    <DocPage
      path="/features/rpc"
      title="Typed RPC and sessions"
      lede="The Rust handler is the source of truth. ts-rs emits TypeScript, a generated client calls it, and access is closed by default; sessions and CSRF are built in."
      summary={
        <ul>
          <li><code>#[rpc("name")]</code> marks an async function with one serializable input and a <code>Result&lt;Output, RpcError&gt;</code>.</li>
          <li>JSON <code>POST /_rpc/name</code> returns an <code>ok</code> envelope with data, or an error envelope with code and message.</li>
          <li><code>r4 typegen</code> writes TypeScript types and a client with ts-rs; plain <code>fetch</code> still works.</li>
          <li>Access defaults to <code>Authenticated</code>; new routers start with <code>DenyAll</code>.</li>
        </ul>
      }
      toc={RPC_TOC}
    >
      <RpcPipelineDiagram />
      <h2 id="handler">One handler, one contract</h2>
      <p>
        Mark an async function with <code>#[rpc("name")]</code>. It takes one serializable input and
        returns <code>Result&lt;Output, RpcError&gt;</code>. The dotted name is the path:{" "}
        <code>bff.greet</code> is served at <code>/_rpc/bff.greet</code>.
      </p>
      <CodeBlock
        lang="rust"
        title="A typed RPC handler"
        code={`#[derive(Deserialize, Serialize, TS)]
pub struct GreetInput { pub name: String }

#[derive(Deserialize, Serialize, TS)]
pub struct GreetOutput { pub message: String }

#[rpc("bff.greet")]
pub async fn greet(input: GreetInput) -> Result<GreetOutput, RpcError> {
  let name = input.name.trim();
  if name.is_empty() {
    return Err(RpcError::bad_request("name must not be empty"));
  }
  Ok(GreetOutput { message: format!("Hello, {name}") })
}`}
        caption="The macro also generates greet_route(). RpcRoute defaults to Authenticated until a route opts out."
      />
      <p>
        Handles go in an <code>RpcRouter</code> via <code>AppState::with_rpc</code>. The wire
        is one JSON <code>POST</code> to <code>/_rpc/&#123;name&#125;</code>. Only{" "}
        <code>application/json</code> is accepted, the body is capped at 64 KiB, and unknown names
        return 404. Every RPC and session response is{" "}
        <code>Cache-Control: no-store</code>.
      </p>
      <p>
        A success body is <code>{'{"ok":true,"data":…}'}</code>; a failure is{" "}
        <code>{'{"ok":false,"error":{"code":"…","message":"…"}}'}</code>. Unknown error codes are
        client errors; <code>internal</code> returns a generic 500 message.
      </p>

      <h2 id="typegen">Typegen and the client</h2>
      <p>
        Typegen is app-linked: it reads the app’s <code>#[rpc]</code> metadata and ts-rs types. It
        writes <code>.r4/rpc.ts</code>,{" "}
        <code>web/bindings/*.ts</code> and a barrel. Run <code>r4 typegen</code>; <code>--check</code> in
        CI fails on drift.
      </p>
      <CodeBlock
        lang="ts"
        title="Calling the generated client"
        code={`import { rpc } from "../rpc.js";

const result = await rpc.bff.greet({ name: "Ada" });`}
        caption="web/rpc.ts re-exports the generated .r4/rpc.ts. The result is a discriminated RpcResult."
      />
      <p>
        A session-mode app bootstraps <code>/__r4/session</code>, sends{" "}
        <code>x-csrf-token</code> and refreshes after a <code>csrf</code> or{" "}
        <code>session_required</code> error.
      </p>

      <h2 id="access">Access, sessions and CSRF</h2>
      <p>
        <code>RpcRoute::new</code> and <code>#[rpc]</code> default to <code>Authenticated</code>; a
        route opts in explicitly.
      </p>
      <Table label="RPC access levels and who can call them">
        <thead>
          <tr>
            <th scope="col">Level</th>
            <th scope="col">Who can call</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>Authenticated</code> (default)</td>
            <td>A subject from the <code>RpcAuthorizer</code>.</td>
          </tr>
          <tr>
            <td><code>Scope("name")</code></td>
            <td>A subject with the named scope.</td>
          </tr>
          <tr>
            <td><code>Session</code></td>
            <td>A signed-in session with a valid CSRF token.</td>
          </tr>
          <tr>
            <td><code>AnonymousWrite</code></td>
            <td>Any session with a valid CSRF token.</td>
          </tr>
          <tr>
            <td><code>Anonymous</code></td>
            <td>Anyone; must be safe without identity.</td>
          </tr>
        </tbody>
      </Table>
      <p>
        New routers start with <code>DenyAll</code>. <code>with_authorizer(...)</code> admits{" "}
        <code>Authenticated</code> or <code>Scope</code> callers; a missing scope gets 403. <code>RpcRouter::dev</code> installs public dev credentials
        and is rejected outside dev mode.
      </p>
      <p>
        Sessions are server-side records. Defaults are authenticated and guest cookies with{" "}
        <code>Secure</code>, <code>HttpOnly</code> and <code>SameSite=Lax</code>, a 30-minute idle TTL
        and a 24-hour absolute TTL. The per-session CSRF token travels in <code>x-csrf-token</code>;{" "}
        <code>POST /__r4/session</code> creates an anonymous session and returns the current token. On
        login the app calls <code>SessionManager::rotate</code> with the subject and scopes; on logout
        it revokes the session and clears the cookie.
      </p>
      <p>
        An app router admits at most 64 concurrent built-in RPC and session requests with a 30-second
        timeout: overflow returns 429 with <code>Retry-After: 1</code>, and a timeout returns 504.
      </p>

      <h2 id="limits">Alpha limits</h2>
      <Callout kind="warn" title="Alpha limits of RPC and sessions">
        <ul>
          <li>No login UI, password hashing, identity provider or account recovery. The app proves identity and calls <code>SessionManager::rotate</code>.</li>
          <li>No object-level authorization, per-client rate limits, per-subject quotas or audit logs. The handler must check ownership or tenant.</li>
          <li>One input and one <code>Result&lt;Output, RpcError&gt;</code> per route. Session scopes are snapshots from the last rotation, and there is no account-wide revocation.</li>
        </ul>
      </Callout>
      <p>
        <ArrowLink href="/features/assets">Next: assets and build</ArrowLink>
      </p>
    </DocPage>
  );
}
const ASSETS_TOC: TocItem[] = [
  { id: "transforms", label: "Transforms in process" },
  { id: "public-files", label: "Public files and fingerprints" },
  { id: "build", label: "What builds what" },
  { id: "limits", label: "Alpha limits" },
];

export function FeatureAssets() {
  return (
    <DocPage
      path="/features/assets"
      title="Assets and the in-process build"
      lede="Oxc transforms TypeScript and TSX, Lightning CSS handles styles, and Rolldown builds the server bundle and shared React vendor. The browser receives standard ES modules, CSS and an import map. Node runs the CLI and build, not the request path."
      summary={
        <ul>
          <li>Oxc and Lightning CSS transform scripts and styles in process; the asset server serves modules individually and caches the result.</li>
          <li><code>AssetServer::from_public_paths</code> is an allowlist. Only declared files and script/CSS directories are published under <code>/__assets</code>.</li>
          <li>Production URLs are content-fingerprinted and immutable. Stable paths remain with <code>no-cache</code> and an ETag.</li>
          <li>Rolldown builds the V8 server bundle, the shared React vendor and the asset manifest. There is no Vite dev server.</li>
        </ul>
      }
      toc={ASSETS_TOC}
    >
      <AssetPipelineDiagram />
      <h2 id="transforms">Transforms in process</h2>
      <p>
        Oxc parses and transforms TypeScript, TSX and JSX into native ES modules. Lightning CSS
        handles plain CSS, nesting, vendor prefixes, minification, source maps and CSS Modules
        scoping. Modules are served individually with relative imports preserved. An
        import map maps TypeScript-friendly specifiers such as <code>../island.jsx</code> to the
        compiled module and React package imports to generated vendor wrappers.
      </p>
      <p>
        The build and the asset server use the same transforms. Requested modules are compiled on
        demand and the result is cached in process. In development an asset URL stays stable, so an
        edit is visible on the next request; production serves fingerprinted files. The transform
        functions are public:
      </p>
      <CodeBlock
        lang="rust"
        title="Transform one script or stylesheet"
        code={`use r4::transform::{transform_script, transform_css, ScriptOptions, CssOptions};

let js = transform_script(source, path, ScriptOptions::default())?;
let css = transform_css(source, path, CssOptions::for_path(path))?;`}
        caption="These are the same Oxc and Lightning CSS paths the asset server and the build use."
      />

      <h2 id="public-files">Public files and fingerprints</h2>
      <p>
        <code>AssetServer::from_public_paths</code> declares the files and directories a server may
        publish under <code>/__assets</code>. Stable URLs, fingerprints, import-map and stylesheet
        discovery use the same list. A directory entry ends in <code>/</code> and
        publishes script and CSS files; JSON and source maps need individual entries.{" "}
        <code>AssetServer::new</code> is only for a directory dedicated to public files.
      </p>
      <p>
        Only code the browser imports is in that graph: islands, bindings, the generated registry, the
        RPC re-export, the React vendor and the stylesheet. Page modules, layouts, components, the
        server bundle and the build script are not in the list and are not reachable under{" "}
        <code>/__assets</code>.
      </p>
      <p>
        Production URLs are content-fingerprinted and immutable, served with{" "}
        <code>Cache-Control: public, max-age=31536000, immutable</code> and ETag revalidation.
        Fingerprinted URLs use the extension of the served content. Stable paths remain available
        with <code>no-cache</code> and an ETag, so a page cached before a deploy resolves the current
        asset. The import map is embedded inline in the layout and hashed for the
        Content-Security-Policy; it must not change without updating that hash.
      </p>
      <p>
        Rolldown also bundles the shared React vendor once and wraps its CommonJS entry points, so{" "}
        <code>react</code>, <code>react-dom/client</code> and <code>react/jsx-runtime</code> share one
        runtime instance in the browser.
      </p>

      <h2 id="build">What builds what</h2>
      <p>
        Rolldown builds the V8 server bundle in <code>bundle.js</code> and the shared React vendor
        under <code>npm/</code>, and writes the asset manifest. The core client router is embedded in
        r4 and served readable in development and minified with a content-versioned URL in
        production. Route manifests and the island registry are generated from the route table and
        the island folder.
      </p>
      <p>
        Node 26 runs the CLI: <code>r4 build</code> runs the app’s web build, <code>r4 start</code>{" "}
        reads the manifest and launches the compiled binary, and <code>r4 dev</code> supervises
        rebuilds and full-page reloads. Cargo builds the app binary. None serves an HTTP request.
      </p>

      <h2 id="limits">Alpha limits</h2>
      <Callout kind="warn" title="Alpha limits of the asset pipeline">
        <ul>
          <li>No Sass, Less, Tailwind or Vanilla Extract pipeline. A preprocessor that outputs CSS can feed Lightning CSS.</li>
          <li>No ECMAScript downleveling or browser-target configuration; TypeScript is transformed to modern ESM.</li>
          <li>The asset server transforms single modules; Rolldown bundles at build time. There is no request-time bundling of a dependency graph, no third-party plugin surface and no HMR.</li>
          <li>There is no app SSG pipeline. Node still runs the CLI, typegen and build; no Node server is in the request path.</li>
        </ul>
      </Callout>
      <p>
        <ArrowLink href="/features/delivery">Next: HTTP delivery and ops</ArrowLink>
      </p>
    </DocPage>
  );
}
const DELIVERY_TOC: TocItem[] = [
  { id: "early-hints", label: "Early Hints and Link headers" },
  { id: "headers", label: "Headers, compression and ETags" },
  { id: "budgets", label: "Limits, ops and runtime" },
  { id: "alpha-limits", label: "Alpha limits" },
];

export function FeatureDelivery() {
  return (
    <DocPage
      path="/features/delivery"
      title="HTTP delivery and operations"
      lede="Around Axum, r4 adds HTTP delivery helpers: an opt-in wrapper for 103 Early Hints, merged Link headers, HTML compression, a strong ETag over encoded bytes, CSP hashes, security headers, limits and ops endpoints."
      summary={
        <ul>
          <li><code>r4::app::serve</code> sends 103 Early Hints for qualifying first HTTP/1.1 document requests; the final response carries a merged <code>Link</code> header.</li>
          <li>The app router adds security headers and CSP, <code>no-transform</code>, HTML compression, then a SHA-256 ETag over the encoded bytes.</li>
          <li>Limits include a 64 KiB body, 64 concurrent RPC and session requests and a 30-second API timeout. <code>/healthz</code> and <code>/metrics</code> report status.</li>
          <li>This site calls <code>axum::serve</code> directly, so it emits no origin 103.</li>
        </ul>
      }
      toc={DELIVERY_TOC}
    >
      <ResponseAnatomyDiagram />
      <h2 id="early-hints">Early Hints and Link headers</h2>
      <p>
        The interim response comes from a connection wrapper, not the handler:{" "}
        <code>r4::app::serve</code> reads the first request head before Axum or Hyper and writes{" "}
        <code>HTTP/1.1 103 Early Hints</code> with <code>Link</code> values for{" "}
        <code>rel=preload</code>.
      </p>
      <p>A request qualifies when:</p>
      <ul>
        <li>First HTTP/1.1 request on the connection; GET or HEAD.</li>
        <li><code>Accept</code> contains <code>text/html</code>; <code>Sec-Fetch-Dest</code> is absent or <code>document</code>.</li>
        <li>Head at most 16 KiB; the configured <code>EarlyHints</code> set has a valid link.</li>
      </ul>
      <CodeBlock
        lang="rust"
        title="Serving with Early Hints"
        code={`let hints = app::early_hints(&state);
r4::app::serve(listener, app::router(state), hints).await?;`}
        caption="EarlyHints::empty() disables the response. EarlyHints::new() preloads the core router; add the app's module and stylesheet URLs."
      />
      <p>
        Without a hint set, or on a plain <code>axum::serve</code> call, there is no origin 103. This
        site uses <code>axum::serve</code> directly, so its pages emit none. URL matching is exact,
        and the app-wide set holds only assets every page needs (not the island registry).
      </p>
      <p>
        Every final HTML response through the wrapper carries a merged <code>Link</code> header:
        stylesheets, scripts, preload and preconnect links, and eager images, deduplicated by URL.
        Icons, manifests, alternates, prefetch and lazy images are left out. An edge may drop the
        origin 103; the final <code>Link</code> header can seed its own hints.
      </p>

      <h2 id="headers">Headers, compression and ETags</h2>
      <p>
        Outgoing responses pass through layers in order: security headers and CSP, HTML no-transform,
        HTML compression, then the strong ETag over the final encoded bytes.
      </p>
      <Table label="Headers and response transforms applied by the r4 app router">
        <thead>
          <tr>
            <th scope="col">Layer</th>
            <th scope="col">What r4 does</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Security headers</td>
            <td><code>X-Content-Type-Options: nosniff</code>, <code>X-Frame-Options: DENY</code>, <code>Referrer-Policy: no-referrer</code>, a restricted <code>Permissions-Policy</code>, and same-origin <code>Cross-Origin-Opener-Policy</code> and <code>Cross-Origin-Resource-Policy</code>.</td>
          </tr>
          <tr>
            <td>Content-Security-Policy</td>
            <td>Built from the app’s <code>CspPolicy</code>. Inline scripts are admitted by SHA-256 hash; there is no <code>unsafe-inline</code>.</td>
          </tr>
          <tr>
            <td>No-transform</td>
            <td>HTML responses get <code>Cache-Control: no-transform</code>.</td>
          </tr>
          <tr>
            <td>Compression</td>
            <td>zstd, Brotli, gzip and deflate; HTML responses only.</td>
          </tr>
          <tr>
            <td>Strong ETag</td>
            <td>Buffered HTML that is a 200, not <code>no-store</code>, has no existing ETag and is at most 1 MiB is hashed after compression: SHA-256 over the exact encoded bytes, returned as a quoted tag, with <code>Content-Length</code> set. Each content coding gets its own ETag.</td>
          </tr>
        </tbody>
      </Table>

      <h2 id="budgets">Limits, ops and runtime</h2>
      <Table label="Request and API limits in the r4 app router">
        <thead>
          <tr>
            <th scope="col">Limit</th>
            <th scope="col">Default</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>App router request body</td>
            <td>64 KiB via <code>DefaultBodyLimit</code>; RPC repeats the check before JSON decoding.</td>
          </tr>
          <tr>
            <td>Built-in RPC and session concurrency</td>
            <td>64 per app router; overflow returns 429 with <code>Retry-After: 1</code>.</td>
          </tr>
          <tr>
            <td>API timeout</td>
            <td>30 seconds; a timeout returns 504.</td>
          </tr>
          <tr>
            <td>RPC and new-session rate</td>
            <td>256 RPC calls per second; 64 new sessions per second.</td>
          </tr>
        </tbody>
      </Table>
      <p>
        <code>GET /healthz</code> reports readiness; <code>GET /metrics</code> is Prometheus text
        (restrict it at the proxy). <code>/__r4/</code> dev endpoints exist only in development;
        production returns 404. <code>r4 dev</code> reloads the page; there is no HMR.
      </p>
      <p>
        At runtime one Rust binary process runs Axum and Tokio, the V8 lanes and the in-process asset
        server. Node 26 runs the CLI and tools: <code>r4 build</code>, <code>start</code>,{" "}
        <code>dev</code>, <code>typegen</code> and <code>views</code>. No Node is in the request path.
      </p>

      <h2 id="alpha-limits">Alpha limits</h2>
      <Callout kind="warn" title="Alpha limits of delivery">
        <ul>
          <li>The origin 103 is HTTP/1.1, first-request-only and for qualifying document requests; the final <code>Link</code> header is the fallback.</li>
          <li>The interim hint set is app-wide and written before the handler runs, so a 404 can receive hints too.</li>
          <li>Compression is HTML-only; strong ETags cover buffered HTML up to 1 MiB, not streams. There is no HMR.</li>
        </ul>
      </Callout>
      <p>
        <ArrowLink href="/architecture">See how one request crosses the whole stack</ArrowLink>
      </p>
    </DocPage>
  );
}
