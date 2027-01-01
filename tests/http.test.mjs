import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { after, before, test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";

const PORT = Number(process.env.TEST_PORT ?? 4311);
const BASE = "http://127.0.0.1:" + PORT;
let server;

async function waitForServer() {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    try {
      const response = await fetch(BASE + "/api/health");

      if (response.ok) {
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

test("home page renders the hero, chrome, and no islands", async () => {
  const response = await fetch(BASE + "/");
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(html, /<title>r4 — Rust SSR for React 19<\/title>/);
  assert.match(html, /Render React in Rust/);
  assert.match(html, /Hydrate only the islands/);
  assert.match(html, /href="\/docs\/getting-started"/);
  assert.match(html, /data-r4-root=""/);
  assert.doesNotMatch(html, /data-island="[^"]+"/);
  assert.doesNotMatch(html, /<link rel="modulepreload"/);
});

test("the live demo renders the three islands", async () => {
  const response = await fetch(BASE + "/demo");
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(html, /<title>Live demo — r4<\/title>/);
  assert.match(html, /data-island="counter" data-props="\{&quot;start&quot;:0\}"/);
  assert.match(html, /data-island="greet" data-props="\{\}"/);
  assert.match(html, /data-island="bff" data-props="\{\}"/);
});

test("about page renders through the shared layout", async () => {
  const response = await fetch(BASE + "/about");
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(html, /<title>About this site — r4<\/title>/);
  assert.match(html, /<h1>About this site<\/h1>/);
  assert.match(html, /<main class="site-main" id="main">/);
  assert.match(html, /data-r4-root/);
  assert.doesNotMatch(html, /data-island="[^"]+"/);
});

test("the route manifest lists the page routes", async () => {
  const manifest = await (await fetch(BASE + "/routes.json")).json();
  const paths = manifest.routes.map(route => route.path);

  for (const path of [
    "/",
    "/demo",
    "/features",
    "/features/ssr",
    "/docs/getting-started",
    "/docs/api",
    "/migrate/nextjs",
    "/benchmarks",
    "/about",
  ]) {
    assert.ok(paths.includes(path), path);
  }
});

test("health reports status, version, and uptime", async () => {
  const body = await (await fetch(BASE + "/api/health")).json();

  assert.equal(body.status, "ok");
  assert.equal(typeof body.version, "string");
  assert.equal(typeof body.uptimeSeconds, "number");
  assert.equal(typeof body.timestamp, "number");
});

test("the platform health check responds", async () => {
  const response = await fetch(BASE + "/healthz");

  assert.equal(response.status, 200);
  assert.ok((await response.text()).length > 0);
});

test("metrics report the renderer and cache counters", async () => {
  const response = await fetch(BASE + "/api/metrics");
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(typeof body.renderer.renders, "number");
  assert.equal(typeof body.renderer.recycles, "number");
  assert.equal(typeof body.cache.hits, "number");
  assert.equal(typeof body.cache.misses, "number");
});

test("hello greets with and without a name", async () => {
  assert.equal(await (await fetch(BASE + "/api/hello")).text(), "Hello from native Axum");
  assert.equal(
    await (await fetch(BASE + "/api/hello?name=Ada")).text(),
    "Hello, Ada, from native Axum",
  );
});

test("echo validates JSON and rejects empty messages", async () => {
  const ok = await fetch(BASE + "/api/echo", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message: "  hi  " }),
  });
  const body = await ok.json();

  assert.equal(ok.status, 200);
  assert.equal(body.message, "hi");
  assert.equal(body.length, 2);

  const empty = await fetch(BASE + "/api/echo", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message: "   " }),
  });

  assert.equal(empty.status, 422);
  assert.equal((await empty.json()).error.code, "empty_message");
});

test("unknown paths render the branded 404 page", async () => {
  const response = await fetch(BASE + "/missing");
  const html = await response.text();

  assert.equal(response.status, 404);
  assert.match(html, /<title>Page not found — r4<\/title>/);
  assert.match(html, /<h1>That path is not in the manifest\.<\/h1>/);
  assert.match(html, /Nothing is routed at <code>\/missing<\/code>/);
  assert.match(html, /href="\/docs\/getting-started"/);
});

test("the asset server serves the island modules", async () => {
  const response = await fetch(BASE + "/__assets/web/islands/counter.tsx");

  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /javascript/);
});
