import { site } from "./site.generated.mjs";

// Workers may report Date.now() as 0 during module evaluation because of
// Spectre timer mitigation, so capture the start time lazily on the first
// request instead of at module scope.
let startedAt = null;
const seenPages = new Set();
const stats = {
  pageRequests: 0,
  renders: 0,
  cacheHits: 0,
  cacheMisses: 0,
  rpcCalls: 0,
  echoCalls: 0,
};

const HASHED_SCRIPT = /\.[0-9a-f]{16}\.(?:js|css)$/;
const HASHED_ROUTER = /^\/__r4\/router\.[0-9a-f]{16}\.js$/;
const HASHED_ROUTES = /^\/routes\.[0-9a-f]{16}\.json$/;
const ICON = /^\/(?:favicon\.ico|apple-touch-icon(?:-precomposed)?\.png|r4-logo\.png)$/;
const SNAPSHOT_PREFIXES = ["/__pages", "/__crawlers", "/__markdown"];

function securityHeaders(headers = new Headers()) {
  for (const [name, value] of Object.entries(site.headers)) {
    headers.set(name, value);
  }

  return headers;
}

function response(body, init = {}) {
  const headers = new Headers(init.headers);
  securityHeaders(headers);

  return new Response(body, { ...init, headers });
}

function jsonResponse(value, status = 200, extraHeaders = {}) {
  return response(JSON.stringify(value), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      ...extraHeaders,
    },
  });
}

function textResponse(body, status = 200, contentType = "text/plain; charset=utf-8", extraHeaders = {}) {
  return response(body, {
    status,
    headers: { "content-type": contentType, ...extraHeaders },
  });
}

function methodNotAllowed(allow) {
  return textResponse("Method not allowed\n", 405, "text/plain; charset=utf-8", { allow });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#x27;");
}

function nowSeconds() {
  return Math.floor(Date.now() / 1000);
}

function acceptsMarkdown(header) {
  return header.split(",").some(entry => {
    const [media, ...params] = entry.split(";").map(part => part.trim().toLowerCase());

    if (media !== "text/markdown") {
      return false;
    }

    const quality = params.find(param => param.startsWith("q="));
    return quality === undefined || Number(quality.slice(2)) > 0;
  });
}

async function fetchAsset(env, url, init = {}) {
  return env.ASSETS.fetch(new Request(url, init));
}

async function servePage(request, env, pathname, page) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return methodNotAllowed("GET, HEAD");
  }

  stats.pageRequests += 1;
  stats.renders += 1;

  if (seenPages.has(pathname)) {
    stats.cacheHits += 1;
  } else {
    seenPages.add(pathname);
    stats.cacheMisses += 1;
  }

  const assetResponse = await fetchAsset(env, new URL("/__pages/" + page.file, request.url));

  if (!assetResponse.ok) {
    return textResponse("Page snapshot unavailable\n", 500);
  }

  const headers = new Headers({
    "content-type": "text/html; charset=utf-8",
    "cache-control": page.cacheControl,
    vary: "Accept",
  });

  const linkParts = [];

  if (page.link) {
    linkParts.push(page.link);
  }

  if (site.markdown[pathname]) {
    const href = pathname === "/" ? "/index.md" : pathname + ".md";
    linkParts.push("<" + href + '>; rel="alternate"; type="text/markdown"');
  }

  if (linkParts.length > 0) {
    headers.set("link", linkParts.join(", "));
  }

  return response(assetResponse.body, { status: 200, headers });
}

async function serveMarkdown(request, env, markdown) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return methodNotAllowed("GET, HEAD");
  }

  const assetResponse = await fetchAsset(env, new URL("/__markdown/" + markdown.file, request.url));

  if (!assetResponse.ok) {
    return textResponse("Markdown snapshot unavailable\n", 500);
  }

  const headers = new Headers({
    "content-type": "text/markdown; charset=utf-8",
    "cache-control": "public, max-age=300, stale-while-revalidate=600",
    vary: "Accept",
  });
  securityHeaders(headers);

  return new Response(assetResponse.body, { status: 200, headers });
}

async function serveNotFound(request, env, pathname) {
  const assetResponse = await fetchAsset(env, new URL("/__pages/" + site.notFound.file, request.url));
  const template = await assetResponse.text();
  // The snapshot was taken at /missing. The path occurs once, in the rendered
  // sentence "Nothing is routed at <code>…</code>"; escape it for HTML safety.
  const html = template.replaceAll("/missing", escapeHtml(pathname));

  return response(html, {
    status: 404,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function assetCacheControl(pathname) {
  if (HASHED_ROUTER.test(pathname) || HASHED_ROUTES.test(pathname) || HASHED_SCRIPT.test(pathname)) {
    return "public, max-age=31536000, immutable";
  }

  if (pathname === "/__assets/import-map.json") {
    return "no-cache";
  }

  if (pathname === "/routes.json" || pathname === "/__r4/router.js") {
    return "no-cache";
  }

  if (ICON.test(pathname)) {
    return "public, max-age=86400";
  }

  return "no-cache";
}

async function serveAsset(request, env, pathname) {
  const assetResponse = await env.ASSETS.fetch(request);

  if (assetResponse.status === 404) {
    return serveNotFound(request, env, pathname);
  }

  const headers = new Headers(assetResponse.headers);
  headers.set("cache-control", assetCacheControl(pathname));
  securityHeaders(headers);

  return new Response(assetResponse.body, {
    status: assetResponse.status,
    statusText: assetResponse.statusText,
    headers,
  });
}

async function serveCrawler(request, env, crawler) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return methodNotAllowed("GET, HEAD");
  }

  const assetResponse = await fetchAsset(env, new URL("/__crawlers/" + crawler.file, request.url));
  const body = (await assetResponse.text()).replaceAll(site.originPlaceholder, new URL(request.url).origin);

  return response(body, {
    status: 200,
    headers: {
      "content-type": crawler.contentType,
      "cache-control": crawler.cacheControl,
    },
  });
}

function healthPayload() {
  return {
    status: "ok",
    version: site.version,
    uptimeSeconds: Math.floor((Date.now() - (startedAt ?? Date.now())) / 1000),
    timestamp: nowSeconds(),
  };
}

function metricsPayload() {
  return {
    renderer: {
      renders: stats.renders,
      recycles: 0,
      rejected: 0,
      respawns: 0,
    },
    cache: {
      hits: stats.cacheHits,
      misses: stats.cacheMisses,
      stale: 0,
      refreshes: 0,
    },
  };
}

function prometheusMetrics() {
  const metrics = metricsPayload();

  return [
    "r4_cache_hits " + metrics.cache.hits,
    "r4_cache_misses " + metrics.cache.misses,
    "r4_cache_stale 0",
    "r4_cache_refreshes 0",
    "r4_render_renders " + metrics.renderer.renders,
    "r4_render_rejected 0",
    "r4_render_recycles 0",
    "r4_render_respawns 0",
    "r4_process_peak_resident_memory_bytes 0",
    "",
  ].join("\n");
}

async function serveHealth(request) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return methodNotAllowed("GET, HEAD");
  }

  return jsonResponse(healthPayload());
}

async function serveMetrics(request) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return methodNotAllowed("GET, HEAD");
  }

  return jsonResponse(metricsPayload());
}

async function serveHello(request, url) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return methodNotAllowed("GET, HEAD");
  }

  const name = (url.searchParams.get("name") ?? "").trim();

  return textResponse(name ? "Hello, " + name + ", from native Axum" : "Hello from native Axum");
}

async function serveEcho(request) {
  if (request.method !== "POST") {
    return methodNotAllowed("POST");
  }

  const contentType = (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();

  if (contentType !== "application/json") {
    return jsonResponse({ error: { code: "bad_request", message: "Expected application/json" } }, 415);
  }

  let payload;

  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: { code: "bad_request", message: "Invalid JSON body" } }, 400);
  }

  stats.echoCalls += 1;
  const message = typeof payload?.message === "string" ? payload.message.trim() : "";

  if (!message) {
    return jsonResponse({ error: { code: "empty_message", message: "message must not be empty" } }, 422);
  }

  return jsonResponse({
    message,
    length: [...message].length,
    receivedAt: nowSeconds(),
  });
}

function rpcError(status, code, message, extraHeaders = {}) {
  return jsonResponse(
    { ok: false, error: { code, message } },
    status,
    { "cache-control": "no-store", ...extraHeaders },
  );
}

async function serveRpc(request, pathname) {
  if (request.method !== "POST") {
    return rpcError(405, "method_not_allowed", "RPC routes require POST", { allow: "POST" });
  }

  const contentType = (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();

  if (contentType !== "application/json") {
    return rpcError(415, "bad_request", "Expected application/json");
  }

  let input;

  try {
    input = await request.json();
  } catch {
    return rpcError(400, "bad_request", "Invalid JSON body");
  }

  const method = pathname.slice("/_rpc/".length);

  if (method === "bff.greet") {
    stats.rpcCalls += 1;
    const name = typeof input?.name === "string" ? input.name.trim() : "";

    if (!name) {
      return rpcError(400, "bad_request", "name must not be empty");
    }

    return jsonResponse(
      {
        ok: true,
        data: {
          message: "Hello, " + name + ", from typed RPC",
          timestamp: nowSeconds(),
        },
      },
      200,
      { "cache-control": "no-store" },
    );
  }

  return rpcError(404, "not_found", "Unknown RPC method");
}

async function route(request, env, url) {
  const pathname = url.pathname;

  // Snapshot internals are not public paths.
  if (SNAPSHOT_PREFIXES.some(prefix => pathname === prefix || pathname.startsWith(prefix + "/"))) {
    return serveNotFound(request, env, pathname);
  }

  const markdownPath = pathname === "/index.md" ? "/" : pathname.endsWith(".md") ? pathname.slice(0, -3) : null;

  if (markdownPath !== null && site.markdown[markdownPath]) {
    return serveMarkdown(request, env, site.markdown[markdownPath]);
  }

  const page = site.pages[pathname];

  if (page) {
    if ((request.method === "GET" || request.method === "HEAD") && acceptsMarkdown(request.headers.get("accept") ?? "") && site.markdown[pathname]) {
      return serveMarkdown(request, env, site.markdown[pathname]);
    }

    return servePage(request, env, pathname, page);
  }

  if (pathname === "/healthz") {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return methodNotAllowed("GET, HEAD");
    }

    return textResponse("r4 ok\n");
  }

  if (pathname === "/metrics") {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return methodNotAllowed("GET, HEAD");
    }

    return textResponse(prometheusMetrics());
  }

  if (pathname === "/api/health") {
    return serveHealth(request);
  }

  if (pathname === "/api/metrics") {
    return serveMetrics(request);
  }

  if (pathname === "/api/hello") {
    return serveHello(request, url);
  }

  if (pathname === "/api/echo") {
    return serveEcho(request);
  }

  if (pathname.startsWith("/_rpc/")) {
    return serveRpc(request, pathname);
  }

  const crawler = site.crawlers[pathname];

  if (crawler) {
    return serveCrawler(request, env, crawler);
  }

  return serveAsset(request, env, pathname);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (startedAt === null) {
      startedAt = Date.now();
    }

    let output;

    try {
      output = await route(request, env, url);
    } catch (error) {
      console.error("r4js worker error", error);
      output = textResponse("Internal error\n", 500);
    }

    if (request.method === "HEAD" && output.body !== null) {
      return new Response(null, {
        status: output.status,
        statusText: output.statusText,
        headers: output.headers,
      });
    }

    return output;
  },
};
