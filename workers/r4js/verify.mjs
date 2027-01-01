import { chromium } from "playwright";

const base = (process.argv[2] ?? process.env.CF_VERIFY_URL ?? "https://r4js.motss.workers.dev").replace(/\/$/, "");
const origin = new URL(base).origin;
const httpOnly = process.argv.includes("--http-only");
const failures = [];
const checks = [];
const UA = "r4js-deploy-verifier/1.0";

function pass(name, detail = "") {
  checks.push({ name, detail });
  console.log("PASS " + name + (detail ? " — " + detail : ""));
}

function fail(name, error) {
  failures.push({ name, error: String(error?.message ?? error) });
  console.error("FAIL " + name + " — " + (error?.message ?? error));
}

async function check(name, fn) {
  try {
    const detail = await fn();
    pass(name, detail ?? "");
  } catch (error) {
    fail(name, error);
  }
}

function expect(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function get(path, init = {}) {
  return fetch(origin + path, {
    ...init,
    headers: { "user-agent": UA, ...(init.headers ?? {}) },
  });
}

async function text(path, init) {
  const response = await get(path, init);
  return { response, body: await response.text() };
}

async function json(path, init) {
  const response = await get(path, init);
  return { response, body: await response.json() };
}

const routeManifest = await json("/routes.json");
const pagePaths = routeManifest.body.routes.map(route => route.path);
const allHtmlPaths = [...pagePaths, "/stream"];

await check("health endpoint", async () => {
  const { response, body } = await json("/api/health");

  expect(response.status === 200, "status " + response.status);
  expect(body.status === "ok", "status body");
  expect(typeof body.version === "string" && body.version.length > 0, "version");
  expect(Number.isFinite(body.uptimeSeconds) && body.uptimeSeconds >= 0 && body.uptimeSeconds < 86400 * 30, "uptimeSeconds " + body.uptimeSeconds);
  expect(Number.isFinite(body.timestamp), "timestamp");
  return "version " + body.version;
});

await check("metrics endpoint", async () => {
  const { response, body } = await json("/api/metrics");

  expect(response.status === 200, "status " + response.status);
  expect(typeof body.renderer?.renders === "number", "renderer.renders");
  expect(typeof body.cache?.hits === "number", "cache.hits");
  return "renders " + body.renderer.renders + ", cache hits " + body.cache.hits;
});

await check("native BFF endpoints", async () => {
  const hello = await text("/api/hello?name=Ada");
  expect(hello.response.status === 200 && hello.body === "Hello, Ada, from native Axum", "hello response: " + hello.body.slice(0, 80));

  const echo = await json("/api/echo", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message: "  hi  " }),
  });
  expect(echo.response.status === 200 && echo.body.message === "hi" && echo.body.length === 2, "echo response");

  const empty = await json("/api/echo", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message: "   " }),
  });
  expect(empty.response.status === 422 && empty.body.error?.code === "empty_message", "empty echo response");

  const healthz = await text("/healthz");
  expect(healthz.response.status === 200 && healthz.body.includes("ok"), "healthz");
  const metrics = await text("/metrics");
  expect(metrics.body.includes("r4_cache_hits"), "prometheus metrics");
  return "hello, echo, healthz, metrics";
});

await check("typed RPC route", async () => {
  const headers = {
    "content-type": "application/json",
    authorization: "Bearer r4",
    "x-csrf-token": "r4",
  };
  const ok = await json("/_rpc/bff.greet", { method: "POST", headers, body: JSON.stringify({ name: "Ada" }) });
  expect(ok.response.status === 200 && ok.body.ok === true, "success status/envelope");
  expect(ok.body.data.message === "Hello, Ada, from typed RPC", "success message");
  expect(ok.response.headers.get("cache-control") === "no-store", "no-store");

  const empty = await json("/_rpc/bff.greet", { method: "POST", headers, body: JSON.stringify({ name: "   " }) });
  expect(empty.response.status === 400 && empty.body.ok === false, "validation status/envelope");
  expect(empty.body.error.code === "bad_request" && empty.body.error.message === "name must not be empty", "validation error");

  const unknown = await json("/_rpc/bff.nope", { method: "POST", headers, body: "{}" });
  expect(unknown.response.status === 404 && unknown.body.error.code === "not_found", "unknown method");

  const noType = await json("/_rpc/bff.greet", {
    method: "POST",
    headers: { authorization: "Bearer r4", "x-csrf-token": "r4" },
    body: JSON.stringify({ name: "Ada" }),
  });
  expect(noType.response.status === 415 && noType.body.error.code === "bad_request", "content-type guard");
  return "success, validation, unknown method, 415";
});

await check("manifest, metadata and security headers", async () => {
  expect(pagePaths.length === 31, "expected 31 manifest pages, got " + pagePaths.length);
  expect(pagePaths.includes("/") && pagePaths.includes("/demo") && pagePaths.includes("/docs/api/rpc"), "manifest keys");
  expect(!pagePaths.includes("/stream"), "stream is outside manifest");

  const home = await text("/");
  for (const header of ["content-security-policy", "x-content-type-options", "x-frame-options", "referrer-policy", "permissions-policy", "cross-origin-opener-policy", "cross-origin-resource-policy"]) {
    expect(Boolean(home.response.headers.get(header)), "missing " + header);
  }
  expect((home.response.headers.get("cache-control") ?? "").includes("public, max-age=120"), "home cache control");
  expect((home.response.headers.get("content-security-policy") ?? "").includes("script-src 'self' 'sha256-"), "CSP hash");
  return "31 manifest pages; CSP and security headers present";
});

await check("every page renders with unique metadata", async () => {
  const titles = new Set();
  const descriptions = new Set();

  for (const path of allHtmlPaths) {
    const { response, body } = await text(path);
    expect(response.status === 200, path + " status " + response.status);
    expect((response.headers.get("content-type") ?? "").startsWith("text/html"), path + " content-type");
    expect(/<main\b/.test(body), path + " missing main");
    if (path !== "/stream") {
      expect(/<main class="site-main" id="main">/.test(body), path + " missing site main");
    }
    const title = /<title>([^<]+)<\/title>/.exec(body)?.[1];
    expect(Boolean(title), path + " missing title");
    expect(!titles.has(title), path + " duplicate title " + title);
    titles.add(title);

    // /stream is the bare framework streaming demo, not a layout page: it has
    // a title but no meta description or site chrome.
    if (path !== "/stream") {
      expect(/<meta name="description" content="[^"]+"/.test(body), path + " missing description");
      const description = /<meta name="description" content="([^"]+)"/.exec(body)?.[1];
      expect(!descriptions.has(description), path + " duplicate description");
      descriptions.add(description);
    }

    if (path === "/demo") {
      expect((body.match(/data-island="/g) ?? []).length === 3, "/demo island count");
    } else {
      expect(!/data-island="[^"]+"/.test(body), path + " has an island marker");
    }
  }
  return allHtmlPaths.length + " HTML routes checked";
});

await check("redesigned pages lead with a summary and use diagrams", async () => {
  const contentPaths = pagePaths.filter(path => path !== "/" && path !== "/demo");
  const diagramPages = pagePaths.filter(path => path.startsWith("/features/") || path === "/architecture");
  const promptPaths = new Set([
    "/docs/getting-started",
    "/docs/cli",
    "/migrate/nextjs",
    "/migrate/react-router",
    "/migrate/tanstack-start",
    "/migrate/vite-react",
  ]);
  let diagrams = 0;

  for (const path of contentPaths) {
    const body = (await text(path)).body;
    expect((body.match(/class="page-summary"/g) ?? []).length === 1, path + " page-summary count");
    const summary = /<div class="page-summary__body">([\s\S]*?)<\/div>/.exec(body)?.[1] ?? "";
    const bullets = (summary.match(/<li>/g) ?? []).length;
    expect(bullets >= 2 && bullets <= 4, path + " summary bullets " + bullets);
    const h1Count = (body.match(/<h1\b/g) ?? []).length;
    expect(h1Count === 1, path + " h1 count " + h1Count);
    const h2Ids = [...body.matchAll(/<h2[^>]* id="([^"]+)"/g)].map(match => match[1]);
    expect(h2Ids.length >= 2 && h2Ids.length <= 5, path + " h2 count " + h2Ids.length);
    if (promptPaths.has(path)) {
      expect((body.match(/data-agent-prompt=/g) ?? []).length === 1, path + " AI prompt count");
      const promptId = body.indexOf('id="ai-prompt"');
      const promptBlock = body.slice(promptId, promptId + 2500);
      expect(promptId > -1, path + " AI prompt heading");
      expect(body.includes('href="#ai-prompt"'), path + " AI prompt TOC link");
      expect(promptBlock.includes("https://r4js.motss.workers.dev" + path + ".md"), path + " AI prompt guide link");
      expect(promptBlock.includes("https://r4js.motss.workers.dev/llms-full.txt"), path + " AI prompt full-guide link");
    } else {
      expect(!body.includes("data-agent-prompt="), path + " unexpected AI prompt");
    }
    if (path === "/architecture") {
      expect(body.includes('id="scale"'), "architecture scaling section");
      expect(body.includes("Node-style async concurrency"), "architecture Tokio concurrency");
      expect(body.includes("N V8 isolate lanes"), "architecture N isolate lanes");
      expect(body.includes("R4_RENDER_WORKERS"), "architecture lane setting");
    }
    if (path === "/benchmarks") {
      expect(body.includes('id="cpu-memory"'), "benchmark CPU/RSS section");
      expect(body.includes("CPU ms/request"), "benchmark CPU per request column");
      expect(body.includes("Peak RSS (MiB)"), "benchmark peak RSS column");
      expect(body.includes("136.8") && body.includes("291.1"), "benchmark measured RSS values");
    }
    const tocCount = (body.match(/class="page-toc"|<details class="mobile-toc"/g) ?? []).length;
    expect(tocCount === 2, path + " toc shells");
    for (const id of h2Ids) {
      expect(body.includes('href="#' + id + '"'), path + " TOC link for " + id);
    }

    if (diagramPages.includes(path)) {
      diagrams += 1;
      expect(/class="diagram"[\s\S]*?<svg role="img" aria-label="[^"]+"/.test(body), path + " diagram");
    }
  }

  const home = (await text("/")).body;
  expect((home.match(/class="diagram"/g) ?? []).length === 1, "home diagram count");
  diagrams += 1;
  return contentPaths.length + " content pages with 2–4 bullet summaries; " + diagrams + " diagrams; " + promptPaths.size + " guide AI prompts";
});

await check("markdown mirrors, content negotiation and agent discovery", async () => {
  const guide = await text("/docs/getting-started.md");
  expect(guide.response.status === 200, "markdown guide status");
  expect((guide.response.headers.get("content-type") ?? "").startsWith("text/markdown"), "markdown guide content-type");
  expect(guide.body.startsWith("# Get started\n"), "markdown guide heading");
  expect(guide.body.includes("## In short") && guide.body.includes("## Run it"), "markdown guide sections");
  expect(guide.body.includes("bash"), "markdown code block");
  expect(guide.body.includes("## Prompt for your coding agent"), "markdown guide AI prompt heading");
  expect(guide.body.includes("Read https://r4js.motss.workers.dev/docs/getting-started.md"), "markdown guide AI prompt text");

  const index = await text("/index.md");
  expect(index.response.status === 200 && index.body.includes("# Render React in Rust. Hydrate only the islands."), "index.md");
  expect(index.body.includes("## One request. Three clear boundaries."), "index.md sections");
  expect(index.body.includes("> **Diagram.**"), "index.md diagram description");

  const negotiated = await text("/docs/api/rpc", { headers: { accept: "text/markdown" } });
  expect(negotiated.response.status === 200, "negotiated markdown status");
  expect((negotiated.response.headers.get("content-type") ?? "").startsWith("text/markdown"), "negotiated content-type");
  expect(negotiated.body.startsWith("# Typed RPC, access and sessions\n"), "negotiated markdown heading");
  expect((negotiated.response.headers.get("vary") ?? "").toLowerCase().includes("accept"), "negotiated Vary Accept");
  const refused = await text("/docs/api/rpc", { headers: { accept: "text/markdown;q=0" } });
  expect((refused.response.headers.get("content-type") ?? "").startsWith("text/html"), "q=0 stays HTML");

  const page = await text("/");
  const linkHeader = page.response.headers.get("link") ?? "";
  expect(linkHeader.includes('</index.md>; rel="alternate"; type="text/markdown"'), "markdown Link alternate");
  expect((page.response.headers.get("vary") ?? "").toLowerCase().includes("accept"), "Vary Accept");

  const full = await text("/llms-full.txt");
  expect(full.response.status === 200, "llms-full status");
  expect((full.response.headers.get("content-type") ?? "").startsWith("text/markdown"), "llms-full content-type");
  expect(full.body.startsWith("# r4 — the whole guide in one file"), "llms-full heading");
  expect(full.body.includes("Canonical site: " + origin), "llms-full honours origin");
  expect(full.body.includes(origin + "/docs/getting-started") && full.body.includes("not a drop-in replacement"), "llms-full content");

  const llms = await text("/llms.txt");
  expect(llms.body.includes("## Markdown on this host"), "llms.txt markdown note");
  expect(llms.body.includes(origin + "/docs/getting-started.md"), "llms.txt markdown example origin");
  return "31 markdown mirrors; .md, Accept negotiation, Link alternate, llms-full.txt";
});

await check("crawler and agent endpoints", async () => {
  const robots = await text("/robots.txt");
  expect(robots.body.includes("Sitemap: " + origin + "/sitemap.xml"), "robots sitemap origin");
  const sitemap = await text("/sitemap.xml");
  expect(sitemap.body.includes("<loc>" + origin + "/</loc>"), "sitemap home origin");
  expect((sitemap.body.match(/<url>/g) ?? []).length === allHtmlPaths.length, "sitemap url count");
  const llms = await text("/llms.txt");
  expect(llms.body.startsWith("# r4") && llms.body.includes(origin + "/docs/api"), "llms content");
  expect(llms.body.includes(origin + "/llms-full.txt"), "llms links the complete guide");
  return "robots, sitemap, llms, llms-full honour " + origin;
});

await check("404 page is dynamic and snapshot internals stay private", async () => {
  const missing = await text("/no-such-page-" + Date.now());
  expect(missing.response.status === 404, "missing status");
  expect(missing.body.includes("That path is not in the manifest."), "404 content");
  expect(missing.body.includes("<code>/no-such-page-"), "404 path substitution");
  expect((missing.response.headers.get("cache-control") ?? "").includes("no-store"), "404 no-store");

  for (const hidden of ["/__pages/home.html", "/__crawlers/robots.txt", "/__markdown/home.md", "/__assets/bundle.js", "/__assets/web/pages/home.tsx"]) {
    const r = await text(hidden);
    expect(r.response.status === 404, hidden + " status " + r.response.status);
    expect(r.body.includes("That path is not in the manifest."), hidden + " did not return the 404 page");
  }
  return "dynamic path; five blocked snapshot/internal paths";
});

await check("stable and fingerprinted assets use the right cache policy", async () => {
  const routes = await text("/routes.json");
  expect(routes.response.headers.get("cache-control") === "no-cache", "stable routes cache-control");
  const versioned = /<script type="module" src="(\/__r4\/router\.[0-9a-f]{16}\.js)"/.exec((await text("/")).body)?.[1];
  expect(Boolean(versioned), "versioned router link");
  const router = await get(versioned);
  expect(router.status === 200 && router.headers.get("cache-control") === "public, max-age=31536000, immutable", "hashed router cache-control");
  const css = /<link rel="stylesheet" href="([^"]+)"/.exec((await text("/")).body)?.[1];
  const cssResponse = await get(css);
  expect(cssResponse.status === 200 && (cssResponse.headers.get("content-type") ?? "").startsWith("text/css"), "stylesheet response");
  expect(cssResponse.headers.get("cache-control") === "public, max-age=31536000, immutable", "stylesheet cache-control");
  return "no-cache stable / immutable fingerprinted";
});

await check("official r4 brand and theme assets", async () => {
  const html = (await text("/")).body;
  expect(html.includes('src="/r4-logo.png"'), "official r4 logo in chrome");
  expect(!/icon\.svg|logo\.svg|R4 \+ React/.test(html), "old invented logo references");
  expect(html.includes('src="/theme.js"') && html.includes('data-theme-toggle=""'), "theme script and toggle");
  expect(html.includes('name="color-scheme" content="light dark"'), "color-scheme meta");

  const logo = await get("/r4-logo.png");
  expect(logo.status === 200 && (logo.headers.get("content-type") ?? "").startsWith("image/png"), "official logo response");
  expect((logo.headers.get("cache-control") ?? "").includes("max-age=86400"), "official logo cache-control");
  const theme = await text("/theme.js");
  expect(theme.response.status === 200, "theme.js status");
  expect(theme.body.includes("document.startViewTransition") && theme.body.includes("localStorage"), "theme.js behaviour");

  for (const gone of ["/icon.svg", "/logo.svg"]) {
    expect((await get(gone)).status === 404, gone + " should be gone");
  }
  return "official r4 logo (no R4 + React); theme.js and toggle present";
});

if (!httpOnly) {
  const browser = await chromium.launch();

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    const errors = [];
    const islandRequests = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => {
      if (message.type() === "error" && !/favicon|404 \(Not Found\)|status of 404/i.test(message.text())) {
        errors.push(message.text());
      }
    });
    page.on("request", request => {
      const url = request.url();
      if (url.includes("/__assets/npm/") || url.includes("islands-client") || url.includes("/web/islands/")) {
        islandRequests.push(new URL(url).pathname);
      }
    });

    await check("browser: home is island-free and makes zero React/island requests", async () => {
      await page.goto(base + "/", { waitUntil: "networkidle" });
      const h1 = page.getByRole("heading", { level: 1 });
      await h1.waitFor();
      expect((await h1.textContent()).includes("Render React in Rust"), "home heading");
      expect((await h1.textContent()).includes("Hydrate only the islands"), "home heading second line");
      expect((await page.locator(".diagram svg[role='img']").count()) >= 1, "home diagram");
      expect((await page.locator("[data-island]").count()) === 0, "home islands");
      expect(islandRequests.length === 0, "home requested " + islandRequests.join(", "));
      return "h1 + 0 islands + 0 island requests";
    });

    await check("browser: dark mode follows the system and the toggle uses a view transition", async () => {
      const dark = await browser.newContext({
        viewport: { width: 1440, height: 1000 },
        colorScheme: "dark",
      });
      const darkPage = await dark.newPage();

      try {
        await darkPage.goto(base + "/", { waitUntil: "networkidle" });
        await darkPage.locator("html[data-theme='dark']").waitFor();
        expect((await darkPage.locator(".site-header .brand img").getAttribute("src")) === "/r4-logo.png", "official logo in dark chrome");
        const name = await darkPage.getByRole("button", { name: "Switch color theme" }).count();
        expect(name === 1, "dark toggle accessible name");
        const bg = await darkPage.evaluate(() => getComputedStyle(document.body).backgroundColor);
        expect(bg === "rgb(10, 11, 13)", "dark background " + bg);

        await darkPage.evaluate(() => {
          window.__vt = 0;
          const original = document.startViewTransition?.bind(document);
          if (original) {
            document.startViewTransition = callback => {
              window.__vt += 1;
              return original(callback);
            };
          }
        });

        await darkPage.getByRole("button", { name: "Switch color theme" }).click();
        await darkPage.locator("html[data-theme='light']").waitFor();
        expect((await darkPage.evaluate(() => window.__vt)) === 1, "document.startViewTransition not used");
        expect((await darkPage.evaluate(() => localStorage.getItem("r4-theme"))) === "light", "theme persistence");

        await darkPage.reload({ waitUntil: "networkidle" });
        await darkPage.locator("html[data-theme='light']").waitFor();
        return "system dark, toggle, persistence, one view transition";
      } finally {
        await dark.close();
      }
    });

    await check("browser: demo hydrates all three islands and interactions work", async () => {
      await page.goto(base + "/demo", { waitUntil: "networkidle" });
      await page.locator("[data-island='counter'][data-hydrated]").waitFor({ timeout: 15000 });
      await page.locator("[data-island='greet'][data-hydrated]").waitFor({ timeout: 15000 });
      await page.locator("[data-island='bff'][data-hydrated]").waitFor({ timeout: 15000 });
      await page.locator("[data-island='bff'] .api-panel").waitFor({ timeout: 15000 });

      const button = page.getByRole("button", { name: /Count:/ });
      expect((await button.textContent()).includes("Count: 0"), "counter initial");
      await button.click();
      expect((await button.textContent()).includes("Count: 1"), "counter after click");

      await page.getByLabel("Name to greet").fill("Ada");
      await page.getByRole("button", { name: "Call bff.greet" }).click();
      await page.locator(".rpc-result").filter({ hasText: "Hello, Ada, from typed RPC" }).waitFor({ timeout: 10000 });

      const status = await page.locator("[data-island='bff'] .api-panel__status").textContent();
      expect(status.includes("ok"), "BFF status " + status);
      return "counter, typed RPC, BFF health panel; island modules " + new Set(islandRequests).size;
    });

    await check("browser: client navigation swaps HTML and history", async () => {
      const primary = page.getByRole("navigation", { name: "Primary" });
      await Promise.all([
        page.waitForURL(base + "/features"),
        primary.getByRole("link", { name: "Features", exact: true }).click(),
      ]);
      await page.getByRole("heading", { level: 1 }).filter({ hasText: "Features in r4 0.0.1-alpha.5" }).waitFor();
      expect(new URL(page.url()).pathname === "/features", "URL after nav");
      expect((await primary.locator(".is-active").textContent()) === "Features", "active header link");
      expect((await page.locator("[data-island]").count()) === 0, "features page islands");

      await Promise.all([page.waitForURL(base + "/demo"), page.goBack()]);
      await page.locator("[data-island='counter'][data-hydrated]").waitFor();
      expect(new URL(page.url()).pathname === "/demo", "URL after goBack");
      return "features nav, active state, back to demo";
    });

    await check("browser: no runtime or console errors", async () => {
      expect(errors.length === 0, "browser errors: " + errors.join(" | "));
      expect(islandRequests.length > 0, "demo did not request any island modules");
      return "none";
    });

    await check("browser: 404 page has status and visible content", async () => {
      const response = await page.goto(base + "/definitely-not-here", { waitUntil: "domcontentloaded" });
      expect(response?.status() === 404, "404 status " + response?.status());
      await page.getByRole("heading", { level: 1 }).filter({ hasText: "That path is not in the manifest." }).waitFor();
      return "status 404 + heading";
    });

    await check("browser: mobile layout has no horizontal overflow", async () => {
      const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      const mobilePage = await mobile.newPage();

      for (const path of [...pagePaths, "/stream"]) {
        await mobilePage.goto(base + path, { waitUntil: "networkidle" });
        if (path === "/demo") {
          await mobilePage.locator("[data-island='bff'] .api-panel").waitFor({ timeout: 15000 });
        }
        const metrics = await mobilePage.evaluate(() => ({
          width: document.documentElement.clientWidth,
          scroll: document.documentElement.scrollWidth,
          h1: document.querySelectorAll("h1").length,
        }));
        expect(metrics.scroll <= metrics.width + 1, path + " overflows " + metrics.scroll + " > " + metrics.width);
        if (path !== "/stream") {
          expect(metrics.h1 === 1, path + " h1 count " + metrics.h1);
        }
      }

      await mobile.close();
      return "all 31 manifest pages + /stream at 390px";
    });

    await context.close();
  } finally {
    await browser.close();
  }
}

console.log(JSON.stringify({ base, checks: checks.length, failures }, null, 2));

if (failures.length > 0) {
  process.exitCode = 1;
}
