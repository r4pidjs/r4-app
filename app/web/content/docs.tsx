import type { ReactNode } from "react";

import { AgentPrompt, guidePrompt } from "../components/agent-prompt.js";
import { DocPage, type TocItem } from "../components/doc-page.js";
import { A, ArrowLink, Callout, CodeBlock } from "../components/ui.js";

function Table({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="table-wrap" role="region" aria-label={label} tabIndex={0}>
      <table>{children}</table>
    </div>
  );
}

const DOCS_TOC: TocItem[] = [
  { id: "start", label: "Start" },
  { id: "routing-cli", label: "Routing and CLI" },
  { id: "reference", label: "API reference" },
  { id: "migrate", label: "Migration" },
];

export function DocsHub() {
  return (
    <DocPage
      path="/docs"
      title="Documentation"
      lede="r4 0.0.1-alpha.5, from the first run to the API. This repository is the runnable reference."
      summary={
        <ul>
          <li>
            New here: <A href="/docs/getting-started">Get started</A> runs the app, then adds a
            page, an island and a typed RPC call.
          </li>
          <li>
            Building: <A href="/docs/routing">Routing &amp; pages</A> and{" "}
            <A href="/docs/cli">CLI &amp; environment</A>.
          </li>
          <li>
            Looking up a signature: the <A href="/docs/api">API reference</A>.
          </li>
        </ul>
      }
      toc={DOCS_TOC}
    >
      <h2 id="start">Start</h2>
      <p>
        <A href="/docs/getting-started">Get started</A> is the single on-ramp. It runs this
        repository’s app with the checked-in scripts, then adds a page, an island, a typed RPC
        call and a cache policy. There is no official create-r4 scaffolder; the repository is the
        example.
      </p>

      <h2 id="routing-cli">Routing and CLI</h2>
      <p>
        <A href="/docs/routing">Routing &amp; pages</A> covers <code>routes!</code>, Axum
        handlers, <code>Page</code>, layout props and generated views.{" "}
        <A href="/docs/cli">CLI &amp; environment</A> lists every command, the build and dev
        loops, <code>r4.toml</code> and environment variables.
      </p>

      <h2 id="reference">API reference</h2>
      <p>
        The <A href="/docs/api">API overview</A> groups the signatures. Start with{" "}
        <A href="/docs/api/app">App, pages &amp; cache</A> or{" "}
        <A href="/docs/api/rpc">Typed RPC &amp; access</A>; the{" "}
        <A href="/docs/api/renderer">Renderer &amp; HTTP</A> and{" "}
        <A href="/docs/api/assets">Assets &amp; transforms</A> references cover the rest.
      </p>

      <h2 id="migrate">Migration</h2>
      <p>
        The <A href="/migrate">migration guides</A> map concepts from Next.js, React Router 8,
        TanStack Start and Vite + React, including what does not carry over.
      </p>

      <Callout kind="warn" title="0.0.1-alpha.5">
        <p>
          r4 is alpha software and the API can change. Not shipped: React Server Components,
          partial prerendering, HMR, an app-level SSG pipeline, nested layouts and a client data
          router. See <A href="/faq">FAQ &amp; limits</A> and{" "}
          <A href="/roadmap">Roadmap &amp; status</A>.
        </p>
      </Callout>

      <p>
        <ArrowLink href="/docs/getting-started">Get started</ArrowLink>
      </p>
    </DocPage>
  );
}

const GETTING_STARTED_TOC: TocItem[] = [
  { id: "run", label: "Run it" },
  { id: "page", label: "Add a page" },
  { id: "island", label: "Add an island" },
  { id: "rpc", label: "Typed RPC and cache" },
  { id: "ai-prompt", label: "AI prompt" },
];

export function GettingStarted() {
  return (
    <DocPage
      path="/docs/getting-started"
      title="Get started"
      lede="Run the app in this repository, then add a page, an island and a typed RPC route. The commands are the checked-in package scripts."
      summary={
        <ul>
          <li>
            You need Node.js 26 or later, pnpm, and Rust with Cargo.
          </li>
          <li>
            Four commands build and start the reference app on port 3000.
          </li>
          <li>
            The examples use the same wiring as <code>app/src/app.rs</code>.
          </li>
        </ul>
      }
      toc={GETTING_STARTED_TOC}
    >
      <h2 id="run">Run it</h2>
      <p>From the repository root:</p>
      <CodeBlock
        lang="bash"
        title="Run the reference app"
        code={`pnpm install
pnpm build
pnpm build:app
pnpm start        # http://127.0.0.1:3000
`}
      />
      <p>
        <code>pnpm build</code> runs the view generator, typegen and the web build.{" "}
        <code>pnpm build:app</code> compiles the Rust binary, which <code>r4 build</code> does
        not do. <code>pnpm start</code> runs <code>r4 start --root app --port 3000</code>. For the
        rebuild loop use <code>pnpm dev</code> in place of <code>pnpm start</code>: it watches
        files, rebuilds and reloads the browser. It is not HMR, and it needs the build and binary
        above before its first start. Stop it before running the test suites.
      </p>
      <p>
        The app serves at <code>http://127.0.0.1:3000</code>. Try <code>/</code>,{" "}
        <code>/demo</code> (three islands) and <code>/docs</code>. A missing binary means{" "}
        <code>pnpm build:app</code> did not finish; run it again.
      </p>
      <p>
        <code>@r4pidjs/r4</code> comes from GitHub Packages. Add{" "}
        <code>{"//npm.pkg.github.com/:_authToken=${GITHUB_PKG_TOKEN}"}</code> to your user-level{" "}
        <code>~/.npmrc</code> and set <code>GITHUB_PKG_TOKEN</code> to a classic token with{" "}
        <code>repo</code> and <code>read:packages</code>. Keep Cargo output in the
        repository-level <code>target/</code>, never <code>app/target</code>.
      </p>
      <h3>What the build writes</h3>
      <ul>
        <li>
          <code>app/src/generated/views.rs</code> and <code>app/.r4/rpc.ts</code>: view handles and
          RPC types.
        </li>
        <li>
          <code>app/web/.generated/</code> and <code>app/web/bindings/</code>: the island registry
          and TypeScript bindings.
        </li>
        <li>
          <code>app/bundle.js</code>, <code>app/npm/</code> and{" "}
          <code>app/web/assets/manifest.json</code>: the server bundle, shared React modules and
          the asset manifest.
        </li>
        <li>
          <code>app/.r4/manifest.json</code>: the entry, bundle and asset paths that{" "}
          <code>r4 start</code> reads.
        </li>
      </ul>
      <p>
        <code>app/src/app.rs</code> holds prop structs, handlers, RPC and <code>routes!</code>.{" "}
        <code>app/web/pages</code> and <code>app/web/layouts</code> hold TSX,{" "}
        <code>app/web/islands</code> holds the interactive components, and{" "}
        <code>app/web/server.jsx</code> maps page names to components. <code>app/web/style.css</code>{" "}
        holds the site styles and <code>app/web/layouts/main.tsx</code> is the document shell.
        Generated files are not edited by hand. <code>app/</code> is the app root.
      </p>
      <p>
        More checked-in scripts: <code>pnpm build:views</code> regenerates{" "}
        <code>app/src/generated/views.rs</code>; <code>pnpm typecheck</code> runs{" "}
        <code>tsc --noEmit</code>; <code>pnpm test</code> runs the Node suites and{" "}
        <code>pnpm test:codegen</code> checks view and typegen drift. <code>pnpm test:vrt</code>{" "}
        runs the Playwright checks.
      </p>
      <p>
        Pages render to HTML in V8. Only <code>&lt;Island&gt;</code> regions load React in the
        browser, and native Axum routes such as <code>/api/health</code> answer JSON without
        entering V8. The <A href="/demo">live demo</A> exercises both. Read{" "}
        <A href="/features/ssr">React SSR in Rust</A> for the renderer’s lanes and streaming.
      </p>
      <p>
        Generated files are outputs, not sources. After changing a page, layout, island or RPC type,
        run <code>pnpm build</code>; after Rust changes, run <code>pnpm build:app</code>.{" "}
        <code>pnpm dev</code> runs the needed steps on save. See{" "}
        <A href="/architecture">Architecture</A> for the full request path.
      </p>

      <h2 id="page">Add a page</h2>
      <ol>
        <li>
          <p>
            Create <code>app/web/pages/notes.tsx</code>. The filename picks the Rust handle name;
            export the component and its <code>NotesProps</code> type.
          </p>
          <CodeBlock
            lang="tsx"
            title="app/web/pages/notes.tsx"
            code={`export type NotesProps = { heading: string };

export function Notes({ heading }: NotesProps) {
  return (
    <article>
      <h1>{heading}</h1>
      <p>Rendered by React inside V8.</p>
    </article>
  );
}
`}
          />
        </li>
        <li>
          <p>
            In <code>app/src/app.rs</code>, add the matching props struct and handler:
          </p>
          <CodeBlock
            lang="rust"
            title="app/src/app.rs"
            code={`#[derive(Serialize)]
pub struct NotesProps { pub heading: String }

async fn notes(State(state): State<AppState>, uri: Uri) -> Response {
  Page::new(
    NotesProps { heading: "Notes".to_owned() },
    layout_props(&state, "Notes", "A small note page.", "/notes"),
  )
  .send(&state, &uri)
  .await
}
`}
          />
        </li>
        <li>
          <p>
            Add <code>notes: get("/notes", pages::Notes, notes)</code> to <code>routes!</code>,
            import <code>Notes</code> and add <code>notes: Notes</code> to the <code>pages</code>{" "}
            map in <code>app/web/server.jsx</code>, then run <code>pnpm build:app</code> and open{" "}
            <code>/notes</code>. <code>pnpm build:views</code> creates <code>pages::Notes</code>{" "}
            after the file exists; <code>pnpm dev</code> regenerates on save.
          </p>
        </li>
      </ol>

      <h2 id="island">Add an island</h2>
      <ol>
        <li>
          <p>
            Create <code>app/web/islands/clicks.tsx</code> with a default export. The filename is
            the island name. A component that uses <code>useState</code> or an event handler must
            be an island.
          </p>
          <CodeBlock
            lang="tsx"
            title="app/web/islands/clicks.tsx"
            code={`import { useState } from "react";

export default function Clicks({ start = 0 }: { start?: number }) {
  const [count, setCount] = useState(start);
  return <button onClick={() => setCount(count + 1)}>Count: {count}</button>;
}
`}
          />
        </li>
        <li>
          <p>
            Import <code>Island</code> in the page and mark the region:
          </p>
          <CodeBlock
            lang="tsx"
            title="app/web/pages/notes.tsx"
            code={`import { Island } from "../island.jsx";

// inside Notes
<Island name="clicks" props={{ start: 0 }} />
`}
          />
        </li>
        <li>
          <p>
            Run <code>pnpm build</code> and reload. Props must be JSON-serializable. Only the marked
            region hydrates; a page with no island marker downloads no React.
          </p>
        </li>
      </ol>

      <h2 id="rpc">Typed RPC and cache</h2>
      <h3>Call a typed RPC</h3>
      <p>
        The greeting in <code>app/src/app.rs</code> is the template: input and output structs
        derive <code>TS</code>, and the function carries <code>#[rpc("bff.greet")]</code>.
      </p>
      <CodeBlock
        lang="rust"
        title="app/src/app.rs"
        code={`#[rpc("bff.greet")]
pub async fn greet(input: GreetInput) -> Result<GreetOutput, RpcError> {
  let name = input.name.trim();
  if name.is_empty() {
    return Err(RpcError::bad_request("name must not be empty"));
  }
  Ok(GreetOutput { message: format!("Hello, {name}, from typed RPC"), timestamp: unix_seconds() })
}
`}
      />
      <p>
        Add the generated route to <code>RpcRouter::new</code> and attach the router with{" "}
        <code>state.with_rpc(rpc_router())</code>. Run <code>pnpm build</code> (or{" "}
        <code>r4 typegen --root app</code>) to write <code>app/.r4/rpc.ts</code> and{" "}
        <code>app/web/bindings/</code>, then call it from an island:
      </p>
      <CodeBlock
        lang="ts"
        title="app/web/islands/clicks.tsx"
        code={`import { rpc } from "../rpc.js";

const result = await rpc.bff.greet({ name: "Ada" });
if (result.ok) setMessage(result.data.message);
else setError(result.error.message);
`}
      />
      <p>
        The client sends <code>POST /_rpc/bff.greet</code> and returns{" "}
        <code>{"{ ok: true, data } | { ok: false, error }"}</code>; handle both branches.{" "}
        <code>setMessage</code> and <code>setError</code> are your island state setters. Access is
        authenticated by default, so the demo’s <code>.anonymous()</code> is an explicit opt-out.
      </p>
      <h3>Cache a response</h3>
      <p>
        Responses default to <code>Cache-Control: no-store</code>. Opt in when every caller at the
        same path and query can share the response:
      </p>
      <CodeBlock
        lang="rust"
        title="app/src/app.rs"
        code={`Page::new(
  NotesProps { heading: "Notes".to_owned() },
  layout_props(&state, "Notes", "A small note page.", "/notes"),
)
.cache(Cache {
  control: Some("public, max-age=60, stale-while-revalidate=300".to_owned()),
  ..Cache::default()
})
.send(&state, &uri)
.await
`}
      />
      <p>
        <code>max-age</code> is the fresh window and <code>stale-while-revalidate</code> the
        stale window. Add <code>tag: Some("notes".to_owned())</code> to purge by tag. L1 is per
        process; Redis L2 is optional. Do not mark personalized or authenticated responses as
        public. Policy is set per response, not in <code>routes!</code>;{" "}
        <A href="/features/caching">ISR &amp; HTTP caching</A> explains keys, tags and validators.
      </p>
      <p>
        Next: <A href="/docs/routing">Routing &amp; pages</A> covers <code>routes!</code>,
        handlers, <code>Page</code>, generated views and the route manifest, including dynamic
        params and forms.
      </p>
      <h2 id="ai-prompt">Prompt for your coding agent</h2>
      <p>Copy this prompt into a coding agent with web and repo access.</p>
      <AgentPrompt
        prompt={guidePrompt(
          "/docs/getting-started",
          "Check Node.js 26+, pnpm and Rust/Cargo. From the repository root run pnpm install, pnpm build, pnpm build:app and pnpm start; verify http://127.0.0.1:3000/ and /demo. Then follow the guide to add the Notes page, the clicks island and the typed bff.greet route.",
        )}
      />
    </DocPage>
  );
}

const ROUTING_TOC: TocItem[] = [
  { id: "declare", label: "Declare routes" },
  { id: "handler", label: "Handlers, Page and layout" },
  { id: "views", label: "Generated views" },
  { id: "limits", label: "Limits" },
];

export function RoutingGuide() {
  return (
    <DocPage
      path="/docs/routing"
      title="Routing & pages"
      lede="Rust owns the route table and the response. TSX files are views rendered by name, not a filesystem router."
      summary={
        <ul>
          <li>
            <code>routes!</code> declares page routes and records the route manifest.
          </li>
          <li>
            A handler calls <code>Page::new(pageProps, layoutProps).send(&amp;state, &amp;uri)</code>{" "}
            to render React to HTML.
          </li>
          <li>
            Filenames under <code>web/pages</code> and <code>web/layouts</code> generate the Rust
            props impls and handles.
          </li>
        </ul>
      }
      toc={ROUTING_TOC}
    >
      <h2 id="declare">Declare routes</h2>
      <p>
        Page routes live in <code>app/src/app.rs</code> and are declared with <code>routes!</code>.
        Each entry names a local id, an HTTP method, an Axum path, an optional page handle and a
        handler. A handler-only entry such as <code>get("/api/hello", hello)</code> has no page.
      </p>
      <CodeBlock
        lang="rust"
        title="app/src/app.rs"
        code={`let routes = routes! {
  home: get("/", pages::Home, home),
  post: get("/posts/{slug}", pages::Post, show_post),
  new_post: post("/posts", create_post),
};

async fn show_post(
  State(state): State<AppState>,
  Path(slug): Path<String>,
  uri: Uri,
) -> Response {
  let title = format!("Post {slug}");
  let path = format!("/posts/{slug}");
  Page::new(PostProps { slug }, layout_props(&state, title, "A post.", path))
    .send(&state, &uri)
    .await
}
`}
      />
      <p>
        <code>routes!</code> expands to ordinary Axum route registrations plus one{" "}
        <code>RouteEntry</code> per declaration. Attach both: give the state{" "}
        <code>state.with_route_manifest(routes.manifest())</code> and add{" "}
        <code>.routes(routes)</code> to the Axum router. Routes added with <code>.route(...)</code>{" "}
        keep working but do not appear in the manifest.
      </p>
      <p>
        The manifest is served at <code>/routes.json</code>. Its entries have five fields:{" "}
        <code>id</code>, <code>path</code>, <code>methods</code>, <code>page</code> and{" "}
        <code>params</code>. The client router fetches it once, intercepts{" "}
        <code>&lt;a data-r4-link&gt;</code>, swaps <code>[data-r4-root]</code>, updates the title
        and history, then hydrates the new islands. <code>A</code>, <code>ArrowLink</code> and{" "}
        <code>ButtonLink</code> set <code>data-r4-link</code>; unmarked links and POST forms stay
        normal browser navigations.
      </p>

      <h2 id="handler">Handlers, Page and layout props</h2>
      <p>
        A page handler is an Axum handler that returns <code>Response</code>.{" "}
        <code>Page::new(pageProps, layoutProps)</code> requires a <code>PageProps</code> type and
        a <code>LayoutProps</code> type, both generated from the TSX filenames below. Both values
        serialize with serde and become the props of the page and layout inside V8.{" "}
        <code>layout_props(&amp;state, title, description, path)</code> is this repo’s helper for
        the <code>MainProps</code> layout; any layout props value works.
      </p>
      <p>
        Chain <code>.status(StatusCode::NOT_FOUND)</code>, <code>.cache(Cache::no_store())</code>,
        {" "}<code>.header(...)</code>, <code>.headers(...)</code> or <code>.cookie(...)</code>{" "}
        before <code>.send(&amp;state, &amp;uri)</code>. <code>Page::fragment(pageProps)</code>{" "}
        omits the layout and renders only the page; it is not a data loader. One layout per page
        is the rule, with no nested layout tree: the page renders inside its single layout as{" "}
        <code>&lt;Layout ...&gt;&lt;Page .../&gt;&lt;/Layout&gt;</code>.
      </p>
      <p>
        Path parameters use Axum brace syntax and the <code>Path</code> extractor; the manifest
        records the same names in <code>params</code>. Forms are ordinary Axum{" "}
        <code>Form</code> handlers that return any response, for example{" "}
        <code>Redirect::to(...)</code>. The client router only intercepts a{" "}
        <code>form[data-r4-form]</code> with method GET.
      </p>

      <h2 id="views">Generated views</h2>
      <p>
        Filenames under <code>web/pages</code> and <code>web/layouts</code> become Rust
        definitions. <code>home.tsx</code> produces <code>HomeProps</code> and a{" "}
        <code>pages::Home</code> handle; <code>not-found.tsx</code> becomes{" "}
        <code>NotFoundProps</code> with <code>NAME = "not-found"</code> and{" "}
        <code>pages::NotFound</code>. <code>main.tsx</code> produces a <code>LayoutProps</code>{" "}
        impl for <code>MainProps</code> named <code>"main"</code>, not a handle. Kebab-case
        filenames become PascalCase Rust names.
      </p>
      <p>
        <code>app.rs</code> includes the generated file. Run <code>r4 views --root app</code> (or{" "}
        <code>pnpm build:views</code>) after adding or renaming a page; <code>r4 build</code> also
        regenerates it. <code>--check</code> compares without writing. The generator reads
        filenames only, not TypeScript, so keep the TSX props type and the Rust struct in step
        yourself.
      </p>

      <h2 id="limits">Limits</h2>
      <ul>
        <li>
          Paths and methods live in Rust. A filename does not create a URL, and renaming it
          without changing <code>routes!</code> does not move the page.
        </li>
        <li>
          There is no route-level cache configuration. Set policy per response with{" "}
          <code>Page::cache</code> or a <code>Cache-Control</code> header.
        </li>
        <li>
          There is no client data router, loader or action layer. Rust handlers return complete
          HTTP responses and forms are Axum handlers.
        </li>
      </ul>
      <p>
        Next: <A href="/docs/cli">CLI &amp; environment</A> for <code>r4 views</code>,{" "}
        <code>r4 build</code> and the scripts behind them.
      </p>
    </DocPage>
  );
}

const CLI_TOC: TocItem[] = [
  { id: "commands", label: "Commands" },
  { id: "build", label: "Build and start" },
  { id: "dev", label: "Dev loop" },
  { id: "env", label: "Environment" },
  { id: "ai-prompt", label: "AI prompt" },
];

export function CliReference() {
  return (
    <DocPage
      path="/docs/cli"
      title="CLI & environment"
      lede="@r4pidjs/r4 0.0.1-alpha.5 is the Node 26 build and supervision CLI. It generates files, starts the Rust binary and runs the dev loop; it is not in the HTTP request path."
      summary={
        <ul>
          <li>
            <code>r4 build</code> writes typegen output, views, the web bundle and{" "}
            <code>.r4/manifest.json</code>. It does not compile Rust.
          </li>
          <li>
            <code>r4 start</code> runs the existing binary from that manifest. <code>r4 dev</code>{" "}
            watches, rebuilds and reloads.
          </li>
          <li>
            <code>--root</code> defaults to the current directory, <code>--out</code> to{" "}
            <code>&lt;root&gt;/.r4</code>, and <code>--assets</code> is relative to the root.
          </li>
        </ul>
      }
      toc={CLI_TOC}
    >
      <h2 id="commands">Commands</h2>
      <Table label="r4 CLI commands and options">
        <thead>
          <tr>
            <th scope="col">Command</th>
            <th scope="col">What it does</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>r4 build [--root &lt;dir&gt;] [--assets &lt;dir&gt;] [--out &lt;dir&gt;]</code>
            </td>
            <td>
              Typegen, views, islands, web build, then <code>&lt;out&gt;/manifest.json</code>. It
              does not compile Rust.
            </td>
          </tr>
          <tr>
            <td>
              <code>r4 start [--root &lt;dir&gt;] [--out &lt;dir&gt;] [--port &lt;port&gt;]</code>
            </td>
            <td>
              Reads the manifest and runs the app binary in the foreground with the app root as
              cwd.
            </td>
          </tr>
          <tr>
            <td>
              <code>r4 dev [--root &lt;dir&gt;] [--port &lt;port&gt;]</code>
            </td>
            <td>
              Supervises the existing binary: watch, rebuild, restart, reload. No <code>--out</code>{" "}
              flag.
            </td>
          </tr>
          <tr>
            <td>
              <code>r4 typegen [--root &lt;dir&gt;] [--check]</code>
            </td>
            <td>
              Runs app-linked typegen; writes <code>.r4/rpc.ts</code> and{" "}
              <code>web/bindings</code>. <code>--check</code> compares without writing.
            </td>
          </tr>
          <tr>
            <td>
              <code>r4 views [--root &lt;dir&gt;] [--check]</code>
            </td>
            <td>
              Writes <code>src/generated/views.rs</code> from pages and layouts.{" "}
              <code>--check</code> compares without writing.
            </td>
          </tr>
        </tbody>
      </Table>
      <p>
        The repository scripts wrap these: <code>pnpm build</code> runs{" "}
        <code>pnpm build:views</code> before <code>r4 build --root app</code>;{" "}
        <code>pnpm start</code> and <code>pnpm dev</code> pass{" "}
        <code>--root app --port 3000</code>. <code>pnpm build:app</code> compiles the Rust binary.
      </p>

      <h2 id="build">Build and start</h2>
      <p>
        <code>r4 build</code> requires <code>src/app.rs</code> or <code>r4.toml</code>. It runs
        typegen (the app-linked <code>cargo run --bin typegen</code>, or{" "}
        <code>R4_TYPEGEN_BIN</code> / <code>[app] typegen</code>), views, the island registry and{" "}
        <code>web/build.mjs</code>, then writes <code>&lt;out&gt;/manifest.json</code>. It does not
        compile Rust. On a fresh checkout typegen needs <code>views.rs</code>; <code>pnpm build</code>{" "}
        runs <code>pnpm build:views</code> first. <code>R4_ASSET_BUILD</code> or{" "}
        <code>[build] script</code> overrides the web build.
      </p>
      <p>
        <code>r4 start</code> reads the manifest, requires <code>kind: "app"</code>, checks the
        recorded bundle and asset directory, and runs the binary from the app root in the foreground.
        It sets <code>R4_BUNDLE_PATH</code>, <code>R4_ASSET_DIR</code>,{" "}
        <code>R4_ASSET_MANIFEST</code> and <code>PORT</code>. Binary lookup is{" "}
        <code>R4_APP_BIN</code>, <code>[app] bin</code>, <code>manifest.binary</code>, then the
        Cargo package name or <code>app</code> under <code>target/release</code> or{" "}
        <code>target/debug</code>. The default port is 3002; this repository passes 3000.
      </p>

      <h2 id="dev">Dev loop</h2>
      <p>
        <code>r4 dev</code> requires an existing build and binary; it does not build before the
        first start. It runs the binary with <code>R4_DEV=1</code>, waits for{" "}
        <code>/healthz</code>, then watches <code>src/</code> and <code>web/</code>. Rust changes
        rerun typegen, views and the Cargo build; page and layout changes rerun views and the Cargo
        build. Both restart and reload. Island changes rebuild the web bundle and reload; server web
        files rebuild and restart; other web files reload.
      </p>
      <p>
        After a rebuild, the supervisor posts <code>/__r4/reload</code> and the browser does a full{" "}
        <code> location.reload()</code>. This is not HMR: island state is lost. A failed build
        keeps the last good server and shows an error overlay.
      </p>

      <h2 id="env">Environment</h2>
      <p>
        This repository uses no <code>r4.toml</code>. An app root needs <code>src/app.rs</code> or{" "}
        <code>r4.toml</code>; optional keys are <code>[app] entry</code>, <code>web</code>,{" "}
        <code>bundle</code>, <code>assets</code>, <code>bin</code>, <code>build-bin</code>,{" "}
        <code>typegen</code> and <code>[build] script</code>.
      </p>
      <Table label="Environment variables read by the app and CLI">
        <thead>
          <tr>
            <th scope="col">Variable</th>
            <th scope="col">Read by</th>
            <th scope="col">Behavior</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>PORT</code>
            </td>
            <td>app binary; CLI</td>
            <td>
              App default 3002; CLI uses <code>--port</code>, else <code>PORT</code>, else 3002.
              This repo passes 3000.
            </td>
          </tr>
          <tr>
            <td>
              <code>HOST</code>
            </td>
            <td>app binary</td>
            <td>
              IP literal to bind; default <code>127.0.0.1</code>. Hostnames are rejected.
            </td>
          </tr>
          <tr>
            <td>
              <code>R4_DEV</code>
            </td>
            <td>app binary</td>
            <td>
              The supervisor sets <code>1</code>; only that value enables dev mode. Never set it in
              production.
            </td>
          </tr>
          <tr>
            <td>
              <code>R4_RENDER_WORKERS</code>
            </td>
            <td>app binary</td>
            <td>Positive V8 worker count; zero or invalid falls back to the default.</td>
          </tr>
          <tr>
            <td>
              <code>R4_BUNDLE_PATH</code>
            </td>
            <td>app binary</td>
            <td>
              Server bundle; default <code>bundle.js</code> in cwd. <code>r4 start</code> sets it.
            </td>
          </tr>
          <tr>
            <td>
              <code>R4_ASSET_DIR</code>
            </td>
            <td>app binary</td>
            <td>
              Asset directory; default <code>web/assets</code>. <code>r4 start</code> sets it.
            </td>
          </tr>
          <tr>
            <td>
              <code>R4_ASSET_MANIFEST</code>
            </td>
            <td>app binary</td>
            <td>
              Asset manifest; defaults to <code>manifest.json</code> inside <code>R4_ASSET_DIR</code>.
            </td>
          </tr>
          <tr>
            <td>
              <code>R4_SNAPSHOT</code>
            </td>
            <td>V8 renderer</td>
            <td>
              Optional startup snapshot path; if set it must exist. Otherwise <code>snapshot.bin</code>{" "}
              beside the executable is used if present.
            </td>
          </tr>
          <tr>
            <td>
              <code>R4_APP_BIN</code>
            </td>
            <td>CLI</td>
            <td>
              App binary override for start and dev; must exist.
            </td>
          </tr>
          <tr>
            <td>
              <code>R4_TYPEGEN_BIN</code>
            </td>
            <td>CLI</td>
            <td>
              Typegen binary override; must exist.
            </td>
          </tr>
        </tbody>
      </Table>
      <p>
        Escape hatches: <code>R4_ASSET_BUILD</code>, <code>R4_VIEWS_BIN</code>,{" "}
        <code>R4_CARGO</code>, <code>R4_SUPERVISOR_MODULE</code>. If <code>r4 build</code> reports a
        missing app root, pass <code>--root app</code> from the repository root. If the manifest or
        binary is missing, run <code>pnpm build</code> and <code>pnpm build:app</code>.{" "}
        <code>pnpm test:codegen</code> catches stale views and typegen.
      </p>
      <p>
        Next: the <A href="/docs/api">API overview</A> groups the signatures behind these
        commands.
      </p>
      <h2 id="ai-prompt">Prompt for your coding agent</h2>
      <p>Copy this prompt into a coding agent with web and repo access.</p>
      <AgentPrompt
        prompt={guidePrompt(
          "/docs/cli",
          "Check Node.js 26+, pnpm and Rust/Cargo. From the repository root run pnpm install, pnpm build and pnpm build:app; start pnpm dev and check http://127.0.0.1:3000/healthz. Do not change the lockfile or run tests while dev is running.",
        )}
      />
    </DocPage>
  );
}
