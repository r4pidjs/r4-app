import type { ReactNode } from "react";

import { AgentPrompt, guidePrompt } from "../components/agent-prompt.js";
import { DocPage, type TocItem } from "../components/doc-page.js";
import { A, Callout, CheckList, CodeBlock } from "../components/ui.js";

function Table({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="table-wrap" role="region" aria-label={label} tabIndex={0}>
      <table>{children}</table>
    </div>
  );
}

const HUB_TOC: TocItem[] = [
  { id: "choose-guide", label: "Choose a guide" },
  { id: "what-changes", label: "What changes everywhere" },
  { id: "stop-conditions", label: "Stop conditions" },
];

export function MigrateHub() {
  return (
    <DocPage
      path="/migrate"
      title="Migrating a React app to r4"
      lede="r4 0.0.1-alpha.5 is not a drop-in replacement for any React framework. Pick the guide closest to your server model and check its gap before you move."
      summary={
        <ul>
          <li>Every guide rebuilds the server around React; views, components and CSS can carry over.</li>
          <li>Next.js is the longest move. A Vite + React SPA is the smallest conceptual one.</li>
          <li>If your framework already fits the product, stay on it.</li>
        </ul>
      }
      toc={HUB_TOC}
    >
      <h2 id="choose-guide">Choose a guide</h2>
      <p>Pick the guide whose largest gap you can live with.</p>
      <Table label="Migration guides by starting point">
        <thead>
          <tr>
            <th scope="col">Starting point</th>
            <th scope="col">Guide</th>
            <th scope="col">Largest gap</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Next.js 16.5 App Router</td>
            <td><A href="/migrate/nextjs">From Next.js</A></td>
            <td>No RSC, PPR, Flight, Server Actions or Cache Components</td>
          </tr>
          <tr>
            <td>React Router 8, framework mode</td>
            <td><A href="/migrate/react-router">From React Router 8</A></td>
            <td>No loader/action data APIs, pending UI or automatic revalidation</td>
          </tr>
          <tr>
            <td>TanStack Start 1.170</td>
            <td><A href="/migrate/tanstack-start">From TanStack Start</A></td>
            <td>No typed client params/search, router SWR cache or selective SSR</td>
          </tr>
          <tr>
            <td>Vite + React SPA</td>
            <td><A href="/migrate/vite-react">From Vite + React</A></td>
            <td>No SPA mode, client data cache or HMR; navigation swaps HTML</td>
          </tr>
        </tbody>
      </Table>
      <p>
        If two rows look plausible, weigh how much the app depends on client-side data. If you
        have not run r4, start with <A href="/docs/getting-started">Get started</A>.
      </p>

      <h2 id="what-changes">What changes everywhere</h2>
      <p>
        r4 gives routing, data, headers and caching to Axum. React renders HTML in a V8 lane, and
        only marked islands hydrate. A loader becomes a Rust handler and props; a Client
        Component becomes an island; a Server Action becomes a form POST or typed RPC. React
        knowledge carries over; the server model does not.
      </p>
      <Callout kind="warn" title="No compatibility layer">
        <p>
          There is no config shim, loader polyfill or codemod. Plan route-by-route work, and
          consider running the old and new app side by side.
        </p>
      </Callout>

      <h2 id="stop-conditions">Stop conditions</h2>
      <p>Stay on your current framework if the product depends on any of these:</p>
      <CheckList
        tone="cross"
        items={[
          "RSC, PPR, Flight, Server Actions or Cache Components",
          "React Router's loader/action model, nested routes, pending UI or automatic revalidation",
          "TanStack Start's typed route tree, stable server functions or router SWR cache",
          "HMR, SPA mode or a static prerender step",
          "A stable 1.x API, bundled auth or a large ecosystem",
        ]}
      />
      <p>
        These are real gaps. The guides assume you can pin to an alpha and expect APIs to move.
        Read <A href="/compare">Compare capabilities</A> for the wider picture; otherwise, open
        the guide for your framework.
      </p>
    </DocPage>
  );
}

const NEXT_TOC: TocItem[] = [
  { id: "who-this-is-for", label: "Who this is for" },
  { id: "concept-map", label: "Concept map" },
  { id: "sequence", label: "Shortest sequence" },
  { id: "stop-conditions", label: "Stop conditions" },
  { id: "ai-prompt", label: "AI prompt" },
];

const NEXT_HANDLER = `let Some(product) = db::product(&slug).await else {
  return not_found(&state, &uri).await;
};

Page::new(
  ProductProps { name: product.name, id: product.id },
  layout_props(&state, "Product"),
)
.send(&state, &uri)
.await`;

export function MigrateNext() {
  return (
    <DocPage
      path="/migrate/nextjs"
      title="From the Next.js App Router to r4"
      lede="Next.js 16.5 builds on Server Components, Client Components and Server Actions. r4 moves routing, data and caching to Rust handlers and hydrates only islands."
      summary={
        <ul>
          <li>Applies to Next.js 16.5 App Router apps built on Server Components and Server Actions.</li>
          <li>Handlers replace Server Components; islands replace Client Components; POST or RPC replaces Server Actions.</li>
          <li>r4 has no RSC, PPR, Flight, Server Actions or Cache Components.</li>
        </ul>
      }
      toc={NEXT_TOC}
    >
      <h2 id="who-this-is-for">Who this is for</h2>
      <p>
        This guide is for a Next.js 16.5 App Router app whose pages fetch in Server Components,
        interact through Client Components and mutate through Server Actions. Next.js caches
        inside the React tree. r4 gives routing, data and caching to Axum: Server Components
        become handler-fed pages, Client Components become islands in <code>web/islands/</code>,
        and Server Actions become form POSTs or <code>#[rpc]</code> calls. There is no RSC
        payload.
      </p>

      <h2 id="concept-map">Concept map</h2>
      <Table label="Next.js App Router concepts mapped to r4">
        <thead>
          <tr>
            <th scope="col">Next.js 16.5</th>
            <th scope="col">r4</th>
            <th scope="col">Gap</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>page</code>, <code>layout</code>, <code>loading</code>, <code>error</code>{" "}
              files
            </td>
            <td>
              <code>routes!</code> entry and <code>Page::new(props, layout_props)</code>; one
              layout per page
            </td>
            <td>No route groups, parallel or intercepting routes.</td>
          </tr>
          <tr>
            <td>Server Component</td>
            <td>Query in the handler; pass props to a server-rendered page</td>
            <td>No RSC payload or async component fetching.</td>
          </tr>
          <tr>
            <td>Client Component</td>
            <td>
              Default-exported module in <code>web/islands/</code>, mounted with an island marker
            </td>
            <td>Only islands hydrate; props must be JSON-serializable.</td>
          </tr>
          <tr>
            <td>Server Action</td>
            <td>
              Form POST to an Axum handler and 303 <code>Redirect</code>, or <code>#[rpc]</code>{" "}
              from an island
            </td>
            <td>No automatic invalidation, action state, optimistic updates or form status hooks.</td>
          </tr>
          <tr>
            <td>
              <code>use cache</code>, <code>cacheLife</code>, <code>cacheTag</code>
            </td>
            <td>
              <code>Cache-Control</code> on a buffered page response
            </td>
            <td>Whole pages only; no component cache. Streams bypass it.</td>
          </tr>
          <tr>
            <td>
              <code>revalidateTag</code>, <code>revalidatePath</code>, ISR
            </td>
            <td>
              <code>max-age</code>, <code>stale-while-revalidate</code>, <code>Cache.tag</code>{" "}
              and <code>purge_tag</code>
            </td>
            <td>No path invalidation API; an L1 purge misses other instances.</td>
          </tr>
          <tr>
            <td>
              <code>metadata</code>, <code>next/image</code>, <code>next/font</code>
            </td>
            <td>
              Title and meta tags from layout props; plain <code>img</code> and{" "}
              <code>@font-face</code>
            </td>
            <td>No Metadata API or image/font optimizers.</td>
          </tr>
          <tr>
            <td>Suspense streaming</td>
            <td>
              <code>state.stream_page(&amp;uri)</code>
            </td>
            <td>Opt-in; bypasses the cache.</td>
          </tr>
          <tr>
            <td>
              <code>proxy.ts</code> middleware, Auth.js or NextAuth
            </td>
            <td>
              Tower layer; r4 sessions, CSRF, scopes and default-authenticated RPC
            </td>
            <td>No matcher config, provider bundle or login UI; identity stays app work.</td>
          </tr>
        </tbody>
      </Table>

      <h2 id="sequence">Shortest sequence</h2>
      <ol>
        <li>
          List each route's path, params, query, data, mutations and acceptable staleness. Mark
          each Server Component that awaits and each Client Component.
        </li>
        <li>
          Move the await into an Axum handler. Build a <code>Serialize</code> props struct and
          call{" "}
          <code>Page::new(props, layout_props(...)).send(&amp;state, &amp;uri).await</code>.
          Register the URL in <code>routes!</code>. A missing record returns a 404 page with{" "}
          <code>no-store</code>; the page becomes a plain component that reads props.
          <CodeBlock lang="rust" title="r4 — the body of a product handler" code={NEXT_HANDLER} />
        </li>
        <li>
          Turn each Server Action into a form POST to an Axum handler that returns a 303{" "}
          <code>Redirect</code>. The handler owns invalidation: call{" "}
          <code>state.cache().purge_tag("products").await</code> when it writes. Use{" "}
          <code>#[rpc]</code> from an island when the interaction cannot reload the page; pending
          and optimistic UI move into island state. In alpha.5 the generated client returns{" "}
          <code>{"{ ok: true, data } | { ok: false, error }"}</code>.
        </li>
        <li>
          Move each Client Component to a default-exported <code>web/islands/</code> module with
          JSON props. Everything else stays server-rendered; props cannot carry functions, class
          instances or React nodes.
        </li>
        <li>
          Cache only responses safe to share for that path and query. <code>Cache-Control</code>{" "}
          provides <code>max-age</code> and <code>stale-while-revalidate</code>;{" "}
          <code>Cache.tag</code> adds <code>Cache-Tag</code>, and <code>purge_tag</code> clears
          both tiers. Pages default to <code>no-store</code>; <code>private</code>,{" "}
          <code>no-cache</code> and custom response headers bypass it. The key is path plus raw
          query, not cookies. Streams bypass the cache, records over 1 MiB are not stored, and
          L1 is per process.
        </li>
        <li>
          Replace the rest: one layout per page with title and meta tags from layout props, plain{" "}
          <code>img</code> and self-hosted fonts, a Tower layer instead of <code>proxy.ts</code>,
          and your own login on r4 sessions, CSRF and access levels. API routes are plain Axum
          routes in the same process.
        </li>
      </ol>

      <h2 id="stop-conditions">Stop conditions</h2>
      <CheckList
        tone="cross"
        items={[
          "RSC, PPR, Flight, Server Actions or Cache Components shape the app.",
          "Nested layouts, colocated loading and error files, the Metadata API, or image and font optimization are required.",
          "You depend on Next.js adapters, its Node ecosystem or a stable API now.",
        ]}
      />
      <p>
        If these describe an edge feature, a route-by-route move can still work. If RSC shapes the
        app, stay on Next.js. For the handler contract, read{" "}
        <A href="/docs/routing">Routing and pages</A>.
      </p>
      <h2 id="ai-prompt">Prompt for your coding agent</h2>
      <p>Copy this prompt into a coding agent with web and repo access.</p>
      <AgentPrompt
        prompt={guidePrompt(
          "/migrate/nextjs",
          "Inspect this Next.js 16.5 App Router app. Move one route at a time: Server Components become Axum handlers and page props, Client Components become islands, and Server Actions become form POST handlers or #[rpc]. Keep the existing app working. Do not emulate RSC, PPR, Flight, Server Actions or Cache Components.",
        )}
      />
    </DocPage>
  );
}

const RR_TOC: TocItem[] = [
  { id: "who-this-is-for", label: "Who this is for" },
  { id: "concept-map", label: "Concept map" },
  { id: "sequence", label: "Shortest sequence" },
  { id: "stop-conditions", label: "Stop conditions" },
  { id: "ai-prompt", label: "AI prompt" },
];

const RR_FORM_HANDLER = `#[derive(Deserialize)]
struct LikeForm {
  intent: Option<String>,
}

async fn product_like(
  State(state): State<AppState>,
  Path(slug): Path<String>,
  Form(form): Form<LikeForm>,
) -> Response {
  if form.intent.as_deref() == Some("like") {
    db::likes::add(&slug).await;
  }
  state.cache().purge_tag("products").await;
  Redirect::to(&format!("/products/{slug}")).into_response()
}`;

export function MigrateReactRouter() {
  return (
    <DocPage
      path="/migrate/react-router"
      title="From React Router 8 to r4"
      lede="React Router 8 wraps each URL in a route module with a loader and an action. r4 gives the URL to an Axum handler and passes serializable props to a server-rendered page; interactive children become islands."
      summary={
        <ul>
          <li>Applies to React Router 8.5.5 framework-mode apps; URL shapes can stay.</li>
          <li>Loaders become Rust handlers with page props; actions become form POSTs.</li>
          <li>No client data router, automatic revalidation, pending UI, Vite HMR or route-level error boundaries.</li>
        </ul>
      }
      toc={RR_TOC}
    >
      <h2 id="who-this-is-for">Who this is for</h2>
      <p>
        This guide is for a React Router 8.5.5 app in framework mode: route modules, file or config
        routes and the Vite plugin. SSR, SPA and prerender modes count, as does its stable
        middleware. React Router runs a route module around each URL with loaders and actions in
        its data router. r4 replaces the module with a Rust handler and page props, the action
        with a form POST, and Vite with its own build.
      </p>

      <h2 id="concept-map">Concept map</h2>
      <Table label="React Router 8 route module concepts mapped to r4">
        <thead>
          <tr>
            <th scope="col">React Router 8</th>
            <th scope="col">r4</th>
            <th scope="col">Gap</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>loader</code>, <code>clientLoader</code>
            </td>
            <td>
              Axum handler loads the data, builds <code>Serialize</code> props and calls{" "}
              <code>Page::new</code>
            </td>
            <td>Runs per render unless cached; no client loader pass.</td>
          </tr>
          <tr>
            <td>
              <code>action</code>, automatic revalidation
            </td>
            <td>
              <code>{'<form method="post">'}</code> to an Axum <code>post(...)</code> handler,
              then <code>Redirect</code>
            </td>
            <td>
              No active-loader revalidation, <code>useFetcher</code>, pending or optimistic UI.
            </td>
          </tr>
          <tr>
            <td>
              default <code>Component</code>, <code>HydrateFallback</code>
            </td>
            <td>Server-rendered page component receives props</td>
            <td>Server-rendered only; interactive children are islands.</td>
          </tr>
          <tr>
            <td>
              <code>ErrorBoundary</code>
            </td>
            <td>
              Handler picks the status and error page; <code>.fallback(not_found)</code> for
              unknown paths
            </td>
            <td>No per-route boundary; a render error is a 500.</td>
          </tr>
          <tr>
            <td>
              <code>headers</code>, <code>shouldRevalidate</code>
            </td>
            <td>
              <code>Page::cache</code> for Cache-Control and Cache-Tag;{" "}
              <code>.header(name, value)</code> otherwise
            </td>
            <td>No route-level exports; the handler runs on every uncached request.</td>
          </tr>
          <tr>
            <td>File routes, nested layouts</td>
            <td>
              <code>routes!</code> or a plain Axum route table; one layout per page
            </td>
            <td>Rust path strings; no nested layout tree or route types.</td>
          </tr>
          <tr>
            <td>
              <code>Route.LoaderArgs</code>, <code>Route.ComponentProps</code>, typed hrefs
            </td>
            <td>
              <code>r4 views</code> for page handles, <code>r4 typegen</code> for RPC types
            </td>
            <td>No generated types per route module.</td>
          </tr>
          <tr>
            <td>Vite plugin and HMR; SSR, SPA, prerender</td>
            <td>
              Rolldown, Oxc, Lightning CSS; rebuild plus full reload; SSR with optional streaming
              and ISR
            </td>
            <td>No HMR, plugin ecosystem, SPA mode or prerender step.</td>
          </tr>
          <tr>
            <td>
              <code>middleware</code> with loader <code>context</code>
            </td>
            <td>Axum middleware or a Tower layer</td>
            <td>Request extensions replace loader context.</td>
          </tr>
        </tbody>
      </Table>

      <h2 id="sequence">Shortest sequence</h2>
      <ol>
        <li>
          List each route: URL shape, params, query, loader data, action mutations and
          cacheability. Mark every component that needs state or events.
        </li>
        <li>
          Move the loader into an Axum handler: load the data, build a <code>Serialize</code>{" "}
          props struct and call{" "}
          <code>Page::new(props, layout_props(...)).send(&amp;state, &amp;uri).await</code>.
          Register the URL in <code>routes!</code> or a plain Axum route. A missing record returns
          a 404 page with <code>no-store</code>; the page reads props.
        </li>
        <li>
          Replace the action with a normal form POST: the handler reads <code>Form&lt;T&gt;</code>,
          writes, then returns <code>Redirect::to(...).into_response()</code>. It works without
          JavaScript. If the target is cached, purge its tag with{" "}
          <code>state.cache().purge_tag("products").await</code> before redirecting, or the
          browser can land on stale HTML.
          <CodeBlock lang="rust" title="r4 — the action as a POST handler" code={RR_FORM_HANDLER} />
        </li>
        <li>
          Use an island calling <code>#[rpc]</code> when the interaction cannot reload the page;
          pending and optimistic UI live in island state. <code>clientLoader</code> and{" "}
          <code>HydrateFallback</code> have no equivalent: load in the handler or fetch after
          hydration from an island.
        </li>
        <li>
          Set errors and headers in the handler: status and error page, <code>Page::cache</code>{" "}
          for Cache-Control and Cache-Tag, <code>.header(name, value)</code> for others. Unknown
          URLs reach <code>.fallback(not_found)</code>. Middleware becomes an Axum or Tower layer.
        </li>
        <li>
          One layout per page; Rolldown, Oxc and Lightning CSS with rebuild plus full reload; no
          HMR, SPA mode, prerender or unstable RSC Framework Mode. Streaming exists as{" "}
          <code>state.stream_page(&amp;uri)</code> under Suspense, bypasses the cache and streams
          no loader JSON. Move one route tree at a time.
        </li>
      </ol>

      <h2 id="stop-conditions">Stop conditions</h2>
      <CheckList
        tone="cross"
        items={[
          "You depend on loaders, actions, fetchers and automatic revalidation; rebuilding that is real work.",
          "You need nested routes, per-route error boundaries, pending UI or route-module typegen.",
          "You need Vite HMR, SPA mode or static prerender today.",
          "You need React Router's adapter ecosystem or a stable 1.x API; r4 is 0.0.1-alpha.5.",
        ]}
      />
      <p>
        An app that is mostly pages, HTML forms and a few islands maps cleanly. For the r4 handler
        and layout contract, read <A href="/docs/routing">Routing and pages</A>.
      </p>
      <h2 id="ai-prompt">Prompt for your coding agent</h2>
      <p>Copy this prompt into a coding agent with web and repo access.</p>
      <AgentPrompt
        prompt={guidePrompt(
          "/migrate/react-router",
          "Inspect this React Router 8.5.5 framework-mode app. Move one route at a time: loaders become Axum handlers and page props, actions become form POSTs, and stateful components become islands. URL shapes can stay. Do not add a client data router, automatic revalidation, pending UI or Vite HMR.",
        )}
      />
    </DocPage>
  );
}

const TAN_TOC: TocItem[] = [
  { id: "who-this-is-for", label: "Who this is for" },
  { id: "concept-map", label: "Concept map" },
  { id: "sequence", label: "Shortest sequence" },
  { id: "stop-conditions", label: "Stop conditions" },
  { id: "ai-prompt", label: "AI prompt" },
];

const TAN_RPC = `#[derive(Deserialize, Serialize, TS)]
#[serde(deny_unknown_fields)]
pub struct LikeInput {
  pub product_id: String,
}

#[derive(Serialize, TS)]
pub struct LikeOutput {
  pub likes: u64,
}

#[rpc("shop.like")]
pub async fn like(input: LikeInput) -> Result<LikeOutput, RpcError> {
  if input.product_id.trim().is_empty() {
    return Err(RpcError::bad_request("product_id is required"));
  }
  Ok(LikeOutput { likes: db::likes::add(&input.product_id).await })
}`;

export function MigrateTanStack() {
  return (
    <DocPage
      path="/migrate/tanstack-start"
      title="From TanStack Start to r4"
      lede="TanStack Start 1.170 and r4 both type the server boundary. Start does it in TypeScript with TanStack Router; r4 does it in Rust with Axum handlers and #[rpc]."
      summary={
        <ul>
          <li>Applies to TanStack Start 1.170 apps built on TanStack Router.</li>
          <li>File routes become routes!; server functions become #[rpc]; loaders become Axum handlers.</li>
          <li>No typed client params, search or links, router SWR cache or selective SSR.</li>
        </ul>
      }
      toc={TAN_TOC}
    >
      <h2 id="who-this-is-for">Who this is for</h2>
      <p>
        This guide is for a TanStack Start 1.170.3 app built on TanStack Router, with its loaders,{" "}
        <code>createServerFn</code> functions, selective SSR and Vite or Rsbuild setup. Start keeps
        routes, loaders, server functions and validation in TypeScript on both sides. r4 moves
        route data and access checks into Axum handlers and types the boundary with Rust{" "}
        <code>#[rpc]</code> and generated TypeScript. The route tree, client data router and server
        function layer do not survive.
      </p>

      <h2 id="concept-map">Concept map</h2>
      <Table label="TanStack Start concepts mapped to r4">
        <thead>
          <tr>
            <th scope="col">TanStack Start 1.170</th>
            <th scope="col">r4</th>
            <th scope="col">Gap</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>createFileRoute</code> file routes
            </td>
            <td>
              <code>routes!</code> entry in <code>app.rs</code>, with paths like{" "}
              <code>/products/{"{"}slug{"}"}</code>
            </td>
            <td>Explicit Rust routes; no generated client route tree.</td>
          </tr>
          <tr>
            <td>
              Typed params and <code>validateSearch</code>
            </td>
            <td>
              <code>Path&lt;String&gt;</code> and <code>Query&lt;Search&gt;</code> with Serde
            </td>
            <td>
              Typed in handler and props; no typed <code>Link search</code>.
            </td>
          </tr>
          <tr>
            <td>
              <code>loader</code>, <code>beforeLoad</code>
            </td>
            <td>
              Load and authorize in the Axum handler before <code>Page::new</code>
            </td>
            <td>No route context or client loader pass.</td>
          </tr>
          <tr>
            <td>
              <code>createServerFn</code> with validators
            </td>
            <td>
              <code>#[rpc]</code> with Serde types, ts-rs and <code>r4 typegen</code>
            </td>
            <td>
              One input and <code>Result&lt;Output, RpcError&gt;</code>; checks you write. No
              streaming server function.
            </td>
          </tr>
          <tr>
            <td>Router SWR cache and preloading</td>
            <td>
              Server ISR via <code>Cache-Control</code>; opt-in preload fetches the page
            </td>
            <td>No client data cache; preload fetches HTML, not loader data.</td>
          </tr>
          <tr>
            <td>Selective SSR, SPA mode, prerender</td>
            <td>
              Every page is server HTML; islands for interaction; ISR via <code>Cache-Control</code>
            </td>
            <td>No per-route CSR, data-only SSR, SPA mode or app SSG pipeline.</td>
          </tr>
          <tr>
            <td>Deferred data and streaming</td>
            <td>
              <code>state.stream_page(&amp;uri)</code> with Suspense
            </td>
            <td>Streams bypass the page cache; no deferred loader JSON.</td>
          </tr>
          <tr>
            <td>Vite 8 or Rsbuild 2, HMR</td>
            <td>Rolldown, Oxc and Lightning CSS; rebuild plus full reload</td>
            <td>No HMR or Vite/Rsbuild plugin surface.</td>
          </tr>
          <tr>
            <td>Experimental RSC, deferred hydration</td>
            <td>Islands are the only hydration boundary</td>
            <td>Neither exists.</td>
          </tr>
          <tr>
            <td>Auth middleware, server function CSRF</td>
            <td>Sessions, CSRF, scopes, default-authenticated RPC</td>
            <td>No auth middleware bundle; identity stays app work.</td>
          </tr>
        </tbody>
      </Table>

      <h2 id="sequence">Shortest sequence</h2>
      <ol>
        <li>
          List every route's path, params, search fields, loader data, access checks and
          mutations. Serde rejects an invalid query; the handler enforces allowed values such as{" "}
          <code>tab</code>.
        </li>
        <li>
          Add a <code>routes!</code> entry and Axum handler per route. Load and authorize in the
          handler, then pass serializable props through{" "}
          <code>Page::new(...).send(&amp;state, &amp;uri).await</code>. There is no route context,{" "}
          <code>useLoaderData</code> or client loader pass.
        </li>
        <li>
          Replace <code>createServerFn</code> with <code>#[rpc]</code>: derive{" "}
          <code>Deserialize</code>, <code>Serialize</code> and ts-rs <code>TS</code>, run{" "}
          <code>r4 typegen</code> for <code>.r4/rpc.ts</code>, and call the generated client from
          an island. RPC defaults to <code>Authenticated</code>; <code>.session()</code> requires
          a signed-in session and its CSRF token; <code>.anonymous()</code> is the opt-in for safe
          reads. Serde checks shape only: add <code>#[serde(deny_unknown_fields)]</code> and your own
          length, range and business checks. In alpha.5 the client returns{" "}
          <code>{"{ ok: true, data } | { ok: false, error }"}</code>.
          <CodeBlock lang="rust" title="r4 — a validated typed RPC handler" code={TAN_RPC} />
        </li>
        <li>
          Accept the rendering model above: no selective SSR, SPA mode, prerender, deferred
          hydration or router-level SWR cache.
        </li>
        <li>
          Rolldown, Oxc and Lightning CSS with rebuild plus full reload replace Vite or Rsbuild
          and HMR. Sessions, CSRF, scopes and RPC access levels replace Start's auth middleware;
          identity and ownership checks remain app code.
        </li>
      </ol>

      <h2 id="stop-conditions">Stop conditions</h2>
      <CheckList
        tone="cross"
        items={[
          "End-to-end typed params, search and links are essential.",
          "You rely on stable createServerFn, validators or streaming server function responses.",
          "You use selective SSR, SPA mode, prerender or deferred hydration.",
          "You need a stable v1, a broad ecosystem, or server logic in TypeScript.",
        ]}
      />
      <p>
        Start has the more mature server function and router data model. r4
        brings Rust-owned HTTP and V8 SSR, ISR with L1, optional Redis L2, tags, Early Hints and
        fail-closed typed RPC. If your team knows Rust and typing stops at handler inputs, r4 is a
        workable trade. For the generated client, see the{" "}
        <A href="/docs/api/rpc">RPC reference</A>.
      </p>
      <h2 id="ai-prompt">Prompt for your coding agent</h2>
      <p>Copy this prompt into a coding agent with web and repo access.</p>
      <AgentPrompt
        prompt={guidePrompt(
          "/migrate/tanstack-start",
          "Inspect this TanStack Start 1.170 app. Move file routes to routes!, loaders to Axum handlers, createServerFn calls to #[rpc], and stateful components to islands. Remove the TanStack Router client data layer. Do not emulate selective SSR, deferred hydration or the router SWR cache.",
        )}
      />
    </DocPage>
  );
}

const VITE_TOC: TocItem[] = [
  { id: "who-this-is-for", label: "Who this is for" },
  { id: "concept-map", label: "Concept map" },
  { id: "sequence", label: "Shortest sequence" },
  { id: "stop-conditions", label: "Stop conditions" },
  { id: "ai-prompt", label: "AI prompt" },
];

const VITE_ISLAND = `// web/islands/like-button.tsx
import { useState } from "react";
import { rpc } from "../rpc.js";

export default function LikeButton({ productId }: { productId: string }) {
  const [likes, setLikes] = useState<number | null>(null);
  async function like() {
    const result = await rpc.shop.like({ product_id: productId });
    if (result.ok) setLikes(result.data.likes);
  }
  return <button type="button" onClick={like}>{likes ?? "Like"}</button>;
}`;

export function MigrateVite() {
  return (
    <DocPage
      path="/migrate/vite-react"
      title="From a Vite + React SPA to r4"
      lede="A Vite + React SPA is the smallest conceptual migration to r4 and the largest change in navigation. Components survive; routing and rendering move to the server, and only islands hydrate."
      summary={
        <ul>
          <li>Applies to Vite + React apps that render and route in the browser.</li>
          <li>Initial fetches move to Axum handlers; routing uses real anchors; only islands hydrate.</li>
          <li>No HMR, SPA fallback or client state across routes.</li>
        </ul>
      }
      toc={VITE_TOC}
    >
      <h2 id="who-this-is-for">Who this is for</h2>
      <p>
        This guide is for a Vite + React SPA that renders and routes in the browser. There is no
        framework data API to unlearn, but the client shell does not survive. r4 is an MPA: Axum
        routes and handlers produce the data, V8 renders React to HTML per request, and only
        modules in <code>web/islands/</code> hydrate. Navigation swaps HTML through a client
        router; params and query come from Axum extractors.
      </p>

      <h2 id="concept-map">Concept map</h2>
      <Table label="Vite and React concepts mapped to r4">
        <thead>
          <tr>
            <th scope="col">Vite + React</th>
            <th scope="col">r4</th>
            <th scope="col">Gap</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Client route table</td>
            <td>
              <code>routes!</code> entry, Axum handler and <code>Page::new</code>
            </td>
            <td>URLs exist only if declared; unknown paths hit the Axum fallback.</td>
          </tr>
          <tr>
            <td>
              <code>useEffect</code> plus fetch for first paint
            </td>
            <td>Handler query, then serializable page props</td>
            <td>No initial loading state; the page arrives as HTML.</td>
          </tr>
          <tr>
            <td>Global store, root Context</td>
            <td>Props, URL, storage or session</td>
            <td>State is page-scoped; navigation swaps HTML.</td>
          </tr>
          <tr>
            <td>
              <code>import.meta.env</code>
            </td>
            <td>
              <code>std::env::var</code> in Rust, passed as props
            </td>
            <td>No client env shim; props are public.</td>
          </tr>
          <tr>
            <td>CSS imports, CSS Modules</td>
            <td>Oxc and Lightning CSS</td>
            <td>No Sass, Less, Vanilla Extract, Tailwind or PostCSS plugins.</td>
          </tr>
          <tr>
            <td>
              <code>vite.config.*</code> plugins
            </td>
            <td>Rolldown, Oxc and Lightning CSS</td>
            <td>No plugin surface; rewrite what they did or drop them.</td>
          </tr>
          <tr>
            <td>Static image and file imports</td>
            <td>
              <code>AssetServer::from_public_paths</code>, <code>/__assets</code>, import maps
            </td>
            <td>No image optimizer; files must be public or embedded.</td>
          </tr>
          <tr>
            <td>HMR, Fast Refresh</td>
            <td>
              <code>r4 dev</code>: rebuild plus full reload
            </td>
            <td>No HMR; component state resets on reload.</td>
          </tr>
          <tr>
            <td>
              <code>index.html</code> and SPA fallback
            </td>
            <td>One layout per page, declared routes, Axum fallback</td>
            <td>No catch-all rewrite; the page shell is a React layout.</td>
          </tr>
        </tbody>
      </Table>

      <h2 id="sequence">Shortest sequence</h2>
      <ol>
        <li>
          Delete the SPA fallback and the <code>index.html</code> shell. Declare each URL in{" "}
          <code>routes!</code> or a plain Axum route table with a handler and a page; unknown
          paths reach the Axum fallback. Replace client router routes with real anchors. Manifest
          links can set <code>data-r4-link</code> (the site's <code>A</code> component does); the
          router fetches the next document, swaps the page root over the History API and
          hydrates its islands.
        </li>
        <li>
          Move each page's initial fetch into its handler and pass serializable props through{" "}
          <code>Page::new(...).send(&amp;state, &amp;uri).await</code>. The page reads props, not
          loading state; <code>useEffect</code> still works inside islands.
        </li>
        <li>
          Move stateful components to default-exported <code>web/islands/</code> modules mounted
          with a JSON-props island marker. Only <code>web/islands</code> modules enter the
          registry; a page with no island marker downloads no React. Islands are separate React
          roots: pass shared data as props or use a browser module both import. Values that must
          survive navigation go in the URL, cookie, session or <code>localStorage</code>.
          <CodeBlock lang="tsx" title="web/islands/like-button.tsx" code={VITE_ISLAND} />
          <p>
            Mount it with{" "}
            <code>{'<Island name="like-button" props={{ productId: id }} />'}</code>.
          </p>
        </li>
        <li>
          Replace post-interaction fetches with typed <code>#[rpc]</code> calls from islands, or
          native Axum endpoints for other callers.
        </li>
        <li>
          Read env with <code>std::env::var</code> in Rust; use plain CSS or CSS Modules through
          Lightning CSS; expose browser files via <code>AssetServer::from_public_paths</code> (
          <code>PUBLIC_ASSETS</code> here) and fingerprints under <code>/__assets</code>; keep
          images public or embedded. <code>r4 dev</code> rebuilds views, typegen, island
          registry, bundle and binary. A failed build keeps the last good server up. It is
          rebuild plus full reload, so state resets.
        </li>
      </ol>

      <h2 id="stop-conditions">Stop conditions</h2>
      <CheckList
        tone="cross"
        items={[
          "Nearly every component is live state; islands would cover most of the page.",
          "You need HMR, a broad Vite plugin ecosystem, or Sass, Less or Vanilla Extract.",
          "You need SPA transitions that keep client state across routes.",
          "You ship a static site or desktop app; Vite and a static host are simpler.",
          "You need a stable API now.",
        ]}
      />
      <p>
        A content site, catalog or dashboard with a few live widgets maps cleanly. For the client
        boundary, read <A href="/features/islands">Islands and HTML navigation</A>.
      </p>
      <h2 id="ai-prompt">Prompt for your coding agent</h2>
      <p>Copy this prompt into a coding agent with web and repo access.</p>
      <AgentPrompt
        prompt={guidePrompt(
          "/migrate/vite-react",
          "Inspect this Vite + React SPA. Move initial fetches to Axum handlers, routes to real anchors, stateful components to web/islands modules, and post-interaction fetches to #[rpc] or Axum endpoints. Remove the SPA fallback and index.html shell. Remember r4 dev is rebuild plus reload, not HMR.",
        )}
      />
    </DocPage>
  );
}