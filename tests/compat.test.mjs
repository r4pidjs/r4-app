import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";

/*
 * Compatibility contract for the current r4 release. The alpha.2 version of
 * this file was written and made green before re-applying the alpha.3 upgrade
 * (see docs/behavior-checklist.md). The three intentional alpha.3 changes are
 * named in the tests: anonymous RPC access, JSON-only RPC content type, and
 * order-sensitive ISR query keys.
 */

const PORT = Number(process.env.COMPAT_PORT ?? 4313);
const BASE = "http://127.0.0.1:" + PORT;
const appVersion = /^version = "([^"]+)"/m.exec(
  readFileSync(new URL("../app/Cargo.toml", import.meta.url), "utf8"),
)[1];
let server;

async function waitForServer() {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    try {
      if ((await fetch(BASE + "/api/health")).ok) {
        return;
      }
    } catch {
      // The app is still booting its V8 workers.
    }

    await delay(100);
  }

  throw new Error("r4 app did not start on " + BASE);
}

before(async () => {
  server = spawn("../target/debug/app", [], {
    cwd: "app",
    env: { ...process.env, PORT: String(PORT) },
    stdio: "ignore",
  });
  await waitForServer();
});

after(() => {
  server?.kill("SIGTERM");
});

async function apiMetrics() {
  const response = await fetch(BASE + "/api/metrics");

  assert.equal(response.status, 200);
  return response.json();
}

const RPC_HEADERS = {
  authorization: "Bearer r4",
  "content-type": "application/json",
  "x-csrf-token": "r4",
};

function callRpc(body, headers = RPC_HEADERS, method = "POST", path = "bff.greet") {
  return fetch(BASE + "/_rpc/" + path, {
    method,
    headers,
    body: method === "GET" ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
}

function sha256Hex(value) {
  return createHash("sha256").update(value).digest("hex");
}

function sha256Base64(value) {
  return createHash("sha256").update(value).digest("base64");
}

test("home document keeps the complete site shell markup", async () => {
  const response = await fetch(BASE + "/?compat=home-markup");
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "text/html; charset=utf-8");
  assert.ok(html.startsWith('<!doctype html><html lang="en">'));
  assert.match(html, /<meta charSet="utf-8"\/>/);
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1"\/>/);
  assert.match(html, /<title>r4 — Rust SSR for React 19<\/title>/);
  assert.match(html, /<meta name="description" content="[^"]+"/);
  assert.match(html, /<meta name="theme-color" content="#f4f4f2"\/>/);
  assert.match(html, /<meta name="color-scheme" content="light dark"\/>/);
  assert.match(html, /<script src="\/theme\.js"><\/script>/);
  assert.match(html, /<meta property="og:title" content="r4 — Rust SSR for React 19"\/>/);
  assert.match(html, /<meta name="twitter:card" content="summary"\/>/);
  assert.match(html, /<link rel="icon" href="\/favicon\.ico" sizes="32x32"\/>/);
  assert.doesNotMatch(html, /icon\.svg|logo\.svg|R4 \+ React/);
  assert.match(html, /<link rel="apple-touch-icon" href="\/apple-touch-icon\.png"\/>/);
  assert.match(html, /<script type="importmap">/);
  assert.match(html, /<link rel="stylesheet" href="\/__assets\/web\/style\.[0-9a-f]{16}\.css"\/>/);

  const router = /<script type="module" src="(\/__r4\/router\.[0-9a-f]{16}\.js)" data-r4-router="" data-islands="([^"]+)" data-routes="([^"]+)" data-preload="none"><\/script>/.exec(html);
  assert.ok(router, "the versioned module router script is present");
  assert.match(router[2], /^\/__assets\/web\/\.generated\/islands-client\.[0-9a-f]{16}\.js$/);
  assert.match(router[3], /^\/routes\.[0-9a-f]{16}\.json$/);

  assert.match(html, /<a class="skip-link" href="#main">Skip to content<\/a>/);
  assert.match(html, /<div data-r4-root="" data-description="[^"]+"><header class="site-header">/);
  assert.match(html, /<main class="site-main" id="main">/);
  assert.match(html, /<footer class="site-footer">/);
  assert.match(html, /class="brand"/);
  assert.match(html, /aria-label="Primary"/);
  assert.match(html, /Render React in Rust/);
  assert.match(html, /Hydrate only the islands/);
  assert.match(html, /href="\/docs\/getting-started"/);
  assert.doesNotMatch(html, /data-island="[^"]+"/);
  assert.doesNotMatch(html, /<link rel="modulepreload"/);
  assert.ok(html.trimEnd().endsWith("</body></html>"));
});

test("about page renders through the content shell without islands", async () => {
  const response = await fetch(BASE + "/about?compat=about");
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(html, /<title>About this site — r4<\/title>/);
  assert.match(html, /<h1>About this site<\/h1>/);
  assert.match(html, /<main class="site-main" id="main">/);
  assert.match(html, /data-r4-root/);
  assert.match(html, /href="\/architecture"/);
  assert.match(html, /href="\/benchmarks"/);
  assert.doesNotMatch(html, /data-island="[^"]+"/);
});

test("unknown paths render the branded 404 page with no-store", async () => {
  const response = await fetch(BASE + "/missing?compat=404");
  const html = await response.text();

  assert.equal(response.status, 404);
  assert.equal(response.headers.get("content-type"), "text/html; charset=utf-8");
  assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  assert.equal(response.headers.get("x-cache"), "bypass");
  assert.equal(response.headers.get("etag"), null);
  assert.match(html, /<title>Page not found — r4<\/title>/);
  assert.match(html, /<h1>That path is not in the manifest\.<\/h1>/);
  assert.match(html, /Nothing is routed at <code>\/missing<\/code>\./);
  assert.match(html, /href="\/docs\/getting-started"/);

  const trailing = await fetch(BASE + "/about/");

  assert.equal(trailing.status, 404);

  const apiMiss = await fetch(BASE + "/api/nope");
  const apiMissHtml = await apiMiss.text();

  assert.equal(apiMiss.status, 404);
  assert.match(apiMiss.headers.get("content-type") ?? "", /text\/html/);
  assert.match(apiMissHtml, /<h1>That path is not in the manifest\.<\/h1>/);
  assert.match(apiMissHtml, /Nothing is routed at <code>\/api\/nope<\/code>\./);
});

test("stream page keeps its streamed document behavior", async () => {
  const response = await fetch(BASE + "/stream?compat=stream");
  const body = await response.text();

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "text/html; charset=utf-8");
  assert.equal(response.headers.get("transfer-encoding"), "chunked");
  assert.equal(response.headers.get("cache-control"), "no-transform");
  assert.equal(response.headers.get("etag"), null);
  assert.match(body, /<title>Stream<\/title>/);
  assert.match(body, /<h1>Stream<\/h1>/);
  assert.match(body, /Path: <code>\/stream<\/code>/);
  assert.match(body, /data-streamed="document"/);
  assert.match(body, /This document was streamed from React through V8 and forwarded chunk\s+by chunk\./);
});

test("HTTP methods report 405 with the route Allow header", async () => {
  const methods = await fetch(BASE + "/", { method: "POST" });

  assert.equal(methods.status, 405);
  assert.equal(methods.headers.get("allow"), "GET,HEAD");

  const health = await fetch(BASE + "/api/health", { method: "POST" });

  assert.equal(health.status, 405);
  assert.equal(health.headers.get("allow"), "GET,HEAD");

  const echo = await fetch(BASE + "/api/echo");

  assert.equal(echo.status, 405);
  assert.equal(echo.headers.get("allow"), "POST");

  const rpc = await fetch(BASE + "/_rpc/bff.greet");

  assert.equal(rpc.status, 405);
  assert.equal(rpc.headers.get("allow"), "POST");
});

test("HEAD returns document headers without a body", async () => {
  const response = await fetch(BASE + "/?compat=head", { method: "HEAD" });
  const body = await response.text();

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "text/html; charset=utf-8");
  assert.match(response.headers.get("cache-control") ?? "", /public, max-age=120, stale-while-revalidate=300, no-transform/);
  assert.match(response.headers.get("etag") ?? "", /^"[0-9a-f]{64}"$/);
  assert.equal(body, "");
});

test("healthz and api health keep their contract", async () => {
  const healthz = await fetch(BASE + "/healthz");

  assert.equal(healthz.status, 200);
  assert.match(healthz.headers.get("content-type") ?? "", /^text\/plain/);
  assert.equal(await healthz.text(), "r4 ok");

  const response = await fetch(BASE + "/api/health");

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "application/json");

  const health = await response.json();

  assert.equal(health.status, "ok");
  assert.equal(health.version, appVersion);
  assert.ok(Number.isInteger(health.uptimeSeconds) && health.uptimeSeconds >= 0);
  assert.ok(Number.isInteger(health.timestamp));
  assert.ok(Math.abs(health.timestamp - Math.floor(Date.now() / 1000)) < 120);
});

test("metrics and the Prometheus endpoint expose consistent counters", async () => {
  const response = await fetch(BASE + "/metrics");
  const text = await response.text();

  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/plain/);

  const values = new Map();

  for (const line of text.trim().split("\n")) {
    const match = /^(r4_[a-z_]+) (\d+)$/.exec(line);

    assert.ok(match, "unexpected Prometheus line: " + line);
    values.set(match[1], Number(match[2]));
  }

  for (const name of [
    "r4_cache_hits",
    "r4_cache_misses",
    "r4_cache_stale",
    "r4_cache_refreshes",
    "r4_render_renders",
    "r4_render_rejected",
    "r4_render_recycles",
    "r4_render_respawns",
    "r4_process_peak_resident_memory_bytes",
  ]) {
    assert.ok(values.has(name), name + " is missing");
  }

  assert.ok(values.get("r4_process_peak_resident_memory_bytes") > 0);

  const metrics = await apiMetrics();

  assert.deepEqual(Object.keys(metrics.renderer).sort(), ["recycles", "rejected", "renders", "respawns"]);
  assert.deepEqual(Object.keys(metrics.cache).sort(), ["hits", "misses", "refreshes", "stale"]);
  assert.equal(metrics.renderer.renders, values.get("r4_render_renders"));
  assert.equal(metrics.cache.hits, values.get("r4_cache_hits"));
  assert.equal(metrics.cache.misses, values.get("r4_cache_misses"));
});

test("native hello endpoint trims names and keeps its text response", async () => {
  const cases = [
    ["/api/hello", "Hello from native Axum"],
    ["/api/hello?name=Ada", "Hello, Ada, from native Axum"],
    ["/api/hello?name=%20%20", "Hello from native Axum"],
    ["/api/hello?name=%20Ada%20", "Hello, Ada, from native Axum"],
    ["/api/hello?name=" + encodeURIComponent("José"), "Hello, José, from native Axum"],
  ];

  for (const [path, expected] of cases) {
    const response = await fetch(BASE + path);

    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get("content-type"), "text/plain; charset=utf-8", path);
    assert.equal(await response.text(), expected, path);
  }
});

test("native echo endpoint trims messages and counts characters", async () => {
  for (const [message, trimmed, length] of [
    ["  hi  ", "hi", 2],
    ["  héllo  ", "héllo", 5],
  ]) {
    const response = await fetch(BASE + "/api/echo", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message }),
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "application/json");
    assert.equal(body.message, trimmed);
    assert.equal(body.length, length);
    assert.ok(Number.isInteger(body.receivedAt));
    assert.ok(Math.abs(body.receivedAt - Math.floor(Date.now() / 1000)) < 120);
  }
});

test("native echo endpoint rejects invalid input like Axum does", async () => {
  const empty = await fetch(BASE + "/api/echo", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message: "   " }),
  });

  assert.equal(empty.status, 422);
  assert.deepEqual(await empty.json(), {
    error: { code: "empty_message", message: "message must not be empty" },
  });

  const cases = [
    [JSON.stringify({}), "application/json", 422],
    [JSON.stringify({ message: 5 }), "application/json", 422],
    ["{", "application/json", 400],
    [JSON.stringify({ message: "hi" }), "text/plain", 415],
    [JSON.stringify({ message: "hi" }), undefined, 415],
  ];

  for (const [body, contentType, status] of cases) {
    const headers = contentType ? { "content-type": contentType } : {};
    const response = await fetch(BASE + "/api/echo", { method: "POST", headers, body });

    assert.equal(response.status, status, body);
  }
});

test("typed RPC accepts the original dev bearer and CSRF credentials", async () => {
  const response = await callRpc({ name: "Ada" });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "application/json");
  assert.equal(body.ok, true);
  assert.equal(body.data.message, "Hello, Ada, from typed RPC");
  assert.ok(Number.isInteger(body.data.timestamp));
});

test("typed RPC greeting is anonymous on alpha.3 and ignores credentials", async () => {
  const anonymous = await callRpc({ name: "Ada" }, { "content-type": "application/json" });

  assert.equal(anonymous.status, 200);
  assert.equal(anonymous.headers.get("cache-control"), "no-store");
  assert.equal((await anonymous.json()).data.message, "Hello, Ada, from typed RPC");

  const wrongCsrf = await callRpc({ name: "Ada" }, { ...RPC_HEADERS, "x-csrf-token": "nope" });

  assert.equal(wrongCsrf.status, 200);
  assert.equal((await wrongCsrf.json()).ok, true);

  const missingCsrf = await callRpc({ name: "Ada" }, {
    authorization: "Bearer r4",
    "content-type": "application/json",
  });

  assert.equal(missingCsrf.status, 200);
});

test("typed RPC validates its input and reports unknown methods", async () => {
  const emptyName = await callRpc({ name: "   " });

  assert.equal(emptyName.status, 400);
  assert.equal((await emptyName.json()).error.code, "bad_request");

  const numberName = await callRpc({ name: 3 });

  assert.equal(numberName.status, 400);
  assert.match((await numberName.json()).error.message, /invalid type: integer/);

  const invalidJson = await callRpc("{", RPC_HEADERS);

  assert.equal(invalidJson.status, 400);
  const invalidBody = await invalidJson.json();

  assert.equal(invalidBody.ok, false);
  assert.equal(invalidBody.error.code, "bad_request");

  const unknown = await callRpc({}, RPC_HEADERS, "POST", "bff.nope");

  assert.equal(unknown.status, 404);
  assert.deepEqual(await unknown.json(), {
    ok: false,
    error: { code: "not_found", message: "Unknown RPC method" },
  });
});

test("alpha.3 requires application/json for typed RPC", async () => {
  const noContentType = await callRpc({ name: "Ada" }, {
    authorization: "Bearer r4",
    "x-csrf-token": "r4",
  });

  assert.equal(noContentType.status, 415);
  assert.deepEqual(await noContentType.json(), {
    ok: false,
    error: { code: "bad_request", message: "Expected application/json" },
  });

  const textPlain = await callRpc({ name: "Ada" }, { ...RPC_HEADERS, "content-type": "text/plain" });

  assert.equal(textPlain.status, 415);

  const jsonWithCharset = await callRpc({ name: "Ada" }, {
    ...RPC_HEADERS,
    "content-type": "application/json; charset=utf-8",
  });

  assert.equal(jsonWithCharset.status, 200);
});

test("brand assets are served from embedded bytes with daily caching", async () => {
  const assets = [
    ["/favicon.ico", "image/x-icon", "favicon.ico"],
    ["/apple-touch-icon.png", "image/png", "apple-touch-icon.png"],
    ["/apple-touch-icon-precomposed.png", "image/png", "apple-touch-icon.png"],
    ["/r4-logo.png", "image/png", "r4-logo.png"],
  ];
  const before = await apiMetrics();

  for (const [path, contentType, file] of assets) {
    const response = await fetch(BASE + path, { headers: { "accept-encoding": "identity" } });
    const bytes = Buffer.from(await response.arrayBuffer());
    const expected = readFileSync(new URL("../app/static/" + file, import.meta.url));

    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get("content-type"), contentType === "image/svg+xml" ? "image/svg+xml; charset=utf-8" : contentType, path);
    assert.equal(response.headers.get("cache-control"), "public, max-age=86400", path);
    assert.equal(bytes.length, expected.length, path);
    assert.ok(bytes.equals(expected), path + " matches the source file");
  }

  assert.equal((await apiMetrics()).renderer.renders, before.renderer.renders);
});

test("import map has stable entries and fingerprinted targets for every browser module", async () => {
  const response = await fetch(BASE + "/__assets/import-map.json");
  const map = await response.json();

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "application/json; charset=utf-8");
  assert.equal(response.headers.get("cache-control"), "no-cache");

  const imports = map.imports;

  assert.match(imports.react, /^\/__assets\/npm\/react\.[0-9a-f]{16}\.js$/);
  assert.match(imports["react/jsx-runtime"], /^\/__assets\/npm\/react-jsx-runtime\.[0-9a-f]{16}\.js$/);
  assert.match(imports["react-dom/client"], /^\/__assets\/npm\/react-dom-client\.[0-9a-f]{16}\.js$/);
  assert.match(imports["/__assets/web/islands/counter.tsx"], /^\/__assets\/web\/islands\/counter\.[0-9a-f]{16}\.js$/);
  assert.match(imports["/__assets/web/style.css"], /^\/__assets\/web\/style\.[0-9a-f]{16}\.css$/);
  assert.match(imports["/__assets/web/.generated/islands-client.js"], /^\/__assets\/web\/\.generated\/islands-client\.[0-9a-f]{16}\.js$/);
  assert.match(imports["/__assets/web/islands/greet.tsx"], /^\/__assets\/web\/islands\/greet\.[0-9a-f]{16}\.js$/);
  assert.match(imports["/__assets/.r4/rpc.ts"], /^\/__assets\/\.r4\/rpc\.[0-9a-f]{16}\.js$/);
  assert.equal(imports["/__assets/bundle.js"], undefined);
  assert.equal(imports["/__assets/web/server.jsx"], undefined);
  assert.equal(imports["/__assets/web/pages/home.tsx"], undefined);
  assert.equal(imports["/__assets/web/build.mjs"], undefined);

  for (const key of Object.keys(imports)) {
    assert.doesNotMatch(key, /\/web\/(pages|layouts|components|content|lib)\//, key);
    assert.doesNotMatch(key, /\/bundle\.js|\/server\.jsx|\/build\.mjs|\/\.r4\/manifest\.json/, key);
  }
});

test("import map excludes Cargo build artifacts and unpublished paths", async () => {
  const map = await (await fetch(BASE + "/__assets/import-map.json")).json();
  const keys = Object.keys(map.imports);
  const leaked = keys.filter(key => key.includes("/target/"));

  assert.deepEqual(leaked, [], "app/target must stay out of the import map");

  for (const path of [
    "/__assets/bundle.js",
    "/__assets/web/pages/home.tsx",
    "/__assets/web/layouts/main.tsx",
    "/__assets/web/server.jsx",
    "/__assets/web/build.mjs",
    "/__assets/web/components/ui.tsx",
    "/__assets/web/content/learn.tsx",
    "/__assets/web/lib/nav.ts",
    "/__assets/.r4/manifest.json",
  ]) {
    const response = await fetch(BASE + path);
    await response.text();
    assert.equal(response.status, 404, path + " must not be published");
  }
});

test("fingerprinted assets are immutable and answer conditional requests", async () => {
  const map = await (await fetch(BASE + "/__assets/import-map.json")).json();
  const urls = [
    ["/__assets/web/islands/counter.tsx", /^text\/javascript/],
    ["/__assets/web/style.css", /^text\/css/],
  ];

  for (const [key, contentType] of urls) {
    const url = map.imports[key];
    const fingerprint = /\.([0-9a-f]{16})\.(?:js|css)$/.exec(url)[1];
    const response = await fetch(BASE + url);
    const body = await response.text();

    assert.equal(response.status, 200, url);
    assert.match(response.headers.get("content-type") ?? "", contentType, url);
    assert.equal(response.headers.get("cache-control"), "public, max-age=31536000, immutable", url);
    assert.equal(response.headers.get("etag"), '"' + fingerprint + '"', url);
    assert.ok(body.length > 0, url);

    const conditional = await fetch(BASE + url, { headers: { "if-none-match": '"' + fingerprint + '"' } });

    assert.equal(conditional.status, 304, url);
    assert.equal((await conditional.arrayBuffer()).byteLength, 0, url);
  }
});

test("stable asset paths are no-cache and support conditional requests", async () => {
  const response = await fetch(BASE + "/__assets/web/islands/counter.tsx", {
    headers: { "accept-encoding": "identity" },
  });
  const body = await response.text();
  const etag = response.headers.get("etag");

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "text/javascript; charset=utf-8");
  assert.equal(response.headers.get("cache-control"), "no-cache");
  assert.match(etag ?? "", /^"[0-9a-f]{16}"$/);
  assert.match(body, /useState/);

  const conditional = await fetch(BASE + "/__assets/web/islands/counter.tsx", {
    headers: { "if-none-match": etag },
  });

  assert.equal(conditional.status, 304);

  const css = await fetch(BASE + "/__assets/web/style.css");

  assert.equal(css.status, 200);
  assert.match(css.headers.get("content-type") ?? "", /^text\/css/);
  assert.equal(css.headers.get("cache-control"), "no-cache");
});

test("unsafe or unknown asset paths are rejected", async () => {
  const unknown = await fetch(BASE + "/__assets/nope.js");

  assert.equal(unknown.status, 404);
  assert.equal(await unknown.text(), "asset not found");

  const traversal = await fetch(BASE + "/__assets/web/..%2f..%2fCargo.toml");
  const traversalBody = await traversal.text();

  assert.equal(traversal.status, 404);
  assert.equal(traversalBody, "asset not found");
  assert.doesNotMatch(traversalBody, /name = "test-r4-app"/);
});

test("router and route manifest keep stable and immutable variants", async () => {
  const html = await (await fetch(BASE + "/?compat=versioned-assets")).text();
  const routerPath = /src="(\/__r4\/router\.[0-9a-f]{16}\.js)"/.exec(html)?.[1];
  const routesPath = /data-routes="(\/routes\.[0-9a-f]{16}\.json)"/.exec(html)?.[1];

  assert.ok(routerPath, "versioned router URL");
  assert.ok(routesPath, "versioned routes URL");

  const router = await fetch(BASE + routerPath);
  const routerBody = await router.text();

  assert.equal(router.status, 200);
  assert.equal(router.headers.get("content-type"), "text/javascript; charset=utf-8");
  assert.equal(router.headers.get("cache-control"), "public, max-age=31536000, immutable");
  assert.match(router.headers.get("etag") ?? "", /^"[0-9a-f]{64}"$/);
  assert.ok(routerBody.length > 1000);

  const routerConditional = await fetch(BASE + routerPath, {
    headers: { "if-none-match": router.headers.get("etag") },
  });

  assert.equal(routerConditional.status, 304);

  const stableRouter = await fetch(BASE + "/__r4/router.js");

  assert.equal(stableRouter.status, 200);
  assert.equal(stableRouter.headers.get("cache-control"), "no-cache");
  assert.equal(await stableRouter.text(), routerBody);

  const routes = await fetch(BASE + routesPath);
  const routesBody = await routes.text();

  assert.equal(routes.status, 200);
  assert.equal(routes.headers.get("content-type"), "application/json");
  assert.equal(routes.headers.get("cache-control"), "public, max-age=31536000, immutable");
  assert.equal(routes.headers.get("etag"), null);
  const expectedRoutes = [
    ["home", "/", "home"],
    ["demo", "/demo", "demo"],
    ["features", "/features", "content"],
    ["feature_ssr", "/features/ssr", "content"],
    ["feature_islands", "/features/islands", "content"],
    ["feature_caching", "/features/caching", "content"],
    ["feature_rpc", "/features/rpc", "content"],
    ["feature_assets", "/features/assets", "content"],
    ["feature_delivery", "/features/delivery", "content"],
    ["docs", "/docs", "content"],
    ["docs_getting_started", "/docs/getting-started", "content"],
    ["docs_routing", "/docs/routing", "content"],
    ["docs_cli", "/docs/cli", "content"],
    ["docs_api", "/docs/api", "content"],
    ["api_app", "/docs/api/app", "content"],
    ["api_rpc", "/docs/api/rpc", "content"],
    ["api_renderer", "/docs/api/renderer", "content"],
    ["api_assets", "/docs/api/assets", "content"],
    ["migrate", "/migrate", "content"],
    ["migrate_nextjs", "/migrate/nextjs", "content"],
    ["migrate_react_router", "/migrate/react-router", "content"],
    ["migrate_tanstack", "/migrate/tanstack-start", "content"],
    ["migrate_vite", "/migrate/vite-react", "content"],
    ["why", "/why", "content"],
    ["philosophy", "/philosophy", "content"],
    ["architecture", "/architecture", "content"],
    ["benchmarks", "/benchmarks", "content"],
    ["compare", "/compare", "content"],
    ["faq", "/faq", "content"],
    ["roadmap", "/roadmap", "content"],
    ["about", "/about", "content"],
  ].map(([id, path, page]) => ({
    id,
    path,
    methods: ["GET"],
    page,
    params: [],
  }));

  assert.deepEqual(JSON.parse(routesBody), { routes: expectedRoutes });

  const stableRoutes = await fetch(BASE + "/routes.json");

  assert.equal(stableRoutes.status, 200);
  assert.equal(stableRoutes.headers.get("cache-control"), "no-cache");
  assert.equal(await stableRoutes.text(), routesBody);
});

test("security headers are applied across response classes", async () => {
  const paths = [
    "/?compat=security",
    "/about?compat=security",
    "/features/ssr?compat=security",
    "/demo?compat=security",
    "/stream?compat=security",
    "/missing?compat=security",
    "/api/health",
    "/api/metrics",
    "/healthz",
    "/routes.json",
    "/sitemap.xml",
    "/robots.txt",
    "/llms.txt",
    "/__r4/router.js",
    "/__assets/import-map.json",
    "/favicon.ico",
  ];

  for (const path of paths) {
    const response = await fetch(BASE + path);

    await response.arrayBuffer();
    assert.equal(response.headers.get("x-content-type-options"), "nosniff", path);
    assert.equal(response.headers.get("x-frame-options"), "DENY", path);
    assert.equal(response.headers.get("referrer-policy"), "no-referrer", path);
    assert.equal(response.headers.get("cross-origin-opener-policy"), "same-origin", path);
    assert.equal(response.headers.get("cross-origin-resource-policy"), "same-origin", path);
    assert.match(response.headers.get("permissions-policy") ?? "", /camera=\(\).*microphone=\(\).*geolocation=\(\)/, path);
    assert.match(response.headers.get("content-security-policy") ?? "", /default-src 'self'/, path);
  }
});

test("the CSP hashes the inline import map bytes", async () => {
  const response = await fetch(BASE + "/?compat=csp", { headers: { "accept-encoding": "identity" } });
  const html = await response.text();
  const csp = response.headers.get("content-security-policy") ?? "";
  const match = /<script type="importmap">([\s\S]*?)<\/script>/.exec(html);

  assert.ok(match, "inline import map");
  const digest = sha256Base64(match[1]);

  assert.ok(csp.includes("'sha256-" + digest + "'"), "CSP hash matches the import map bytes");
  for (const directive of [
    "default-src 'self'",
    "style-src 'self'",
    "img-src 'self' data:",
    "connect-src 'self'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ]) {
    assert.ok(csp.includes(directive), directive);
  }
});

test("ISR cache misses, then serves the same query fresh without another render", async () => {
  const path = "/about?compat=isr-basic";
  const before = await apiMetrics();
  const first = await fetch(BASE + path);

  await first.text();
  assert.equal(first.status, 200);
  assert.equal(first.headers.get("x-cache"), "miss");
  assert.match(first.headers.get("cache-control") ?? "", /public, max-age=300, stale-while-revalidate=600/);

  const afterFirst = await apiMetrics();

  assert.equal(afterFirst.renderer.renders, before.renderer.renders + 1);

  const second = await fetch(BASE + path);
  const secondBody = await second.text();

  assert.equal(second.status, 200);
  assert.equal(second.headers.get("x-cache"), "fresh");
  assert.equal(second.headers.get("etag"), first.headers.get("etag"));
  assert.match(secondBody, /<h1>About this site<\/h1>/);

  const afterSecond = await apiMetrics();

  assert.equal(afterSecond.renderer.renders, afterFirst.renderer.renders);
  assert.equal(afterSecond.cache.hits, afterFirst.cache.hits + 1);
});

test("alpha.3 keeps query parameter order in the ISR cache key", async () => {
  const first = await fetch(BASE + "/about?compatOrder=one&compatAlpha=two");

  await first.text();
  assert.equal(first.headers.get("x-cache"), "miss");

  const reordered = await fetch(BASE + "/about?compatAlpha=two&compatOrder=one");

  await reordered.text();
  assert.equal(reordered.headers.get("x-cache"), "miss");

  const again = await fetch(BASE + "/about?compatOrder=one&compatAlpha=two");

  await again.text();
  assert.equal(again.headers.get("x-cache"), "fresh");
});

test("distinct query strings create distinct cache entries", async () => {
  const first = await fetch(BASE + "/about?compatDistinct=a");

  await first.text();
  assert.equal(first.headers.get("x-cache"), "miss");

  const second = await fetch(BASE + "/about?compatDistinct=b");

  await second.text();
  assert.equal(second.headers.get("x-cache"), "miss");

  const firstAgain = await fetch(BASE + "/about?compatDistinct=a");

  await firstAgain.text();
  assert.equal(firstAgain.headers.get("x-cache"), "fresh");
});

test("404 responses bypass the cache and never get an ETag", async () => {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const response = await fetch(BASE + "/missing?compat=no-store-probe");

    await response.text();
    assert.equal(response.status, 404);
    assert.equal(response.headers.get("x-cache"), "bypass");
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
    assert.equal(response.headers.get("etag"), null);
  }
});

test("HTML responses carry a strong ETag over the exact bytes and differ by encoding", async () => {
  const path = "/about?compat=etag";
  const identity = await fetch(BASE + path, { headers: { "accept-encoding": "identity" } });
  const identityBytes = Buffer.from(await identity.arrayBuffer());
  const identityEtag = identity.headers.get("etag");

  assert.equal(identity.headers.get("content-encoding"), null);
  assert.equal(identity.headers.get("content-length"), String(identityBytes.byteLength));
  assert.equal(identityEtag, '"' + sha256Hex(identityBytes) + '"');
  assert.match(identity.headers.get("vary") ?? "", /accept-encoding/);

  const gzip = await fetch(BASE + path, { headers: { "accept-encoding": "gzip" } });
  const gzipBytes = Buffer.from(await gzip.arrayBuffer());

  assert.equal(gzip.headers.get("content-encoding"), "gzip");
  assert.match(gzip.headers.get("vary") ?? "", /accept-encoding/);
  assert.notEqual(gzip.headers.get("etag"), identityEtag);
  assert.match(await gzipBytes.toString(), /<h1>About this site<\/h1>/);
});

test("development-only endpoints are absent in production mode", async () => {
  for (const path of ["/__r4/dev.js", "/__r4/error", "/__r4/events", "/__r4/reload", "/__r4/rebuild"]) {
    const method = path.endsWith("reload") || path.endsWith("rebuild") ? "POST" : "GET";
    const response = await fetch(BASE + path, { method });

    assert.equal(response.status, 404, path);
  }
});
