use std::fmt::Write as _;
use std::path::PathBuf;
use std::sync::OnceLock;
use std::time::{Instant, SystemTime, UNIX_EPOCH};

use axum::body::Body;
use axum::extract::{Path, Query, State};
use axum::http::{header, HeaderMap, StatusCode, Uri};
use axum::response::Response;
use axum::routing::{get, post};
use axum::Router;
use serde::{Deserialize, Serialize};

use r4::app::routes::{routes, RouteEntry, RouteManifest, RoutesExt};
use r4::app::rpc::{rpc, RpcError, RpcRouter};
use r4::app::{
  app_with_state_and, islands_url, router_url, routes_url, AppState, AssetServer, Cache, CspPolicy,
  Page,
};
use ts_rs::TS;

include!("generated/views.rs");

static STARTED_AT: OnceLock<Instant> = OnceLock::new();
static IMPORT_MAP: OnceLock<String> = OnceLock::new();
static STYLESHEETS: OnceLock<Vec<String>> = OnceLock::new();

/* Browser source is allowlisted. Server-only modules, the server bundle, the
 * build script and cargo files must never appear in the import map or under
 * /__assets. Keep these in sync with what islands actually import. */
const PUBLIC_ASSETS: &[&str] = &[
  "web/islands/",
  "web/island.tsx",
  "web/rpc.ts",
  "web/bindings/",
  "web/.generated/",
  ".r4/rpc.ts",
  "npm/",
  "web/style.css",
];

const HOME_CACHE: &str = "public, max-age=120, stale-while-revalidate=300";
const CONTENT_CACHE: &str = "public, max-age=300, stale-while-revalidate=600";

#[derive(Clone, Copy)]
struct PageMeta {
  id: &'static str,
  path: &'static str,
  title: &'static str,
  description: &'static str,
}

const HOME_META: PageMeta = PageMeta {
  id: "home",
  path: "/",
  title: "r4 — Rust SSR for React 19",
  description:
    "r4 is a full-stack Rust SSR runtime for React 19: Axum owns HTTP, in-process V8 renders React, only islands hydrate, and ISR and typed RPC are built in.",
};

const DEMO_META: PageMeta = PageMeta {
  id: "demo",
  path: "/demo",
  title: "Live demo — r4",
  description:
    "A live r4 demo: a hydrated React counter, a typed RPC greeting, and a native Axum API panel on one page. The rest of the site loads no React.",
};

const STREAM_META: PageMeta = PageMeta {
  id: "stream",
  path: "/stream",
  title: "Stream — r4",
  description: "A live React streaming demo rendered through r4's in-process V8 renderer.",
};

const NOT_FOUND_META: PageMeta = PageMeta {
  id: "not-found",
  path: "/missing",
  title: "Page not found — r4",
  description:
    "The requested path is not in the r4 route manifest. Browse the docs or go back home.",
};

const CONTENT_PAGES: &[PageMeta] = &[
  PageMeta {
    id: "features",
    path: "/features",
    title: "Features — r4",
    description:
      "What r4 ships today: in-process React 19 SSR, strict islands, ISR, typed RPC, a Rust asset pipeline and secure HTTP delivery.",
  },
  PageMeta {
    id: "feature_ssr",
    path: "/features/ssr",
    title: "React SSR in Rust — r4",
    description:
      "How r4 renders React 19 inside in-process V8 isolate lanes with bounded queues, deadlines, streaming and watchdog recovery.",
  },
  PageMeta {
    id: "feature_islands",
    path: "/features/islands",
    title: "Islands and HTML navigation — r4",
    description:
      "Strict islands, lazy hydration and the HTML-first r4 client router — no React download on pages that do not need it.",
  },
  PageMeta {
    id: "feature_caching",
    path: "/features/caching",
    title: "ISR and HTTP caching — r4",
    description:
      "HTTP-native ISR: Cache-Control opt-in, memory L1 and Redis L2, stale-while-revalidate, single-flight refresh and strong ETags.",
  },
  PageMeta {
    id: "feature_rpc",
    path: "/features/rpc",
    title: "Typed RPC and sessions — r4",
    description:
      "Typed RPC from Rust to TypeScript with #[rpc], ts-rs bindings, a generated client, fail-closed access and sessions with CSRF.",
  },
  PageMeta {
    id: "feature_assets",
    path: "/features/assets",
    title: "Assets and build — r4",
    description:
      "The r4 asset pipeline: Oxc, Lightning CSS, Rolldown, in-process transforms, import maps and fingerprinted ESM without Vite.",
  },
  PageMeta {
    id: "feature_delivery",
    path: "/features/delivery",
    title: "HTTP delivery and operations — r4",
    description:
      "103 Early Hints, merged Link headers, compression, strong ETags, hash CSP, security headers, limits and observability in r4.",
  },
  PageMeta {
    id: "docs",
    path: "/docs",
    title: "Documentation — r4",
    description:
      "Documentation for r4: get started, routing, CLI, API reference, feature deep dives, architecture and migration guides.",
  },
  PageMeta {
    id: "docs_getting_started",
    path: "/docs/getting-started",
    title: "Get started — r4",
    description:
      "Run the r4 site locally, understand the app root, and build a first page, island, typed RPC and cache policy.",
  },
  PageMeta {
    id: "docs_routing",
    path: "/docs/routing",
    title: "Routing and pages — r4",
    description:
      "How r4 routing works: routes!, Axum handlers, typed page props, one layout per page, generated handles and the HTML route manifest.",
  },
  PageMeta {
    id: "docs_cli",
    path: "/docs/cli",
    title: "CLI and environment — r4",
    description:
      "r4 CLI reference: build, start, dev, typegen and views, project layout, manifests, environment variables and troubleshooting.",
  },
  PageMeta {
    id: "docs_api",
    path: "/docs/api",
    title: "API reference — r4",
    description:
      "Source-checked r4 alpha.5 reference for AppState, Page, Cache, RPC, V8Renderer, EarlyHints, AssetServer and transforms.",
  },
  PageMeta {
    id: "api_app",
    path: "/docs/api/app",
    title: "App, pages and cache — r4 API",
    description:
      "Reference for r4 app state, routes!, RouteManifest, Page, Cache and the app_with_state_and router.",
  },
  PageMeta {
    id: "api_rpc",
    path: "/docs/api/rpc",
    title: "Typed RPC and access — r4 API",
    description:
      "Reference for #[rpc], RpcRouter, RpcAccess, RpcAuth, RpcError, sessions, CSRF and generated TypeScript clients in r4.",
  },
  PageMeta {
    id: "api_renderer",
    path: "/docs/api/renderer",
    title: "Renderer and HTTP — r4 API",
    description:
      "Reference for r4's V8Renderer options, streaming, EarlyHints, CspPolicy, HTTP layers, health and metrics.",
  },
  PageMeta {
    id: "api_assets",
    path: "/docs/api/assets",
    title: "Assets and transforms — r4 API",
    description:
      "Reference for r4's AssetServer, public path allowlists, import maps, transforms and browser island build helpers.",
  },
  PageMeta {
    id: "migrate",
    path: "/migrate",
    title: "Migration guides — r4",
    description:
      "Considering r4? Compare migration paths from Next.js, React Router 8, TanStack Start and Vite + React, with an honest sequence.",
  },
  PageMeta {
    id: "migrate_nextjs",
    path: "/migrate/nextjs",
    title: "Migrate from Next.js — r4",
    description:
      "A candid Next.js App Router to r4 migration guide: what maps, what does not, and when to stay on Next.js.",
  },
  PageMeta {
    id: "migrate_react_router",
    path: "/migrate/react-router",
    title: "Migrate from React Router 8 — r4",
    description:
      "Move from React Router 8 framework mode to r4: loaders, actions, route modules, headers and hydration mapped honestly.",
  },
  PageMeta {
    id: "migrate_tanstack",
    path: "/migrate/tanstack-start",
    title: "Migrate from TanStack Start — r4",
    description:
      "A TanStack Start to r4 guide: loaders, createServerFn, validators and selective SSR mapped to Rust handlers, typed RPC and islands.",
  },
  PageMeta {
    id: "migrate_vite",
    path: "/migrate/vite-react",
    title: "Migrate from Vite + React — r4",
    description:
      "Migrate a Vite + React SPA to r4's HTML-first islands architecture: routing, data fetching, assets and the dev loop.",
  },
  PageMeta {
    id: "why",
    path: "/why",
    title: "Why r4 — Rust SSR for React 19",
    description:
      "Why r4 exists: Rust-owned HTTP, in-process React SSR, strict islands, HTTP-native ISR and typed RPC — with honest tradeoffs.",
  },
  PageMeta {
    id: "philosophy",
    path: "/philosophy",
    title: "Design philosophy — r4",
    description:
      "r4's design rules: standard HTTP and web primitives first, framework magic opt-in, narrow, explainable and removable.",
  },
  PageMeta {
    id: "architecture",
    path: "/architecture",
    title: "Architecture — r4",
    description:
      "Follow one r4 request from TCP connection and 103 Early Hints through Axum, ISR, a V8 isolate lane, HTML egress and island hydration.",
  },
  PageMeta {
    id: "benchmarks",
    path: "/benchmarks",
    title: "Benchmarks — r4",
    description:
      "r4 benchmark evidence with method and limits: equivalent-app SSR results and this app's alpha.2 to alpha.5 performance history.",
  },
  PageMeta {
    id: "compare",
    path: "/compare",
    title: "Compare r4 — r4",
    description:
      "A capability map of r4 against Next.js, React Router 8, TanStack Start, Remix 3 and Astro. Different architectures, not a verdict.",
  },
  PageMeta {
    id: "faq",
    path: "/faq",
    title: "FAQ and limits — r4",
    description:
      "Straight answers about r4: alpha status, Node usage, RSC, SSG, HMR, caching, security, deployment and the missing pieces.",
  },
  PageMeta {
    id: "roadmap",
    path: "/roadmap",
    title: "Roadmap and status — r4",
    description:
      "What r4 ships today, what is partial or experimental, what is proposed next, and what is deliberately out of scope.",
  },
  PageMeta {
    id: "about",
    path: "/about",
    title: "About this site — r4",
    description:
      "About this r4 introduction site: what it is, how it runs on r4, the evidence behind it and the colophon.",
  },
];

fn page_meta(path: &str) -> Option<&'static PageMeta> {
  CONTENT_PAGES.iter().find(|meta| meta.path == path)
}

#[derive(Serialize)]
pub struct HomeProps {}

#[derive(Serialize)]
pub struct DemoProps {}

#[derive(Serialize)]
pub struct ContentProps {
  pub path: String,
}

#[derive(Serialize)]
pub struct NotFoundProps {
  pub path: String,
}

#[derive(Serialize)]
pub struct MainProps {
  pub dev: bool,
  #[serde(rename = "importMap")]
  pub import_map: String,
  pub router: String,
  pub routes: String,
  pub islands: String,
  pub stylesheets: Vec<String>,
  pub title: String,
  pub description: String,
  pub path: String,
}

/* Prefer the crate directory during development. Containers have no source
 * tree at the build path, so fall back to the working directory copied into
 * the image. */
fn app_root() -> PathBuf {
  let manifest = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
  let candidates = [manifest, PathBuf::from(".")];

  for candidate in candidates {
    if candidate.join("web/pages").is_dir() && candidate.join("web/layouts").is_dir() {
      return candidate;
    }
  }

  PathBuf::from(".")
}

/* The import map compiles every published asset under the app root, so build
 * it once. Unpublished server-only modules stay out of the payload. */
fn shared_import_map(assets: &AssetServer) -> String {
  IMPORT_MAP
    .get_or_init(|| assets.import_map("/__assets"))
    .clone()
}

/* alpha.3 opens every candidate file when stylesheets() walks the app root.
 * The stylesheet URLs only change with a new build, so resolve them once. */
fn shared_stylesheets(assets: &AssetServer) -> Vec<String> {
  STYLESHEETS
    .get_or_init(|| assets.stylesheets("/__assets"))
    .clone()
}

fn asset_server(state: &AppState) -> AssetServer {
  AssetServer::from_public_paths(app_root(), PUBLIC_ASSETS).with_dev(state.dev())
}

fn layout_props(
  state: &AppState,
  title: impl Into<String>,
  description: impl Into<String>,
  path: impl Into<String>,
) -> MainProps {
  let assets = asset_server(state);
  let dev = state.dev();

  MainProps {
    dev,
    import_map: shared_import_map(&assets),
    router: router_url(dev),
    routes: routes_url(state),
    islands: islands_url(&assets),
    stylesheets: shared_stylesheets(&assets),
    title: title.into(),
    description: description.into(),
    path: path.into(),
  }
}

async fn home(State(state): State<AppState>, uri: Uri) -> Response {
  Page::new(
    HomeProps {},
    layout_props(
      &state,
      HOME_META.title,
      HOME_META.description,
      HOME_META.path,
    ),
  )
  .cache(Cache {
    control: Some(HOME_CACHE.to_owned()),
    ..Cache::default()
  })
  .send(&state, &uri)
  .await
}

async fn demo(State(state): State<AppState>, uri: Uri) -> Response {
  Page::new(
    DemoProps {},
    layout_props(
      &state,
      DEMO_META.title,
      DEMO_META.description,
      DEMO_META.path,
    ),
  )
  .cache(Cache {
    control: Some(CONTENT_CACHE.to_owned()),
    ..Cache::default()
  })
  .send(&state, &uri)
  .await
}

async fn content(State(state): State<AppState>, uri: Uri) -> Response {
  let Some(meta) = page_meta(uri.path()) else {
    return not_found(State(state), uri).await;
  };

  Page::new(
    ContentProps {
      path: meta.path.to_owned(),
    },
    layout_props(&state, meta.title, meta.description, meta.path),
  )
  .cache(Cache {
    control: Some(CONTENT_CACHE.to_owned()),
    tag: Some("content".to_owned()),
  })
  .send(&state, &uri)
  .await
}

/* React streaming: the V8 bundle renders a document with Suspense and emits
chunks through op_emit_chunk while Axum forwards them. */
async fn stream(State(state): State<AppState>, uri: Uri) -> Response {
  state.stream_page(&uri).await
}

/* Brand assets are embedded in the binary, so serving them never touches the
renderer. The SVGs under app/static are the source; scripts/brand.mjs renders
the raster icons from them. */
const FAVICON: &[u8] = include_bytes!("../static/favicon.ico");
const APPLE_TOUCH_ICON: &[u8] = include_bytes!("../static/apple-touch-icon.png");
/* The official r4 mark is the r4pidjs GitHub organization avatar, kept as the
 * untouched 460x460 PNG. favicon.ico and the touch icon are rendered from it
 * by scripts/brand.mjs; do not redraw the mark. */
const R4_LOGO_PNG: &[u8] = include_bytes!("../static/r4-logo.png");
const THEME_JS: &[u8] = include_bytes!("../static/theme.js");

fn static_response(bytes: &'static [u8], content_type: &'static str) -> Response {
  Response::builder()
    .status(StatusCode::OK)
    .header(header::CONTENT_TYPE, content_type)
    .header(header::CACHE_CONTROL, "public, max-age=86400")
    .body(Body::from(bytes))
    .expect("valid static asset response")
}

async fn favicon() -> Response {
  static_response(FAVICON, "image/x-icon")
}

async fn apple_touch_icon() -> Response {
  static_response(APPLE_TOUCH_ICON, "image/png")
}

async fn r4_logo() -> Response {
  static_response(R4_LOGO_PNG, "image/png")
}

async fn theme_js() -> Response {
  static_response(THEME_JS, "text/javascript; charset=utf-8")
}

async fn not_found(State(state): State<AppState>, uri: Uri) -> Response {
  Page::new(
    NotFoundProps {
      path: uri.path().to_owned(),
    },
    layout_props(
      &state,
      NOT_FOUND_META.title,
      NOT_FOUND_META.description,
      uri.path(),
    ),
  )
  .status(StatusCode::NOT_FOUND)
  .cache(Cache::no_store())
  .send(&state, &uri)
  .await
}

/* Native BFF routes. They run beside the SSR cell, share its state, and never
reach the renderer. */

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Health {
  status: &'static str,
  version: &'static str,
  uptime_seconds: u64,
  timestamp: u64,
}

async fn health() -> axum::Json<Health> {
  axum::Json(Health {
    status: "ok",
    version: env!("CARGO_PKG_VERSION"),
    uptime_seconds: STARTED_AT
      .get()
      .map(Instant::elapsed)
      .unwrap_or_default()
      .as_secs(),
    timestamp: unix_seconds(),
  })
}

#[derive(Serialize)]
struct RendererStats {
  renders: usize,
  recycles: usize,
  rejected: usize,
  respawns: usize,
}

#[derive(Serialize)]
struct CacheStats {
  hits: usize,
  misses: usize,
  stale: usize,
  refreshes: usize,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Metrics {
  renderer: RendererStats,
  cache: CacheStats,
}

async fn metrics(State(state): State<AppState>) -> axum::Json<Metrics> {
  let renderer = state.renderer().metrics();
  let cache = state.cache().metrics();

  axum::Json(Metrics {
    renderer: RendererStats {
      renders: renderer.renders,
      recycles: renderer.recycles,
      rejected: renderer.rejected,
      respawns: renderer.respawns,
    },
    cache: CacheStats {
      hits: cache.hits,
      misses: cache.misses,
      stale: cache.stale,
      refreshes: cache.refreshes,
    },
  })
}

#[derive(Deserialize)]
struct HelloQuery {
  name: Option<String>,
}

async fn hello(Query(query): Query<HelloQuery>) -> String {
  match query
    .name
    .as_deref()
    .map(str::trim)
    .filter(|name| !name.is_empty())
  {
    Some(name) => format!("Hello, {name}, from native Axum"),
    None => "Hello from native Axum".to_owned(),
  }
}

#[derive(Deserialize)]
struct EchoRequest {
  message: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct EchoResponse {
  message: String,
  length: usize,
  received_at: u64,
}

#[derive(Serialize)]
struct ApiError {
  error: ApiErrorBody,
}

#[derive(Serialize)]
struct ApiErrorBody {
  code: &'static str,
  message: String,
}

async fn echo(
  axum::Json(request): axum::Json<EchoRequest>,
) -> Result<axum::Json<EchoResponse>, (StatusCode, axum::Json<ApiError>)> {
  let message = request.message.trim().to_owned();

  if message.is_empty() {
    return Err((
      StatusCode::UNPROCESSABLE_ENTITY,
      axum::Json(ApiError {
        error: ApiErrorBody {
          code: "empty_message",
          message: "message must not be empty".to_owned(),
        },
      }),
    ));
  }

  Ok(axum::Json(EchoResponse {
    length: message.chars().count(),
    message,
    received_at: unix_seconds(),
  }))
}

fn unix_seconds() -> u64 {
  SystemTime::now()
    .duration_since(UNIX_EPOCH)
    .map(|elapsed| elapsed.as_secs())
    .unwrap_or_default()
}

/* Crawlers and agents get their own small representations built from the same
page metadata that feeds the router and manifest. */

fn request_origin(headers: &HeaderMap) -> String {
  let forwarded_host = headers
    .get("x-forwarded-host")
    .and_then(|value| value.to_str().ok())
    .and_then(|value| value.split(',').next())
    .map(str::trim)
    .filter(|value| is_valid_host(value));
  let host = forwarded_host
    .or_else(|| {
      headers
        .get(header::HOST)
        .and_then(|value| value.to_str().ok())
        .map(str::trim)
        .filter(|value| is_valid_host(value))
    })
    .unwrap_or("127.0.0.1:3000");
  let forwarded_proto = headers
    .get("x-forwarded-proto")
    .and_then(|value| value.to_str().ok())
    .and_then(|value| value.split(',').next())
    .map(str::trim)
    .filter(|value| *value == "http" || *value == "https");
  let proto = forwarded_proto.unwrap_or_else(|| {
    if host.starts_with("127.0.0.1") || host.starts_with("localhost") || host.starts_with("[::1]") {
      "http"
    } else {
      "https"
    }
  });

  format!("{proto}://{host}")
}

fn is_valid_host(value: &str) -> bool {
  !value.is_empty()
    && value.len() <= 255
    && value
      .bytes()
      .all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'.' | b'-' | b':' | b'[' | b']'))
}

fn text_response(body: String, content_type: &'static str) -> Response {
  Response::builder()
    .status(StatusCode::OK)
    .header(header::CONTENT_TYPE, content_type)
    .header(
      header::CACHE_CONTROL,
      "public, max-age=3600, stale-while-revalidate=3600",
    )
    .body(Body::from(body))
    .expect("valid text response")
}

async fn sitemap(headers: HeaderMap) -> Response {
  let origin = request_origin(&headers);
  let mut xml = String::from(
    "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n",
  );

  for path in ["/", DEMO_META.path, STREAM_META.path]
    .into_iter()
    .chain(CONTENT_PAGES.iter().map(|meta| meta.path))
  {
    let _ = writeln!(xml, "  <url><loc>{origin}{path}</loc></url>");
  }

  xml.push_str("</urlset>\n");
  text_response(xml, "application/xml; charset=utf-8")
}

async fn robots(headers: HeaderMap) -> Response {
  let origin = request_origin(&headers);
  let body = format!("User-agent: *\nAllow: /\n\nSitemap: {origin}/sitemap.xml\n");

  text_response(body, "text/plain; charset=utf-8")
}

fn build_llms(origin: &str) -> String {
  let mut out = String::new();
  let _ = writeln!(out, "# r4\n");
  let _ = writeln!(
    out,
    "> r4 is a Rust SSR runtime for React 19: Axum owns HTTP, in-process V8 isolate lanes render React, only islands hydrate, ISR speaks Cache-Control, and RPC types are generated from Rust.\n"
  );
  let _ = writeln!(
    out,
    "Status: 0.0.1-alpha.5. Ready to explore, not turnkey production infrastructure. APIs may move.\n"
  );
  let _ = writeln!(out, "## Start here\n");
  let _ = writeln!(
    out,
    "- [Home]({origin}/): the thesis, evidence and entry points"
  );
  let _ = writeln!(
    out,
    "- [Live demo]({origin}/demo): the only site page that ships React islands"
  );
  let _ = writeln!(
    out,
    "- [Why r4]({origin}/why) and [Philosophy]({origin}/philosophy): the reasoning and the HTTP-first rules"
  );
  let _ = writeln!(
    out,
    "- [Architecture]({origin}/architecture): one request from socket to hydration"
  );
  let _ = writeln!(
    out,
    "- [Benchmarks]({origin}/benchmarks): equivalent-app SSR results and alpha.2 → alpha.5 history, with method and caveats"
  );
  let _ = writeln!(
    out,
    "- [Compare]({origin}/compare), [FAQ & limits]({origin}/faq), [Roadmap]({origin}/roadmap), [About this site]({origin}/about)"
  );
  let _ = writeln!(
    out,
    "- [Full text guide]({origin}/llms-full.txt): one-file technical overview for agents and docs tools\n"
  );

  let section = |title: &str, prefix: &str, out: &mut String| {
    let _ = writeln!(out, "## {title}\n");
    for meta in CONTENT_PAGES {
      let in_section = if prefix.is_empty() {
        !meta.path.starts_with("/features")
          && !meta.path.starts_with("/docs")
          && !meta.path.starts_with("/migrate")
          && !matches!(
            meta.path,
            "/why"
              | "/philosophy"
              | "/architecture"
              | "/benchmarks"
              | "/compare"
              | "/faq"
              | "/roadmap"
              | "/about"
          )
      } else {
        meta.path.starts_with(prefix)
      };

      if in_section {
        let _ = writeln!(
          out,
          "- [{}]({origin}{}): {}",
          meta.title, meta.path, meta.description
        );
      }
    }
    out.push('\n');
  };

  section("Features", "/features", &mut out);
  section("Docs and API", "/docs", &mut out);
  section("Migration guides", "/migrate", &mut out);

  let _ = writeln!(out, "## Notes for agents\n");
  let _ = writeln!(
    out,
    "- r4 is not a drop-in replacement for Next.js, React Router, TanStack Start or Vite + React. Read the migration guides before proposing a port."
  );
  let _ = writeln!(
    out,
    "- The Get started, CLI and framework migration guides include copy-ready AI prompts (look for #ai-prompt). Read the guide and llms-full.txt first."
  );
  let _ = writeln!(
    out,
    "- Node 26 is required by the CLI and dev supervisor; no Node runs in the HTTP request path. The core Rust crate is publish = false."
  );
  let _ = writeln!(
    out,
    "- Not shipped: RSC, PPR, Server Actions, HMR/Fast Refresh, an app SSG pipeline, a client data router, nested layouts, a bundled database or auth UI."
  );
  let _ = writeln!(
    out,
    "- L1 ISR is per process. Redis L2 is optional. Benchmarks are local, single-host snapshots, not a framework verdict."
  );
  let _ = writeln!(
    out,
    "- [Robots]({origin}/robots.txt) · [Sitemap]({origin}/sitemap.xml) · [Source](https://github.com/r4pidjs/r4)"
  );

  out
}

async fn llms(headers: HeaderMap) -> Response {
  text_response(
    build_llms(&request_origin(&headers)),
    "text/plain; charset=utf-8",
  )
}

const LLMS_FULL: &str = include_str!("../../llms-full.txt");

async fn llms_full(headers: HeaderMap) -> Response {
  text_response(
    LLMS_FULL.replace("{{ORIGIN}}", &request_origin(&headers)),
    "text/markdown; charset=utf-8",
  )
}

/* Typed RPC: the macro also feeds typegen, which writes .r4/rpc.ts and the
web/bindings types used by the islands. */

#[derive(Deserialize, Serialize, TS)]
pub struct GreetInput {
  pub name: String,
}

#[derive(Deserialize, Serialize, TS)]
pub struct GreetOutput {
  pub message: String,
  pub timestamp: u64,
}

#[rpc("bff.greet")]
pub async fn greet(input: GreetInput) -> Result<GreetOutput, RpcError> {
  let name = input.name.trim();

  if name.is_empty() {
    return Err(RpcError::bad_request("name must not be empty"));
  }

  Ok(GreetOutput {
    message: format!("Hello, {name}, from typed RPC"),
    timestamp: unix_seconds(),
  })
}

pub fn rpc_router() -> RpcRouter {
  /* alpha.3 routes default to authenticated and deny all without an
   * authorizer. The greeting is a read-only demo RPC, so opt in explicitly. */
  RpcRouter::new(vec![greet_route().anonymous()])
}

pub fn router(state: AppState) -> Router {
  STARTED_AT.set(Instant::now()).ok();

  let dev = state.dev();
  let assets = asset_server(&state);
  let routes = routes! {
    home: get("/", pages::Home, home),
    demo: get("/demo", pages::Demo, demo),
  };
  let mut entries = routes.manifest().routes;
  entries.extend(
    CONTENT_PAGES
      .iter()
      .map(|meta| RouteEntry::new(meta.id, meta.path, "GET").with_page("content")),
  );
  let manifest = RouteManifest::new(entries);
  let import_map = shared_import_map(&assets);
  let state = state
    .with_rpc(rpc_router())
    .with_route_manifest(manifest)
    .with_csp(CspPolicy::new().with_script_hash(&import_map));

  app_with_state_and(state, move |router| {
    let import_assets = assets.clone();
    let file_assets = assets;
    let routes = routes;

    let mut router = router.routes(routes);

    for meta in CONTENT_PAGES {
      router = router.route(meta.path, get(content));
    }

    router
      .route("/stream", get(stream))
      .route("/sitemap.xml", get(sitemap))
      .route("/robots.txt", get(robots))
      .route("/llms.txt", get(llms))
      .route("/llms-full.txt", get(llms_full))
      .route("/api/health", get(health))
      .route("/api/metrics", get(metrics))
      .route("/api/hello", get(hello))
      .route("/api/echo", post(echo))
      .route("/favicon.ico", get(favicon))
      .route("/apple-touch-icon.png", get(apple_touch_icon))
      .route("/apple-touch-icon-precomposed.png", get(apple_touch_icon))
      .route("/r4-logo.png", get(r4_logo))
      .route("/theme.js", get(theme_js))
      .route(
        "/__assets/import-map.json",
        get(move || {
          let assets = import_assets.clone();

          async move {
            Response::builder()
              .status(StatusCode::OK)
              .header(header::CONTENT_TYPE, "application/json; charset=utf-8")
              .header(
                header::CACHE_CONTROL,
                if dev { "no-store" } else { "no-cache" },
              )
              .body(Body::from(shared_import_map(&assets)))
              .expect("valid import map response")
          }
        }),
      )
      .route(
        "/__assets/{*path}",
        get(move |Path(path): Path<String>, headers: HeaderMap| {
          let assets = file_assets.clone();

          async move { assets.fetch(&path, &headers) }
        }),
      )
      .fallback(not_found)
  })
}
