import type { ReactNode } from "react";

import { DocPage, type TocItem } from "../components/doc-page.js";
import { A, Callout, CheckList, CodeBlock } from "../components/ui.js";

function Table({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="table-wrap" role="region" aria-label={label} tabIndex={0}>
      <table>{children}</table>
    </div>
  );
}

const API_HUB_TOC: TocItem[] = [
  { id: "scope", label: "Scope" },
  { id: "references", label: "Reference pages" },
  { id: "reading", label: "Reading the signatures" },
  { id: "stability", label: "Alpha stability" },
];

export function ApiHub() {
  return (
    <DocPage
      path="/docs/api"
      title="r4 API reference"
      lede="The r4 0.0.1-alpha.5 API this site uses, grouped by boundary."
      summary={
        <ul>
          <li>Four reference pages cover the app and cache, RPC and sessions, the renderer and HTTP delivery, and assets and transforms.</li>
          <li>Signatures were checked against the pinned 0.0.1-alpha.5 source in <code>packages/core</code>.</li>
        </ul>
      }
      toc={API_HUB_TOC}
    >
      <h2 id="scope">Scope</h2>
      <p>
        The reference covers the r4 surface this website uses: the app, page and cache
        API; typed RPC and sessions; the V8 renderer and HTTP delivery helpers; and the
        asset server and transforms. Internal helpers, the packaged <code>Server</code> and{" "}
        <code>CellState</code>, cache internals and the <code>ssg</code> module are out
        of scope. Read the source for the full public surface.
      </p>

      <h2 id="references">Reference pages</h2>
      <Table label="r4 API reference pages">
        <thead>
          <tr>
            <th scope="col">Page</th>
            <th scope="col">Covers</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><A href="/docs/api/app">App, pages and cache</A></td>
            <td><code>routes!</code>, <code>RouteManifest</code>, <code>Page</code>, <code>Cache</code>, <code>AppState</code>, <code>app_with_state_and</code> and the URL helpers.</td>
          </tr>
          <tr>
            <td><A href="/docs/api/rpc">Typed RPC, access and sessions</A></td>
            <td><code>#[rpc]</code>, <code>RpcRouter</code>, access levels, <code>RpcAuth</code>, <code>RpcError</code>, sessions, CSRF and typegen.</td>
          </tr>
          <tr>
            <td><A href="/docs/api/renderer">Renderer and HTTP delivery</A></td>
            <td><code>Renderer</code>, <code>V8RendererOptions</code>, bundle contracts, <code>EarlyHints</code>, <code>CspPolicy</code> and the app router's HTTP rules.</td>
          </tr>
          <tr>
            <td><A href="/docs/api/assets">Assets, transforms and the build</A></td>
            <td><code>AssetServer</code>, fingerprints, import maps, <code>transform_script</code>, <code>transform_css</code>, islands and generated files.</td>
          </tr>
        </tbody>
      </Table>

      <h2 id="reading">Reading the signatures</h2>
      <p>
        Signatures are Rust unless marked TypeScript. Unrelated imports, explicit lifetimes
        and <code>?</code> handling are omitted. <code>Uri</code>, <code>StatusCode</code>,
        <code>HeaderName</code>, <code>HeaderValue</code>, <code>HeaderMap</code> and{" "}
        <code>Response</code> are Axum and <code>http</code> types;
        <code>Arc&lt;dyn Renderer&gt;</code> is <code>std::sync::Arc</code>. Methods shown as{" "}
        <code>async fn</code> need <code>.await</code>. Builders on <code>AppState</code>,
        <code>Page</code> and <code>RpcRoute</code> consume and return <code>Self</code>.
      </p>
      <CodeBlock
        lang="rust"
        title="Import roots"
        code={`use r4::app::{AppState, Page, Cache, AssetServer, CspPolicy, EarlyHints, serve};
use r4::app::routes::{routes, RouteEntry, RouteManifest, RoutesExt};
use r4::app::rpc::{rpc, RpcRouter, RpcAuth, RpcError};
use r4::app::session::SessionManager;
use r4::v8_renderer::{V8Renderer, V8RendererOptions};
use r4::transform::{transform_script, transform_css};`}
        caption="r4::app re-exports most names; the rpc and routes macros live in their modules."
      />

      <h2 id="stability">Alpha stability</h2>
      <p>
        0.0.1-alpha.5 is a pre-1.0 tag and the Rust crate is not published. Names, option
        defaults and middleware behavior can change between alphas without a deprecation
        cycle. This site pins <code>r4</code> to the <code>v0.0.1-alpha.5</code> git tag and{" "}
        <code>@r4pidjs/r4</code> to 0.0.1-alpha.5.
      </p>
      <Callout kind="warn" title="Pin before you copy">
        <p>
          Check <code>app/Cargo.toml</code> for the tag before applying these signatures to
          another checkout, and read <A href="/roadmap">status and roadmap</A> before relying
          on an interface in production. Some behavior is site code, not r4: the docs routes
          appended to the route manifest, <code>app_root()</code>, and the cached import map.
        </p>
      </Callout>
      <p>
        Start with <A href="/docs/api/app">App, pages and cache</A>.
      </p>
    </DocPage>
  );
}

const API_APP_TOC: TocItem[] = [
  { id: "routes", label: "Routes & manifest" },
  { id: "page", label: "Page & cache" },
  { id: "state", label: "AppState & router" },
  { id: "handler", label: "URLs & a handler" },
];

export function ApiApp() {
  return (
    <DocPage
      path="/docs/api/app"
      title="App, pages and cache"
      lede="Route declarations, Page, the HTTP cache, AppState and the router that joins them."
      summary={
        <ul>
          <li><code>routes!</code> emits Axum routes and a <code>RouteManifest</code>; the manifest drives client-side HTML navigation.</li>
          <li><code>Page</code> wraps props and a layout. Caching is opt-in through <code>Cache</code>; without it responses are <code>no-store</code>.</li>
          <li><code>app_with_state_and</code> installs the built-in routes and HTTP rules around your closure, then supplies <code>AppState</code>.</li>
        </ul>
      }
      toc={API_APP_TOC}
    >
      <h2 id="routes">Routes and the manifest</h2>
      <p>
        <code>routes!</code> takes declarations of the form{" "}
        <code>id: method(path, [page handle,] handler)</code>. It emits Axum route
        registrations and a serializable <code>RouteManifest</code>. The optional page
        handle stores <code>&lt;Handle as PageHandle&gt;::NAME</code> in{" "}
        <code>RouteEntry.page</code>.
      </p>
      <CodeBlock
        lang="rust"
        title="Declaring routes"
        code={`use axum::routing::get;
use r4::app::routes::{routes, RoutesExt};
use r4::app::RouteManifest;

let routes = routes! {
  home: get("/", pages::Home, home),
  post: get("/posts/{slug}", pages::Post, show_post),
};

let manifest: RouteManifest = routes.manifest();
let router = axum::Router::new().routes(routes);`}
        caption="routes! accepts the standard Axum method functions: get, post, put, patch, delete, head, options and trace."
      />
      <p>
        <code>RoutesExt</code> adds <code>.routes(routes)</code> to an Axum{" "}
        <code>Router</code>; <code>routes.apply(router)</code> does the same directly.
        Declarations that share a path are merged into one <code>MethodRouter</code>. The
        manifest keeps one <code>RouteEntry</code> per method.
      </p>
      <Table label="RouteEntry and RouteManifest fields">
        <thead>
          <tr>
            <th scope="col">Field</th>
            <th scope="col">Type</th>
            <th scope="col">Meaning</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>RouteEntry.id</code></td>
            <td><code>String</code></td>
            <td>Declaration id, such as <code>home</code>.</td>
          </tr>
          <tr>
            <td><code>RouteEntry.path</code></td>
            <td><code>String</code></td>
            <td>Axum path pattern, such as <code>/posts/&#123;slug&#125;</code>.</td>
          </tr>
          <tr>
            <td><code>RouteEntry.methods</code></td>
            <td><code>Vec&lt;String&gt;</code></td>
            <td>Upper-case HTTP methods; one entry per method.</td>
          </tr>
          <tr>
            <td><code>RouteEntry.page</code></td>
            <td><code>Option&lt;String&gt;</code></td>
            <td>Page handle name, or <code>None</code> for a non-page route.</td>
          </tr>
          <tr>
            <td><code>RouteEntry.params</code></td>
            <td><code>Vec&lt;String&gt;</code></td>
            <td>Parameter names from the path pattern.</td>
          </tr>
          <tr>
            <td><code>RouteManifest.routes</code></td>
            <td><code>Vec&lt;RouteEntry&gt;</code></td>
            <td>Entries; <code>routes()</code> returns a slice.</td>
          </tr>
        </tbody>
      </Table>
      <p>
        Constructors and accessors: <code>RouteEntry::new(id, path, method)</code>,
        <code>RouteEntry::with_page(name)</code>, <code>RouteManifest::new(entries)</code>{" "}
        and <code>RouteManifest::routes()</code>. This site declares <code>home</code> and{" "}
        <code>demo</code> with <code>routes!</code>, then appends its content pages:
        <code>RouteEntry::new(meta.id, meta.path, "GET").with_page("content")</code>. It
        installs the result with <code>AppState::with_route_manifest</code>;
        <code>app_with_state_and</code> does not build a manifest for you.
        <code>routes_url(state)</code> serves it to the client router, which matches{" "}
        <code>data-r4-link</code> navigation against it. See{" "}
        <A href="/docs/routing">Routing &amp; pages</A>.
      </p>

      <h2 id="page">Page and cache</h2>
      <p>
        <code>Page</code> holds page props (<code>PageProps</code>), an optional layout
        (<code>LayoutProps</code>), a status, headers and a cache policy.
        <code>src/generated/views.rs</code> supplies the trait impls and the page handles
        used by <code>routes!</code>.
      </p>
      <CodeBlock
        lang="rust"
        title="Page signatures"
        code={`impl Page {
  pub fn new<P: PageProps, L: LayoutProps>(props: P, layout: L) -> Self;
  pub fn fragment<P: PageProps>(props: P) -> Self;
  pub fn status(self, status: StatusCode) -> Self;
  pub fn cache(self, cache: Cache) -> Self;
  pub fn header(self, name: HeaderName, value: HeaderValue) -> Self;
  pub fn headers(self, headers: HeaderMap) -> Self;
  pub fn cookie(self, value: HeaderValue) -> Self;
  pub fn v8_page_job(self) -> Self;
  pub async fn send(self, state: &AppState, uri: &Uri) -> Response;
  pub async fn render(self, renderer: &dyn Renderer, path: &str)
    -> Result<Response, RenderError>;
}`}
      />
      <p>
        <code>.send(&amp;state, &amp;uri).await</code> renders through the state's renderer,
        applies the page cache and returns a <code>Response</code>.
        <code>.render(renderer, path).await</code> skips the state cache. <code>.header</code>{" "}
        appends, and page values replace renderer values of the same name;
        <code>.cookie</code> appends a separate <code>Set-Cookie</code>.
        <code>.v8_page_job()</code> sends the job to <code>__handlePageValue</code> when the
        bundle exports it; see the{" "}
        <A href="/docs/api/renderer#contracts">renderer contracts</A>.
      </p>
      <p>
        <code>Cache</code> has two optional fields: <code>control</code> becomes{" "}
        <code>Cache-Control</code>, and <code>tag</code> becomes <code>Cache-Tag</code>. There
        is no default policy: no <code>.cache(...)</code> means no page caching.
      </p>
      <CodeBlock
        lang="rust"
        title="Cache"
        code={`#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Cache {
  pub control: Option<String>,
  pub tag: Option<String>,
}

impl Cache {
  pub fn no_store() -> Self;
}`}
      />
      <p>
        A response is cacheable only when <code>control</code> contains <code>public</code>,
        omits <code>no-store</code>, <code>private</code> and <code>no-cache</code>, and the
        app is not in dev mode. <code>s-maxage</code> takes precedence over{" "}
        <code>max-age</code>; a missing <code>stale-while-revalidate</code> is treated as 300
        seconds. <code>.send</code> keys entries on the URI path plus the raw query string. A
        fresh record skips the renderer; a stale record is served while one background refresh
        runs. A page with any custom response header bypasses the cache. Cacheable responses
        report <code>x-cache</code> as <code>miss</code>, <code>fresh</code> or{" "}
        <code>stale</code>; otherwise responses get <code>Cache-Control: no-store</code> and{" "}
        <code>x-cache: bypass</code>.
      </p>
      <p>
        Invalidate by tag in Rust with{" "}
        <code>state.cache().purge_tag("content").await</code>; there is no HTTP purge
        endpoint. See <A href="/features/caching">ISR &amp; HTTP caching</A> for eviction and
        stale-while-revalidate details.
      </p>

      <h2 id="state">AppState and the router</h2>
      <p>
        <code>AppState</code> is a cloneable handle over shared process state. Builders
        consume and return <code>Self</code>; getters borrow.
      </p>
      <Table label="AppState constructors and builders">
        <thead>
          <tr>
            <th scope="col">Method</th>
            <th scope="col">Purpose</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>AppState::new(renderer: Arc&lt;dyn Renderer&gt;) -&gt; Self</code></td>
            <td>Embedded <code>AssetStore</code>, default rebuild config; dev from <code>R4_DEV=1</code>.</td>
          </tr>
          <tr>
            <td><code>AppState::with_assets(renderer, assets: AssetStore) -&gt; Self</code></td>
            <td>Supplied asset store; dev is false.</td>
          </tr>
          <tr>
            <td><code>AppState::with_options(renderer, assets, dev: bool, rebuild: RebuildConfig) -&gt; Self</code></td>
            <td>Full constructor; used by the site binary.</td>
          </tr>
          <tr>
            <td><code>with_csp(CspPolicy) -&gt; Self</code></td>
            <td>Policy applied to every response.</td>
          </tr>
          <tr>
            <td><code>with_rpc(RpcRouter) -&gt; Self</code></td>
            <td>Installs RPC routes and their authorizer.</td>
          </tr>
          <tr>
            <td><code>with_route_manifest(RouteManifest) -&gt; Self</code></td>
            <td>Manifest served at the routes URL.</td>
          </tr>
          <tr>
            <td><code>with_sessions(Arc&lt;SessionManager&gt;) -&gt; Self</code></td>
            <td>Enables <code>/__r4/session</code> and session-based RPC access.</td>
          </tr>
          <tr>
            <td><code>with_events(broadcast::Sender&lt;DevEvent&gt;) -&gt; Self</code></td>
            <td>Development reload events.</td>
          </tr>
          <tr>
            <td><code>with_dev_control_token(String) -&gt; Self</code></td>
            <td>Credential for development control requests.</td>
          </tr>
        </tbody>
      </Table>
      <p>
        Getters: <code>dev()</code>, <code>assets()</code>, <code>cache()</code>,
        <code>csp()</code>, <code>renderer()</code>, <code>route_manifest()</code> and{" "}
        <code>sessions()</code>. <code>dev()</code> is the flag captured at construction; it
        is not recalculated per request. Set <code>.with_dev(dev)</code> on an{" "}
        <code>AssetServer</code> separately. <code>state.stream_page(&amp;uri).await</code>{" "}
        passes <code>uri.path()</code> to <code>render_stream</code>, answers 200 with{" "}
        <code>text/html; charset=utf-8</code>, and bypasses the page cache.
      </p>
      <CodeBlock
        lang="rust"
        title="app_with_state_and"
        code={`pub fn app_with_state_and<F>(state: AppState, routes: F) -> Router
where
  F: FnOnce(Router<AppState>) -> Router<AppState>;`}
      />
      <p>
        The closure receives and returns a <code>Router&lt;AppState&gt;</code>. The helper
        installs the shared routes and middleware, then supplies the state with{" "}
        <code>.with_state(state)</code>. Mounted for every app: <code>/routes.json</code>,
        the router module at <code>/__r4/router.js</code> (versioned in production),
        <code>/healthz</code>, <code>/metrics</code> and the development endpoints.
        <code>POST /_rpc/&#123;*path&#125;</code> is mounted only when the RPC router is
        non-empty; <code>/__r4/session</code> only when sessions are configured.
      </p>
      <p>
        The app router also applies a 64 KiB body limit, security headers, the state's CSP,
        HTML-only compression, <code>no-transform</code>, strong ETags and the API budget (see
        the <A href="/docs/api/renderer#delivery">renderer reference</A>). This site uses{" "}
        <code>axum::serve</code>, not <code>r4::app::serve</code>, so it sends no 103 Early
        Hints; <code>Page</code> still adds its document-derived <code>Link</code> header.
      </p>
      <Callout kind="warn" title="Startup guards">
        <p>
          <code>app_with_state_and</code> panics if a production app serves{" "}
          <code>RpcRouter::dev</code> or <code>SessionConfig::dev()</code>, or if an{" "}
          <code>AnonymousWrite</code> or <code>Session</code> RPC route exists without{" "}
          <code>AppState::with_sessions</code>. See <A href="/docs/api/rpc">Typed RPC</A>.
        </p>
      </Callout>

      <h2 id="handler">URLs and a handler</h2>
      <CodeBlock
        lang="rust"
        title="URL helpers"
        code={`pub fn router_url(dev: bool) -> String;
pub fn routes_url(state: &AppState) -> String;
pub fn islands_url(assets: &AssetServer) -> String;`}
      />
      <p>
        <code>router_url(dev)</code> returns <code>/__r4/router.js</code> in development and
        a content-versioned <code>/__r4/router.&lt;hash&gt;.js</code> in production.
        <code>routes_url(state)</code> returns <code>/routes.json</code> or{" "}
        <code>/routes.&lt;hash&gt;.json</code>, hashed from the manifest JSON.
        <code>islands_url(&amp;assets)</code> calls{" "}
        <code>assets.asset_url("/__assets", "web/.generated/islands-client.tsx")</code>. The
        site's <code>layout_props</code> also supplies the import map and stylesheets; see the{" "}
        <A href="/docs/api/assets">assets reference</A>.
      </p>
      <CodeBlock
        lang="rust"
        title="app/src/app.rs (excerpt)"
        code={`async fn content(State(state): State<AppState>, uri: Uri) -> Response {
  let Some(meta) = page_meta(uri.path()) else {
    return not_found(State(state), uri).await;
  };

  Page::new(
    ContentProps { path: meta.path.to_owned() },
    layout_props(&state, meta.title, meta.description, meta.path),
  )
  .cache(Cache {
    control: Some(CONTENT_CACHE.to_owned()),
    tag: Some("content".to_owned()),
  })
  .send(&state, &uri)
  .await
}`}
      />
      <p>
        <code>page_meta</code> and <code>layout_props</code> are site helpers. Streaming uses{" "}
        <code>state.stream_page(&amp;uri).await</code> and bypasses the page cache. Next:
        <A href="/docs/api/rpc">Typed RPC, access and sessions</A>.
      </p>
    </DocPage>
  );
}

const API_RPC_TOC: TocItem[] = [
  { id: "route", label: "Routes and typegen" },
  { id: "access", label: "Router and access" },
  { id: "errors", label: "Errors and transport" },
  { id: "sessions", label: "Sessions and CSRF" },
];

export function ApiRpc() {
  return (
    <DocPage
      path="/docs/api/rpc"
      title="Typed RPC, access and sessions"
      lede="An async Rust function marked #[rpc], with a generated TypeScript client; access defaults to Authenticated."
      summary={
        <ul>
          <li><code>#[rpc]</code> accepts <code>fn(input)</code> or <code>fn(auth: RpcAuth, input)</code> and returns <code>Result&lt;Output, RpcError&gt;</code>.</li>
          <li>Routes start at <code>Authenticated</code>; <code>RpcRouter::new</code> rejects <code>Authenticated</code> calls with <code>DenyAll</code> until you install an authorizer.</li>
        </ul>
      }
      toc={API_RPC_TOC}
    >
      <h2 id="route">Routes and typegen</h2>
      <p>
        <code>#[rpc("bff.greet")]</code> marks an async function with one typed input and a{" "}
        <code>Result&lt;Output, RpcError&gt;</code> return. Two shapes are accepted:
        <code>fn(input)</code> or <code>fn(auth: RpcAuth, input)</code>.
      </p>
      <CodeBlock
        lang="rust"
        title="A typed route"
        code={`#[derive(Deserialize, Serialize, TS)]
pub struct GreetInput { pub name: String }

#[derive(Deserialize, Serialize, TS)]
pub struct GreetOutput { pub message: String }

#[rpc("bff.greet")]
pub async fn greet(input: GreetInput) -> Result<GreetOutput, RpcError> {
  Ok(GreetOutput { message: format!("Hello, {}", input.name.trim()) })
}`}
        caption="Serialize, Deserialize and ts-rs's TS derive are required on both types. The handler is ordinary Rust on Tokio, not in V8."
      />
      <p>
        The macro also emits <code>greet_route()</code>, an <code>RpcRoute</code> for the{" "}
        <code>RpcRouter</code>. <code>RpcRoute::new_typed</code> (or{" "}
        <code>new_typed_with_auth</code> for the auth form) carries the ts-rs bindings typegen
        needs; a hand-built <code>RpcRoute::new</code> works at runtime but typegen reports
        that it has no input binding. Access setters: <code>anonymous()</code>,
        <code>anonymous_write()</code>, <code>session()</code> and <code>scope("name")</code>.
        Getters: <code>access()</code>, <code>name()</code>, <code>input_type()</code> and{" "}
        <code>output_type()</code>. <code>public()</code> aliases <code>anonymous()</code>.
      </p>
      <p>
        <code>r4 typegen --root app</code> runs the app's typegen binary
        (<code>typegen::generate</code>, <code>typegen::write</code>). It writes{" "}
        <code>.r4/rpc.ts</code>, a <code>web/bindings/index.ts</code> barrel and one file per
        exported type. <code>TypegenOptions::new(root)</code> defaults to those paths and{" "}
        <code>ClientAuth::Dev</code>; <code>with_client_auth(ClientAuth::Session)</code>,
        <code>with_bindings_path</code> and <code>with_rpc_path</code> change them. <code>bff.greet</code> is <code>rpc.bff.greet(input)</code>,
        returning <code>RpcResult&lt;Output&gt;</code> (<code>&#123; ok: true; data &#125;</code>{" "}
        or <code>&#123; ok: false; error &#125;</code>).
      </p>

      <h2 id="access">Router and access</h2>
      <p>
        <code>RpcRouter::new(routes: Vec&lt;RpcRoute&gt;) -&gt; Self</code> is the production
        constructor. Its default authorizer is <code>DenyAll</code>, so{" "}
        <code>Authenticated</code> calls are rejected until{" "}
        <code>.with_authorizer(Arc&lt;dyn RpcAuthorizer&gt;) -&gt; Self</code> replaces it;
        <code>Scope</code> tries an authenticated session first, then this authorizer.
        <code>RpcRouter::dev(routes) -&gt; Self</code> is development-only: it accepts{" "}
        <code>Authorization: Bearer r4</code> and <code>x-csrf-token: r4</code>, with
        subject <code>dev</code> and scope <code>dev</code>. <code>RpcRouter::empty() -&gt; Self</code>
        (also <code>Default</code>) is empty. Other methods: <code>.get(name) -&gt;
        Option&lt;&amp;RpcRoute&gt;</code>, <code>.routes()</code> (name order),
        <code>.requires_sessions() -&gt; bool</code> (true for <code>AnonymousWrite</code> or{" "}
        <code>Session</code>) and <code>.is_dev() -&gt; bool</code>.
      </p>

      <p>
        Duplicate route names panic when the router is built. Install it with{" "}
        <code>AppState::with_rpc(router)</code>; <code>app_with_state_and</code> mounts{" "}
        <code>POST /_rpc/&#123;*path&#125;</code> only when the router is non-empty.
      </p>
      <Table label="RpcAccess levels">
        <thead>
          <tr>
            <th scope="col">Level</th>
            <th scope="col">Requirement</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>Anonymous</code></td>
            <td>Anyone; no session or CSRF check, empty <code>RpcAuth</code>.</td>
          </tr>
          <tr>
            <td><code>AnonymousWrite</code></td>
            <td>An anonymous or authenticated session plus a valid <code>x-csrf-token</code>.</td>
          </tr>
          <tr>
            <td><code>Session</code></td>
            <td>A signed-in session plus a valid CSRF token.</td>
          </tr>
          <tr>
            <td><code>Authenticated</code> (default)</td>
            <td>A subject from the authorizer; no session CSRF check.</td>
          </tr>
          <tr>
            <td><code>Scope("name")</code></td>
            <td>A subject with the named scope. An authenticated session supplies it and is CSRF-checked; otherwise the authorizer is used. Missing scope is 403.</td>
          </tr>
        </tbody>
      </Table>
      <p>
        Access runs after route lookup and before the body is read.
        <code>AnonymousWrite</code>/<code>Session</code> without a session return{" "}
        <code>session_required</code> (401); an anonymous session is not enough for{" "}
        <code>Session</code>. A bad token is <code>csrf</code> (403); a missing scope is{" "}
        <code>forbidden</code> (403). <code>Anonymous</code> suits only read-only, side-effect-free
        methods with no private data. Any such route makes <code>requires_sessions()</code> true and needs{" "}
        <code>AppState::with_sessions</code>, or startup panics. See the{" "}
        <A href="/features/rpc">RPC feature</A>.
      </p>
      <CodeBlock
        lang="rust"
        title="RpcAuth"
        code={`#[derive(Clone, Debug, Default)]
pub struct RpcAuth {
  pub claims: BTreeMap<String, String>,
  pub scopes: BTreeSet<String>,
  pub subject: Option<String>,
}`}
        caption="Methods: for_subject, with_claim, with_scope, claim and has_scope."
      />
      <CodeBlock
        lang="rust"
        title="RpcAuthorizer"
        caption="Produces RpcAuth for Authenticated and Scope routes."
        code={`#[async_trait]
pub trait RpcAuthorizer: Send + Sync {
  async fn authorize(&self, headers: &HeaderMap) -> Result<RpcAuth, RpcError>;
}`}
      />
      <p>
        Install with{" "}
        <code>RpcRouter::new(routes).with_authorizer(Arc::new(MyAuthorizer))</code>. The dev
        authorizer comes only from <code>RpcRouter::dev</code>. Sessions supply identity via{" "}
        <code>SessionRecord::auth()</code>. Take the subject from <code>RpcAuth</code>, never
        the input body, and check row or tenant ownership in the handler.
      </p>

      <h2 id="errors">Errors and transport</h2>
      <p>
        <code>RpcError</code> has <code>code: String</code> and <code>message: String</code>{" "}
        fields. It provides <code>new(code, message)</code>, <code>unauthorized()</code>,
        <code>session_required()</code>, <code>forbidden()</code>, <code>csrf()</code>,
        <code>not_found()</code>, <code>bad_request(message)</code>,
        <code>internal(message)</code> and <code>status() -&gt; StatusCode</code>. <code>new</code>,
        <code>bad_request</code> and <code>internal</code> take <code>impl Into&lt;String&gt;</code>.
      </p>
      <Table label="RpcError status mapping">
        <thead>
          <tr>
            <th scope="col">Constructor or code</th>
            <th scope="col">HTTP status</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>unauthorized()</code>, <code>session_required()</code></td>
            <td>401</td>
          </tr>
          <tr>
            <td><code>forbidden()</code>, <code>csrf()</code></td>
            <td>403</td>
          </tr>
          <tr>
            <td><code>not_found()</code></td>
            <td>404</td>
          </tr>
          <tr>
            <td><code>bad_request(message)</code></td>
            <td>400</td>
          </tr>
          <tr>
            <td><code>internal(message)</code></td>
            <td>500; the client receives a generic message</td>
          </tr>
          <tr>
            <td>
              <code>new("conflict", …)</code>, <code>new("too_many_requests", …)</code>,
              <code>new("timeout", …)</code>
            </td>
            <td>409, 429, 504</td>
          </tr>
          <tr>
            <td>Any other code from <code>new</code></td>
            <td>400</td>
          </tr>
        </tbody>
      </Table>
      <p>
        The wire envelope is a JSON union: <code>&#123;"ok":true,"data":…&#125;</code> or{" "}
        <code>&#123;"ok":false,"error":&#123;"code":…,"message":…&#125;&#125;</code>, with the
        HTTP status from <code>status()</code>. All RPC and session responses carry{" "}
        <code>Cache-Control: no-store</code>. Checks run in order: route lookup (404),
        <code>Content-Type: application/json</code> (415), the 64 KiB body limit, access, then
        body parsing. Oversized is 413; invalid JSON is <code>bad_request</code>;
        malformed-body detail appears only in dev mode.
      </p>
      <p>
        Built-in RPC and session routes share a per-process budget: 64 concurrent requests, a
        30 second timeout, 256 RPC calls/s and 64 new sessions/s. Over budget is 429 with{" "}
        <code>Retry-After: 1</code>; timeout is 504. They are load-shedding limits.
      </p>
      <CheckList
        tone="cross"
        items={[
          "One serializable input and one Result<Output, RpcError> per route; both need ts-rs TS derives. No streaming RPC, batch call or multi-argument handler.",
          "The generated client supports only Dev and Session auth; a custom authorizer needs a custom client or plain fetch. r4 has no login UI, identity provider, password handling or accounts.",
          "Object-level authorization, semantic validation, per-client rate limits and audit logs stay in the handler. Authenticated does not inherit the session CSRF check; a cookie-reading authorizer owns its CSRF policy.",
        ]}
      />

      <h2 id="sessions">Sessions and CSRF</h2>
      <p>
        Sessions are server-side records. Install a manager with{" "}
        <code>AppState::with_sessions</code>; the app router registers the session endpoints.
      </p>
      <CodeBlock
        lang="rust"
        title="Session setup"
        code={`use std::sync::Arc;
use r4::app::session::{RedisSessionStore, SessionConfig, SessionManager};

let sessions = SessionManager::new(
  SessionConfig::default(),
  Arc::new(RedisSessionStore::connect(&redis_url, "r4:session").await?),
);
let state = state.with_sessions(Arc::new(sessions));`}
        caption="MemorySessionStore::default() is the in-process test store; SessionManager::dev() combines SessionConfig::dev() with it."
      />
      <p>
        <code>SessionConfig::default()</code> uses the <code>__Host-r4_sid</code> cookie
        (<code>Secure</code>, <code>HttpOnly</code>, <code>SameSite=Lax</code>), a 30 minute
        idle TTL and a 24 hour absolute TTL; guests get <code>__Host-r4_sid_guest</code>.
        <code>SessionConfig::dev()</code> uses the non-secure <code>r4_sid</code> cookie for
        plain HTTP. <code>SessionManager::new</code> panics on a browser-invalid config, and{" "}
        <code>app_with_state_and</code> panics if the dev config reaches production.
      </p>
      <p>
        <code>POST /__r4/session</code> returns{" "}
        <code>&#123;"csrfToken","expiresAt","subject"&#125;</code> and creates a guest session
        when none exists; only that creation sets a cookie. <code>GET /__r4/session</code>{" "}
        returns the current token, or 204 with no body without a session. The POST rejects
        cross-site browser requests via <code>Sec-Fetch-Site</code>, or by comparing{" "}
        <code>Origin</code> with <code>Host</code>; a client sending neither is served. An
        authenticated cookie wins over a guest cookie.
      </p>
      <p>
        A protected call sends the cookie and a separate <code>x-csrf-token</code> header. The
        token is compared in constant time; after rotation the previous token stays valid for
        a five minute grace window. After login the app calls <code>SessionManager::rotate</code>{" "}
        with the subject, scopes and claims, then sends the returned id and record with{" "}
        <code>sessions.cookie(&amp;id, &amp;record)</code>. Rotation is compare-and-swap against
        the record version. <code>revoke</code>, <code>clear_cookie</code> and{" "}
        <code>clear_guest_cookie</code> handle logout; r4 supplies no login flow.
      </p>
      <p>
        Next: <A href="/docs/api/renderer">Renderer and HTTP delivery</A>.
      </p>
    </DocPage>
  );
}

const API_RENDERER_TOC: TocItem[] = [
  { id: "contract", label: "Renderer contract" },
  { id: "options", label: "V8Renderer options" },
  { id: "contracts", label: "Bundle contracts" },
  { id: "delivery", label: "HTTP delivery" },
];

export function ApiRenderer() {
  return (
    <DocPage
      path="/docs/api/renderer"
      title="Renderer and HTTP delivery"
      lede="The renderer turns a path or request into HTML; the app router adds the HTTP rules around it. These are the 0.0.1-alpha.5 contracts and what this site wires."
      summary={
        <ul>
          <li><code>V8Renderer</code> implements <code>Renderer</code>; app code holds <code>Arc&lt;dyn Renderer&gt;</code>.</li>
          <li>Default options: <code>queue_capacity</code> 32, <code>recycle_after</code> 10,000, <code>request_handler</code> false, 30 s timeout.</li>
          <li>This site uses <code>axum::serve</code>, so it gets <code>Link</code> headers but no 103 Early Hints.</li>
        </ul>
      }
      toc={API_RENDERER_TOC}
    >
      <h2 id="contract">Renderer contract</h2>
      <p>
        <code>Renderer</code> is a <code>Send + Sync</code> trait; <code>AppState</code> and{" "}
        <code>Page</code> hold <code>Arc&lt;dyn Renderer&gt;</code>. <code>V8Renderer</code>
        (in <code>r4::v8_renderer</code>) is the built-in implementation.
      </p>
      <Table label="Renderer trait methods">
        <thead>
          <tr>
            <th scope="col">Method</th>
            <th scope="col">Result</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>render(&amp;self, path: &amp;str)</code></td>
            <td>Boxed future resolving to <code>Result&lt;String, RenderError&gt;</code>. The only required method.</td>
          </tr>
          <tr>
            <td><code>render_request(&amp;self, request: &amp;RenderRequest)</code></td>
            <td>Resolves to a <code>RenderResponse</code> with status, headers, body and the <code>html</code> flag. The default calls <code>render</code>.</td>
          </tr>
          <tr>
            <td><code>render_stream(&amp;self, path: &amp;str)</code></td>
            <td>A stream of <code>Result&lt;Bytes, RenderError&gt;</code>. The default returns the buffered HTML as one chunk.</td>
          </tr>
          <tr>
            <td><code>metrics(&amp;self)</code></td>
            <td><code>RenderMetrics</code>: renders, recycles, rejected, respawns.</td>
          </tr>
          <tr>
            <td><code>reload(&amp;self, bundle: String)</code></td>
            <td>Boxed future; the default reports that reload is unsupported.</td>
          </tr>
        </tbody>
      </Table>
      <p>
        <code>RenderRequest</code> carries <code>method</code>, <code>path</code>,
        <code>url</code>, <code>headers: Vec&lt;(String, String)&gt;</code>, <code>body</code>{" "}
        and a <code>page</code> job. <code>RenderResponse</code> has <code>status: u16</code>,
        <code>headers</code>, <code>body</code> and <code>html: bool</code>;
        <code>RenderResponse::html(body)</code> is a 200 HTML shortcut.
      </p>
      <Table label="RenderError to HTTP status">
        <thead>
          <tr>
            <th scope="col">Error</th>
            <th scope="col">Page response</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>QueueFull</code>, <code>Unavailable(_)</code></td>
            <td>503 with <code>Retry-After: 1</code>.</td>
          </tr>
          <tr>
            <td><code>TimedOut</code></td>
            <td>504.</td>
          </tr>
          <tr>
            <td><code>Internal(_)</code></td>
            <td>500.</td>
          </tr>
        </tbody>
      </Table>

      <h2 id="options">V8Renderer options</h2>
      <CodeBlock
        lang="rust"
        title="app/src/bin/app.rs (excerpt)"
        code={`let renderer: Arc<dyn Renderer> = Arc::new(
  V8Renderer::with_options(
    bundle,
    V8RendererOptions {
      queue_capacity: 64,
      recycle_after: 1000,
      request_handler: true,
      workers,
    },
  )?
  .with_stream_handler(),
);`}
        caption="with_options(bundle: impl Into<Arc<str>>, options) returns anyhow::Result<Self>. The bundle argument is JavaScript source, not a path."
      />
      <Table label="V8RendererOptions fields">
        <thead>
          <tr>
            <th scope="col">Field</th>
            <th scope="col">Default and clamp</th>
            <th scope="col">What it controls</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>queue_capacity: usize</code></td>
            <td>32; clamped to at least 1</td>
            <td>Per-lane hub: <code>queue_capacity + 1</code> slots; full returns <code>RenderError::QueueFull</code>.</td>
          </tr>
          <tr>
            <td><code>recycle_after: usize</code></td>
            <td>10,000; clamped to at least 1</td>
            <td>Completed renders per lane before an idle isolate replacement.</td>
          </tr>
          <tr>
            <td><code>request_handler: bool</code></td>
            <td>false</td>
            <td>True calls <code>__handleRequest(requestJson)</code>; false uses the path-only <code>__render(path)</code>.</td>
          </tr>
          <tr>
            <td><code>workers: usize</code></td>
            <td><code>available_workers().clamp(1, 4)</code>; enforced at least 1</td>
            <td>Isolate lanes. <code>available_workers()</code> reads cgroup CPU quota, then <code>std::thread::available_parallelism()</code>. The site's value is not clamped to 4.</td>
          </tr>
        </tbody>
      </Table>
      <p>
        Other methods: <code>with_render_timeout(Duration)</code> (default 30 seconds),
        <code>with_stream_handler()</code>, <code>worker_count()</code>,
        <code>resize(usize) -&gt; Result&lt;(), String&gt;</code>,
        <code>pool_metrics() -&gt; RenderMetrics</code> and async{" "}
        <code>reload_bundle(bundle) -&gt; Result&lt;(), RenderError&gt;</code>.
        <code>with_stream_handler</code> enables <code>__renderStream</code> when{" "}
        <code>request_handler</code> is on; otherwise streams go through{" "}
        <code>render_request</code> as one chunk.
      </p>
      <p>
        A request picks the least-loaded lane with capacity from a rotating start index. The
        deadline is set before dispatch, so queue wait counts. A synchronous render that passes
        its deadline is terminated by the watchdog: its lane fails with <code>TimedOut</code>{" "}
        and its isolate is replaced. Reload drains active work and restores the previous bundle
        on failure. Each stream has a 16-chunk channel; <code>emit</code> applies backpressure.
      </p>

      <h2 id="contracts">Bundle contracts</h2>
      <p>
        With <code>request_handler: true</code>, a buffered render calls{" "}
        <code>__handleRequest(requestJson)</code>. The argument is the serialized{" "}
        <code>RenderRequest</code>; the reply is a JSON string describing the response. This
        site's <code>app/web/server.jsx</code> does the minimum:
      </p>
      <CodeBlock
        lang="tsx"
        title="app/web/server.jsx (simplified)"
        code={`globalThis.__handleRequest = async requestJson => {
  const request = JSON.parse(requestJson);
  const job = readJob(request); // JSON.parse of the x-r4-props header
  const html = renderToString(renderJob(job));

  return JSON.stringify({
    status: 200,
    headers: [["content-type", "text/html; charset=utf-8"]],
    body: "<!doctype html>" + html,
  });
};`}
        caption="readJob and renderJob are app helpers that look up the generated page and layout registries."
      />
      <p>
        <code>Page</code> places the page job in the <code>x-r4-props</code> header as JSON with{" "}
        <code>page</code>, <code>props</code>, <code>layout</code> and{" "}
        <code>layoutProps</code>; those names select entries in the generated registries. A
        page can call <code>.v8_page_job()</code> to send the job as a value to{" "}
        <code>__handlePageValue(path, job)</code> when the bundle exports it; otherwise the
        request path runs. This site uses <code>x-r4-props</code>.
      </p>
      <p>
        Streaming adds <code>__renderStream(path, context)</code>:
        <code>context.emit(chunk)</code> returns a promise and applies backpressure, and{" "}
        <code>context.error(message)</code> reports failure.
        <code>AppState::stream_page(&amp;uri).await</code> passes <code>uri.path()</code> (not
        the query), returns 200 <code>text/html; charset=utf-8</code>, maps renderer errors
        through <code>state.error_page</code> and skips the page cache.
      </p>

      <h2 id="delivery">HTTP delivery</h2>
      <p>
        <code>serve(listener, router, hints)</code> and{" "}
        <code>serve_with_shutdown(listener, router, hints, shutdown)</code> take an{" "}
        <code>EarlyHints</code>, write an HTTP/1.1 103 response with the <code>Link</code>{" "}
        values before handing the request to Axum, and add those links to every HTML response.
        <code>EarlyHints::new()</code> preloads the core router module; <code>empty()</code>{" "}
        sends no links. <code>with_link</code>, <code>with_stylesheet</code>,
        <code>with_module</code>, <code>with_image</code>, <code>from_document(html)</code> and{" "}
        <code>link_header() -&gt; Option&lt;HeaderValue&gt;</code> complete the builder.
      </p>
      <p>
        103 is sent only for HTTP/1.1 <code>GET</code>/<code>HEAD</code> requests for an HTML
        document on the first request of a connection (<code>Accept</code> contains{" "}
        <code>text/html</code>; <code>Sec-Fetch-Dest</code> is <code>document</code> when
        present). The request head is read up to 16 KiB. HTTP/2 and CDN forwarding are not
        covered. <code>Page::render</code> always adds its own <code>Link</code> header from
        head <code>link</code>/<code>script</code> tags and non-lazy images.
      </p>
      <p>
        <code>CspPolicy::new()</code>, <code>with_script_hash(&amp;str)</code> and{" "}
        <code>with_img_src(impl Into&lt;String&gt;)</code> build the header value returned by{" "}
        <code>header()</code>. With no hashes it is{" "}
        <code>default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'</code>.
        A script hash appends its quoted <code>'sha256-…'</code> source to{" "}
        <code>script-src</code>; extra image sources append to <code>img-src</code>.
        <code>app_with_state_and</code> sets <code>state.csp().header()</code> on every
        response and adds <code>no-transform</code> to HTML <code>Cache-Control</code>.
      </p>
      <Table label="HTTP behavior of the r4 app router">
        <thead>
          <tr>
            <th scope="col">Concern</th>
            <th scope="col">Detail</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Body limit</td>
            <td><code>DefaultBodyLimit::max(64 * 1024)</code> on the app router.</td>
          </tr>
          <tr>
            <td>Security headers</td>
            <td>
              <code>x-content-type-options: nosniff</code>, <code>x-frame-options: DENY</code>,
              <code>referrer-policy: no-referrer</code>,
              <code>permissions-policy: camera=(), microphone=(), geolocation=()</code>,
              <code>cross-origin-opener-policy: same-origin</code>,
              <code>cross-origin-resource-policy: same-origin</code>, plus CSP.
            </td>
          </tr>
          <tr>
            <td>Compression</td>
            <td>HTML responses only; gzip, deflate, brotli and zstd.</td>
          </tr>
          <tr>
            <td>Transform guard</td>
            <td><code>no-transform</code> appended to the <code>Cache-Control</code> of HTML.</td>
          </tr>
          <tr>
            <td>Strong ETag</td>
            <td>
              For a 200 HTML response with no <code>no-store</code> and no existing ETag, at
              most 1 MiB, excluding <code>/stream</code>: a quoted SHA-256 over the final
              encoded bytes is added after compression, with <code>Content-Length</code>.
            </td>
          </tr>
          <tr>
            <td>API budget</td>
            <td>
              64 concurrent built-in RPC/session requests, 30 seconds, 256 RPC calls/s and 64
              new sessions/s. Over budget is 429 with <code>Retry-After: 1</code>; a timeout is
              504.
            </td>
          </tr>
          <tr>
            <td>Ops</td>
            <td>
              <code>/healthz</code> returns <code>r4 ok</code>; <code>/metrics</code> is{" "}
              <code>text/plain; charset=utf-8</code> Prometheus-style counters, plus{" "}
              <code>r4_process_peak_resident_memory_bytes</code> on Unix.
            </td>
          </tr>
        </tbody>
      </Table>
      <p>
        Only RPC and session routes are under the API budget; page and asset requests are not.
        RPC mounts only with a non-empty <code>RpcRouter</code>, sessions only with{" "}
        <code>with_sessions</code>.
      </p>
      <p>
        This site sets <code>queue_capacity: 64</code>, <code>recycle_after: 1000</code>,
        <code>request_handler: true</code> and workers from <code>R4_RENDER_WORKERS</code> or{" "}
        <code>available_workers()</code>, then calls <code>.with_stream_handler()</code>. Its CSP
        is the import-map hash. It calls{" "}
        <code>axum::serve(listener, app::router(state)).await?</code> directly, so no 103 Early
        Hints are sent; the document-derived <code>Link</code> header remains.
      </p>
      <CheckList
        tone="cross"
        items={[
          "The isolate is a V8 runtime with React's browser server build and a web-style API, not Node; Node built-ins are unavailable.",
          "Synchronous rendering blocks its lane; the watchdog recovers by terminating the isolate and failing all work on that lane. It is not preemption.",
          "Only React 19 SSR is built in. RSC, Partial Prerendering and other renderers are not part of this release; the Renderer trait is the extension point.",
        ]}
      />
      <p>
        Next: <A href="/docs/api/assets">Assets, transforms and the build</A>.
      </p>
    </DocPage>
  );
}

const API_ASSETS_TOC: TocItem[] = [
  { id: "server", label: "AssetServer and URLs" },
  { id: "layout", label: "Import maps and layout" },
  { id: "transforms", label: "Transform API" },
  { id: "build", label: "Build, islands and limits" },
];

export function ApiAssets() {
  return (
    <DocPage
      path="/docs/api/assets"
      title="Assets, transforms and the build"
      lede="AssetServer serves browser source, compiles TypeScript and CSS in process, and fingerprints production URLs. This page covers the API, the layout helpers and the build."
      summary={
        <ul>
          <li><code>AssetServer::from_public_paths(root, paths)</code> limits the browser surface; <code>new(root)</code> publishes every supported file under the root.</li>
          <li>Production asset URLs carry a 16-hex content fingerprint; development URLs stay stable.</li>
          <li><code>transform_script</code> and <code>transform_css</code> are leaf functions. The build is <code>app/web/build.mjs</code> with Rolldown.</li>
        </ul>
      }
      toc={API_ASSETS_TOC}
    >
      <h2 id="server">AssetServer and URLs</h2>
      <p>
        <code>AssetServer::new(root)</code> publishes every supported file under{" "}
        <code>root</code>: <code>.ts</code>, <code>.tsx</code>, <code>.js</code>,
        <code>.jsx</code>, <code>.mjs</code>, <code>.css</code>, <code>.json</code> and{" "}
        <code>.map</code>, discovered recursively. Use it only when the directory is dedicated
        to public files.
      </p>
      <CodeBlock
        lang="rust"
        title="Public path allowlist"
        code={`const PUBLIC_ASSETS: &[&str] = &[
  "npm/",
  "web/islands/",
  "web/style.css",
  "web/island.tsx",
  "web/.generated/islands-client.tsx",
  "web/rpc.ts",
  ".r4/rpc.ts",
];

let assets = AssetServer::from_public_paths(app_root(), PUBLIC_ASSETS)
  .with_dev(dev);`}
        caption="from_public_paths(root, paths: &'static [&'static str]) -> Self. A directory entry ends in a slash and publishes scripts and CSS only; list JSON files and source maps individually."
      />
      <p>
        This site uses <code>from_public_paths</code> with <code>app_root()</code> (the crate
        directory, or the working directory when <code>web/pages</code> and{" "}
        <code>web/layouts</code> are missing). The allowlist exposes islands, bindings, the
        generated island registry, the RPC re-export, the React vendor and the stylesheet; page
        content, components, server code and the build script are excluded. An unscoped{" "}
        <code>AssetServer</code> still scans its root, so keep <code>app/</code> clean.
      </p>
      <Table label="AssetServer methods">
        <thead>
          <tr>
            <th scope="col">Method</th>
            <th scope="col">Behavior</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><code>with_dev(bool) -&gt; Self</code></td>
            <td>Dev transforms and cache headers; compiled caches are shared per canonical root, separate per mode.</td>
          </tr>
          <tr>
            <td><code>import_map(base_path: &amp;str) -&gt; String</code></td>
            <td>JSON object with an <code>imports</code> map for every published supported file.</td>
          </tr>
          <tr>
            <td><code>stylesheets(base_path: &amp;str) -&gt; Vec&lt;String&gt;</code></td>
            <td>URLs for every published CSS file, in sorted path order.</td>
          </tr>
          <tr>
            <td><code>asset_url(base_path: &amp;str, relative: &amp;str) -&gt; String</code></td>
            <td>Stable in dev; content-fingerprinted in production. Falls back to the stable URL if compilation fails.</td>
          </tr>
          <tr>
            <td><code>css_module_url(base_path: &amp;str, relative: &amp;str) -&gt; Option&lt;String&gt;</code></td>
            <td>The JavaScript module URL that exports a CSS Module's class map.</td>
          </tr>
          <tr>
            <td><code>fetch(path: &amp;str, headers: &amp;HeaderMap) -&gt; Response</code></td>
            <td>Resolves, compiles and serves one path relative to the root; forwards conditional-request state.</td>
          </tr>
        </tbody>
      </Table>
      <p>
        <code>fetch</code> expects the public prefix already stripped. The site's route is{" "}
        <code>GET /__assets/&#123;*path&#125;</code>, which calls{" "}
        <code>assets.fetch(&amp;path, &amp;headers)</code> and returns the response without a
        renderer.
      </p>
      <p>
        Public URLs are <code>/__assets/&lt;relative path&gt;</code>. In production a
        fingerprinted URL inserts 16 hex characters of the compiled content before the served
        extension: <code>style.&lt;fingerprint&gt;.css</code>, or{" "}
        <code>islands.&lt;fingerprint&gt;.js</code> for a <code>.tsx</code> source. The served
        extension carries the cache policy; a fingerprint is cache identity, not security. A
        wrong fingerprint or an unsafe path is 404; a transform failure is 500 with the
        message.
      </p>
      <Table label="Asset cache headers">
        <thead>
          <tr>
            <th scope="col">Request</th>
            <th scope="col">Cache-Control</th>
            <th scope="col">Validator</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Dev, any asset</td>
            <td><code>no-store</code></td>
            <td>No ETag.</td>
          </tr>
          <tr>
            <td>Production, stable URL</td>
            <td><code>no-cache</code></td>
            <td>Quoted fingerprint as <code>ETag</code>; <code>If-None-Match</code> can return 304.</td>
          </tr>
          <tr>
            <td>Production, fingerprinted URL</td>
            <td><code>public, max-age=31536000, immutable</code></td>
            <td>Same <code>ETag</code>; 304 is possible but the URL never needs to change.</td>
          </tr>
        </tbody>
      </Table>
      <p>
        <code>import_map</code> maps each stable URL to its fingerprinted target in production,
        or to itself in dev. Source-style specifiers get aliases (<code>./island.jsx</code>{" "}
        resolves to <code>island.tsx</code>), CSS Module URLs map to the class-map module, and
        bare <code>react</code>, <code>react-dom/client</code> and <code>react/jsx-runtime</code>{" "}
        map to <code>/__assets/npm/*</code> when those files exist.
      </p>

      <h2 id="layout">Import maps and layout props</h2>
      <p>
        Three helpers from <code>r4::app</code> connect assets and routes to a document
        layout:
      </p>
      <CodeBlock
        lang="rust"
        title="URL helpers"
        code={`pub fn router_url(dev: bool) -> String;
pub fn routes_url(state: &AppState) -> String;
pub fn islands_url(assets: &AssetServer) -> String;`}
      />
      <ul>
        <li>
          <code>router_url(dev)</code> returns <code>/__r4/router.js</code> in development and{" "}
          <code>/__r4/router.&lt;hash&gt;.js</code> in production, hashing the embedded compiled
          module.
        </li>
        <li>
          <code>routes_url(state)</code> returns <code>/routes.json</code> in development and{" "}
          <code>/routes.&lt;hash&gt;.json</code> in production, hashed from the manifest JSON.
        </li>
        <li>
          <code>islands_url(&amp;assets)</code> calls{" "}
          <code>assets.asset_url("/__assets", "web/.generated/islands-client.tsx")</code>: stable
          in development, fingerprinted in production.
        </li>
      </ul>
      <p>
        Stable route and router paths stay available with <code>no-cache</code>; versioned
        paths are immutable. The site's <code>layout_props</code> puts the helpers in{" "}
        <code>MainProps</code> with <code>import_map</code> and <code>stylesheets</code>. The
        layout writes the import map into an inline <code>type="importmap"</code> script, links
        each stylesheet and sets <code>src</code>, <code>data-islands</code> and{" "}
        <code>data-routes</code> on the router module script. <code>import_map</code> and{" "}
        <code>stylesheets</code> are memoized in a <code>OnceLock</code> because they only
        change with a build.
      </p>

      <h2 id="transforms">Transform API</h2>
      <CodeBlock
        lang="rust"
        title="r4::transform"
        code={`use r4::transform::{transform_css, transform_script, CssOptions, ScriptOptions};

pub fn transform_script(source: &str, path: &Path, options: ScriptOptions)
  -> Result<ScriptOutput, TransformError>;
pub fn transform_css(source: &str, path: &Path, options: CssOptions)
  -> Result<CssOutput, TransformError>;

pub struct ScriptOptions { pub minify: bool, pub source_map: bool }
pub struct ScriptOutput { pub code: String, pub source_map: Option<String> }
pub struct CssOptions { pub minify: bool, pub source_map: bool, pub modules: bool }
pub struct CssOutput {
  pub code: String,
  pub source_map: Option<String>,
  pub modules: Option<BTreeMap<String, String>>,
}

impl CssOptions {
  pub fn for_path(path: &Path) -> Self;
}`}
      />
      <p>
        Both options types implement <code>Default</code>. <code>transform_script</code>{" "}
        accepts TypeScript, TSX, JSX and JavaScript and prints an ES module: types are
        stripped, JSX is lowered to the automatic React runtime, and the input's ECMAScript
        level is kept. Declaration files, CommonJS extensions, <code>import = require</code>{" "}
        and <code>export =</code> are rejected. <code>transform_css</code> uses Lightning CSS
        for plain CSS and CSS Modules; <code>for_path</code> enables modules for a{" "}
        <code>.module.css</code> path and <code>modules</code> then holds the
        original-to-scoped class map (composed names included). It does not bundle imports,
        rewrite URLs or evaluate Vanilla Extract.
      </p>
      <p>
        <code>TransformError</code> has four variants: <code>UnsupportedFileType</code>,
        <code>Parse</code>, <code>Transform</code> and <code>Codegen</code>. The module is a
        leaf: it reads no filesystem, caches nothing and takes source text plus a path. The
        asset server calls it with <code>minify: !dev</code>, no source map, and CSS modules
        from the file name.
      </p>

      <h2 id="build">Build, islands and limits</h2>
      <p>
        <code>app/web/build.mjs</code> is a Node script run by <code>r4 build</code>. It uses
        Rolldown and writes three pieces the runtime expects:
      </p>
      <ol>
        <li>
          The generated island registry: <code>writeIslands(&#123; webDir &#125;)</code> from{" "}
          <code>@r4pidjs/r4</code> writes <code>web/.generated/islands.tsx</code> and{" "}
          <code>web/.generated/islands-client.tsx</code>.
        </li>
        <li>
          A generated entry gathers <code>react</code>, <code>react/jsx-runtime</code> and{" "}
          <code>react-dom/client</code>. Rolldown emits one minified{" "}
          <code>npm/vendor.js</code>, with no code splitting, plus the wrappers{" "}
          <code>npm/react.js</code>, <code>npm/react-dom-client.js</code> and{" "}
          <code>npm/react-jsx-runtime.js</code>. The import map points bare specifiers at the
          wrappers, so islands share one React instance.
        </li>
        <li>
          A second Rolldown build bundles <code>web/server.jsx</code> as an IIFE at{" "}
          <code>app/bundle.js</code>, the source <code>V8Renderer</code> receives. The script
          also writes <code>web/assets/manifest.json</code>, here{" "}
          <code>&#123;"files":&#123;&#125;&#125;</code> because <code>AssetServer</code>{" "}
          compiles browser source on demand.
        </li>
      </ol>
      <p>
        Rolldown uses Oxc for TypeScript and JSX (<code>transform.jsx</code> is{" "}
        <code>"react-jsx"</code>; <code>process.env.NODE_ENV</code> is <code>"production"</code>).
        There is no CSS bundling step: <code>AssetServer</code> calls <code>transform_css</code>{" "}
        for <code>web/style.css</code>.
      </p>
      <p>
        <code>app/web/island.tsx</code> reads the server registry, renders the named component
        and wraps it with <code>data-island</code> and <code>data-props</code>. The client router
        loads the <code>islands_url</code> registry only when <code>[data-island]</code> markers
        exist, then imports only those names; <code>hydrateIslands</code> calls{" "}
        <code>hydrateRoot</code> and tags each marker <code>data-hydrated</code>. A page without
        a marker never imports React.
      </p>
      <CheckList
        tone="cross"
        items={[
          "No app SSG pipeline (ISR and a CDN cover static-leaning pages; the core ssg module is for fixtures) and no HMR or Fast Refresh. Development rebuilds and reloads the page.",
          "No CSS preprocessor, font optimizer or image pipeline. Plain CSS and CSS Modules only.",
          "The asset server transforms single modules: no request-time bundling, filesystem watcher or bundler plugin surface. Script output keeps its input ECMAScript level.",
          "AssetServer::new exposes every supported file under its root; use from_public_paths for a mixed directory and never point the scanner at node_modules or target. Node 26 is the build and CLI runtime, not part of the request path.",
        ]}
      />
      <p>
        Continue with <A href="/features/assets">Assets &amp; build</A> for the feature view.
      </p>
    </DocPage>
  );
}
