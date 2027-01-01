import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { after, before, test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";

const PORT = Number(process.env.CONTENT_PORT ?? 4315);
const BASE = "http://127.0.0.1:" + PORT;
let server;

const CONTENT_ROUTES = [
  "/features",
  "/features/ssr",
  "/features/islands",
  "/features/caching",
  "/features/rpc",
  "/features/assets",
  "/features/delivery",
  "/docs",
  "/docs/getting-started",
  "/docs/routing",
  "/docs/cli",
  "/docs/api",
  "/docs/api/app",
  "/docs/api/rpc",
  "/docs/api/renderer",
  "/docs/api/assets",
  "/migrate",
  "/migrate/nextjs",
  "/migrate/react-router",
  "/migrate/tanstack-start",
  "/migrate/vite-react",
  "/why",
  "/philosophy",
  "/architecture",
  "/benchmarks",
  "/compare",
  "/faq",
  "/roadmap",
  "/about",
];
const PUBLIC_PAGES = ["/", "/demo", ...CONTENT_ROUTES];

async function waitForServer() {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    try {
      if ((await fetch(BASE + "/api/health")).ok) {
        return;
      }
    } catch {
      // Still booting.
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

function textBetween(html, re) {
  return re.exec(html)?.[1]?.trim();
}

function internalHrefs(html) {
  const hrefs = new Set();

  for (const match of html.matchAll(/<a\b[^>]*\bhref="(\/[^"]*)"/g)) {
    const value = match[1];

    if (value.startsWith("//")) {
      continue;
    }

    hrefs.add(value.split("#")[0].split("?")[0]);
  }

  return hrefs;
}

test("every public page route renders HTML and is listed in the route manifest", async () => {
  const manifest = await (await fetch(BASE + "/routes.json")).json();

  assert.deepEqual(
    manifest.routes.map(route => route.path).sort(),
    PUBLIC_PAGES.slice().sort(),
  );

  for (const route of manifest.routes) {
    assert.deepEqual(route.methods, ["GET"], route.path);
    assert.deepEqual(route.params, [], route.path);
    assert.ok(["home", "demo", "content"].includes(route.page), route.path);
  }

  assert.equal(manifest.routes.find(route => route.path === "/").page, "home");
  assert.equal(manifest.routes.find(route => route.path === "/demo").page, "demo");

  for (const route of CONTENT_ROUTES) {
    assert.equal(
      manifest.routes.find(entry => entry.path === route).page,
      "content",
      route,
    );
  }

  for (const path of PUBLIC_PAGES) {
    const response = await fetch(BASE + path);
    const html = await response.text();

    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get("content-type"), "text/html; charset=utf-8", path);
    assert.match(html, /^<!doctype html><html lang="en">/, path);
    assert.match(html, /<main class="site-main" id="main">/, path);
    assert.ok((textBetween(html, /<h1[^>]*>([\s\S]*?)<\/h1>/) ?? "").length > 2, path + " has an h1");
    assert.ok((textBetween(html, /<meta name="description" content="([^"]*)"/) ?? "").length > 50, path + " has a description");
    assert.ok((textBetween(html, /<title>([^<]*)<\/title>/) ?? "").length > 3, path + " has a title");
  }
});

test("only the live demo ships islands; every other public page is island-free", async () => {
  for (const path of PUBLIC_PAGES) {
    const html = await (await fetch(BASE + path)).text();
    const islands = [...html.matchAll(/data-island="([^"]+)"/g)].map(match => match[1]).sort();

    if (path === "/demo") {
      assert.deepEqual(islands, ["bff", "counter", "greet"], path);
    } else {
      assert.deepEqual(islands, [], path);
      assert.doesNotMatch(html, /<link rel="modulepreload"/, path + " does not preload island modules");
    }
  }
});

test("public pages have unique titles, canonical route state, and no inline styles under CSP", async () => {
  const titles = new Map();
  const descriptions = new Map();

  for (const path of PUBLIC_PAGES) {
    const html = await (await fetch(BASE + path)).text();
    const title = textBetween(html, /<title>([^<]*)<\/title>/);
    const description = textBetween(html, /<meta name="description" content="([^"]*)"/);

    assert.ok(title, path);
    assert.ok(description, path);
    assert.equal(titles.get(title), undefined, "duplicate title " + title + " at " + path);
    assert.equal(descriptions.get(description), undefined, "duplicate description at " + path);
    titles.set(title, path);
    descriptions.set(description, path);
    assert.doesNotMatch(html, /\sstyle="/, path + " must not rely on inline styles");
    assert.match(html, /<meta property="og:title"/, path);
    assert.match(html, /<meta name="twitter:title"/, path);
    assert.ok(html.includes('data-description="' + description + '"'), path + " root carries the description for client navigation");
  }
});

test("the shared chrome marks the current top-level section", async () => {
  const features = await (await fetch(BASE + "/features/ssr")).text();
  assert.match(features, /<a [^>]*href="\/features"[^>]*class="primary-nav__link is-active"[^>]*aria-current="true"/);
  assert.match(features, /<a href="\/features\/ssr" class="sidebar-link is-active"[^>]*aria-current="page"/);

  const docs = await (await fetch(BASE + "/docs/api/rpc")).text();
  assert.match(docs, /<a [^>]*href="\/docs"[^>]*class="primary-nav__link is-active"[^>]*aria-current="true"/);
  assert.match(docs, /<a href="\/docs\/api\/rpc" class="sidebar-link is-active"[^>]*aria-current="page"/);

  const home = await (await fetch(BASE + "/")).text();
  assert.match(home, /<a class="skip-link" href="#main">Skip to content<\/a>/);
  assert.match(home, /<nav aria-label="Primary" class="primary-nav">/);
});

test("internal links on public pages resolve without a 404", async () => {
  const hrefs = new Set();

  for (const path of PUBLIC_PAGES) {
    const html = await (await fetch(BASE + path)).text();

    for (const href of internalHrefs(html)) {
      hrefs.add(href);
    }
  }

  // These routes serve non-HTML resources but should still be reachable.
  const allowed = new Set([...PUBLIC_PAGES, "/stream", "/sitemap.xml", "/llms.txt", "/llms-full.txt"]);

  for (const href of hrefs) {
    const response = await fetch(BASE + href);
    await response.arrayBuffer();

    assert.ok(response.status < 400, pathFor(href) + " returned " + response.status);
    if (!allowed.has(href) && !href.startsWith("/__assets/") && !href.startsWith("/__r4/")) {
      assert.equal(response.status, 200, href);
    }
  }
});

function pathFor(href) {
  return "internal link " + href;
}

test("home page links to the main entry points and explains the alpha status", async () => {
  const html = await (await fetch(BASE + "/")).text();

  for (const href of ["/docs/getting-started", "/why", "/features", "/architecture", "/benchmarks", "/migrate", "/demo", "/faq"]) {
    assert.ok(html.includes('href="' + href + '"'), "home links to " + href);
  }

  assert.match(html, /0\.0\.1-alpha\.5/);
  assert.match(html, /No Node server in the request path/);
  assert.match(html, /No React download without an island/);
  assert.match(html, /Hydrate only the islands/);
});

test("crawler endpoints are generated from the same page metadata", async () => {
  const sitemap = await fetch(BASE + "/sitemap.xml");
  const sitemapBody = await sitemap.text();

  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers.get("content-type") ?? "", /^application\/xml/);
  assert.equal((sitemapBody.match(/<url>/g) ?? []).length, PUBLIC_PAGES.length + 1);

  for (const path of [...PUBLIC_PAGES, "/stream"]) {
    assert.ok(sitemapBody.includes("<loc>" + BASE + path + "</loc>"), path);
  }

  const robots = await (await fetch(BASE + "/robots.txt")).text();
  assert.match(robots, /^User-agent: \*\nAllow: \/\n/m);
  assert.ok(robots.includes("Sitemap: " + BASE + "/sitemap.xml"));

  const llms = await fetch(BASE + "/llms.txt");
  const llmsBody = await llms.text();
  assert.equal(llms.status, 200);
  assert.match(llms.headers.get("content-type") ?? "", /^text\/plain/);
  assert.ok(llmsBody.startsWith("# r4\n"));
  assert.ok(llmsBody.includes("0.0.1-alpha.5"));
  assert.ok(llmsBody.includes("## Features"));
  assert.ok(llmsBody.includes("## Docs and API"));
  assert.ok(llmsBody.includes("## Migration guides"));
  assert.ok(llmsBody.includes("## Notes for agents"));

  for (const path of CONTENT_ROUTES) {
    assert.ok(sitemapBody.includes(path), "sitemap includes " + path);
    assert.ok(llmsBody.includes("](" + BASE + path + ")"), "llms.txt includes " + path);
  }
});

test("crawler endpoints honour the forwarded origin and stay cacheable", async () => {
  const sitemap = await fetch(BASE + "/sitemap.xml", {
    headers: {
      "x-forwarded-host": "docs.example.test",
      "x-forwarded-proto": "https",
    },
  });
  const body = await sitemap.text();

  assert.ok(body.includes("<loc>https://docs.example.test/</loc>"));
  assert.equal(sitemap.headers.get("cache-control"), "public, max-age=3600, stale-while-revalidate=3600");
});

test("server-only source, bundles, content modules, and the build script are not published", async () => {
  const map = await (await fetch(BASE + "/__assets/import-map.json")).json();
  const keys = Object.keys(map.imports);

  for (const forbidden of [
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
    const response = await fetch(BASE + forbidden);
    await response.text();
    assert.equal(response.status, 404, forbidden);
  }

  for (const key of keys) {
    assert.doesNotMatch(key, /\/web\/(pages|layouts|components|content|lib)\//, key);
    assert.doesNotMatch(key, /\/server(\.|$)|\/build\.mjs|\/bundle(\.|$)|\/\.r4\/manifest\.json$/, key);
  }

  // The island modules, the shared React wrapper, and the generated typed RPC
  // client are still published and importable.
  assert.ok(keys.some(key => key.includes("/web/islands/counter")));
  assert.ok(keys.some(key => key.includes("/web/islands/greet")));
  assert.ok(keys.some(key => key.includes("/.r4/rpc")));
  assert.ok(keys.includes("react-dom/client"));
});

test("section pages share the docs shell and prev/next navigation", async () => {
  const docs = await (await fetch(BASE + "/docs/getting-started")).text();

  assert.match(docs, /<nav class="crumbs" aria-label="Breadcrumb">/);
  assert.match(docs, /<aside class="doc-sidebar" aria-label="Docs navigation">/);
  assert.match(docs, /<aside class="page-toc" aria-label="On this page">/);
  assert.match(docs, /<nav class="pager" aria-label="Previous and next pages">/);
  assert.match(docs, /href="\/docs"/);
  assert.match(docs, /href="\/docs\/routing"/);

  const feature = await (await fetch(BASE + "/features/ssr")).text();
  assert.match(feature, /<aside class="doc-sidebar" aria-label="Features navigation">/);
  assert.match(feature, /href="\/architecture"/);
});

test("redesigned pages open with a short summary, stay bounded, and show diagrams", async () => {
  const diagramPaths = new Set([
    "/features/ssr",
    "/features/islands",
    "/features/caching",
    "/features/rpc",
    "/features/assets",
    "/features/delivery",
    "/architecture",
  ]);

  for (const path of CONTENT_ROUTES) {
    const html = await (await fetch(BASE + path)).text();
    assert.equal((html.match(/class="page-summary"/g) ?? []).length, 1, path + " has one In short summary");
    assert.match(html, /class="page-summary__label">In short</, path);

    const summary = /<div class="page-summary__body">([\s\S]*?)<\/div>/.exec(html)?.[1] ?? "";
    const bullets = (summary.match(/<li>/g) ?? []).length;
    assert.ok(bullets >= 2 && bullets <= 4, path + " summary has 2–4 bullets, got " + bullets);

    const h2Ids = [...html.matchAll(/<h2[^>]* id="([^"]+)"/g)].map(match => match[1]);
    assert.ok(h2Ids.length >= 2 && h2Ids.length <= 5, path + " stays to 2–5 sections");
    for (const id of h2Ids) {
      assert.ok(html.includes('href="#' + id + '"'), path + " TOC links " + id);
    }

    if (diagramPaths.has(path)) {
      assert.match(html, /class="diagram"[\s\S]*?<svg role="img" aria-label="[^"]+"/, path + " diagram");
    }

    const main = html.slice(html.indexOf("<main"));
    const text = main
      .replace(/<script[\s\S]*?<\/script>/g, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&[a-z#0-9]+;/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const evidencePages = new Set(["/architecture", "/benchmarks"]);
    const budget = path.startsWith("/docs/api/") || evidencePages.has(path) ? 10_000 : 8_000;
    assert.ok(text.length <= budget, path + " text is " + text.length + " chars, budget " + budget);
  }

  const home = await (await fetch(BASE + "/")).text();
  assert.match(home, /class="diagram"[\s\S]*?<svg role="img" aria-label="[^"]+"/, "home explains the request path visually");
});

test("architecture explains N-isolate scaling and benchmarks report CPU and memory", async () => {
  const architecture = await (await fetch(BASE + "/architecture")).text();
  assert.ok(architecture.includes('id="scale"'), "architecture scaling section");
  assert.match(architecture, /href="#scale"/, "architecture TOC links scaling");
  assert.ok(architecture.includes("Node-style async concurrency"), "architecture names Tokio async concurrency");
  assert.ok(architecture.includes("N V8 isolate lanes"), "architecture shows N isolate lanes");
  assert.ok(architecture.includes("R4_RENDER_WORKERS"), "architecture names the lane setting");
  assert.ok(architecture.includes("one OS thread + one isolate per lane"), "architecture states per-lane ownership");

  const benchmarks = await (await fetch(BASE + "/benchmarks")).text();
  assert.ok(benchmarks.includes('id="cpu-memory"'), "benchmark CPU/RSS section");
  assert.match(benchmarks, /href="#cpu-memory"/, "benchmarks TOC links CPU/RSS");
  assert.ok(benchmarks.includes("CPU ms/request"), "benchmarks label CPU per request");
  assert.ok(benchmarks.includes("Peak RSS (MiB)"), "benchmarks label peak RSS");
  assert.ok(benchmarks.includes("136.8") && benchmarks.includes("291.1"), "benchmarks carry measured RSS");
  assert.ok(benchmarks.includes("0.135") && benchmarks.includes("0.145"), "benchmarks carry CPU per request");
});

test("guide pages carry copy-ready AI prompts", async () => {
  const promptPaths = new Set([
    "/docs/getting-started",
    "/docs/cli",
    "/migrate/nextjs",
    "/migrate/react-router",
    "/migrate/tanstack-start",
    "/migrate/vite-react",
  ]);

  for (const path of CONTENT_ROUTES) {
    const html = await (await fetch(BASE + path)).text();
    const prompts = (html.match(/data-agent-prompt=/g) ?? []).length;

    if (promptPaths.has(path)) {
      assert.equal(prompts, 1, path + " has one AI prompt");
      assert.match(html, /<h2 id="ai-prompt">Prompt for your coding agent<\/h2>/, path);
      assert.match(html, /href="#ai-prompt"/, path + " TOC links its AI prompt");
      assert.match(html, /data-copy-prompt=/, path + " exposes the copy control");
      assert.ok(html.includes("https://r4js.motss.workers.dev" + path + ".md"), path + " prompt links its guide");
      assert.ok(html.includes("https://r4js.motss.workers.dev/llms-full.txt"), path + " prompt links the full guide");
      assert.ok(html.includes("Do not invent APIs or upgrade dependencies."), path + " prompt sets boundaries");
    } else {
      assert.equal(prompts, 0, path + " does not carry an AI prompt");
    }
  }
});

test("llms-full.txt is a complete, origin-aware plain-text guide", async () => {
  const response = await fetch(BASE + "/llms-full.txt");
  const body = await response.text();

  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/markdown/);
  assert.ok(body.startsWith("# r4 — the whole guide in one file"));
  assert.ok(body.includes("Canonical site: " + BASE));
  assert.ok(body.includes(BASE + "/docs/getting-started"));
  assert.ok(body.includes("not a drop-in replacement"));
  assert.ok(body.includes("## The short version"));
  assert.ok(body.includes("## AI prompts for coding agents"));
  assert.ok(body.includes(BASE + "/docs/getting-started.md"));
  assert.ok(body.includes("## What is not here"));

  const forwarded = await fetch(BASE + "/llms-full.txt", {
    headers: { "x-forwarded-host": "docs.example.test", "x-forwarded-proto": "https" },
  });
  const forwardedBody = await forwarded.text();
  assert.ok(forwardedBody.includes("Canonical site: https://docs.example.test"));
  assert.ok(forwardedBody.includes("https://docs.example.test/docs/getting-started"));
  assert.ok(!forwardedBody.includes("{{ORIGIN}}"));

  const llms = await (await fetch(BASE + "/llms.txt")).text();
  assert.ok(llms.includes("](" + BASE + "/llms-full.txt)"));
});

test("the document advertises the plain-text index as an alternate", async () => {
  const html = await (await fetch(BASE + "/")).text();
  assert.match(html, /<link rel="alternate" type="text\/markdown" href="\/llms.txt"\/>/);
});
