import { spawn } from "node:child_process";
import { access, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { parseHTML } from "linkedom";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "../..");
const appRoot = resolve(repoRoot, "app");
const publicDir = resolve(here, "public");
const generatedDir = resolve(here, "src");
const generatedModule = resolve(generatedDir, "site.generated.mjs");
const PORT = Number(process.env.CF_EXPORT_PORT ?? 4496);
const BASE = "http://127.0.0.1:" + PORT;
const PLACEHOLDER_ORIGIN = "https://site.invalid";

const SECURITY_HEADERS = [
  "content-security-policy",
  "x-content-type-options",
  "x-frame-options",
  "referrer-policy",
  "permissions-policy",
  "cross-origin-opener-policy",
  "cross-origin-resource-policy",
];

const ICONS = [
  "/r4-logo.png",
  "/favicon.ico",
  "/apple-touch-icon.png",
  "/apple-touch-icon-precomposed.png",
  "/theme.js",
];

const CRAWLERS = [
  ["/robots.txt", "robots.txt", "text/plain; charset=utf-8"],
  ["/sitemap.xml", "sitemap.xml", "application/xml; charset=utf-8"],
  ["/llms.txt", "llms.txt", "text/plain; charset=utf-8"],
  ["/llms-full.txt", "llms-full.txt", "text/markdown; charset=utf-8"],
];

function fail(message) {
  throw new Error(message);
}

function originExample(path) {
  return "`" + PLACEHOLDER_ORIGIN + path + "`";
}

async function snapshot(path, headers = {}) {
  const response = await fetch(BASE + path, {
    headers: { "accept-encoding": "identity", ...headers },
    redirect: "manual",
  });
  const body = Buffer.from(await response.arrayBuffer());

  return { status: response.status, headers: response.headers, body };
}

function assertOk(result, label) {
  if (result.status !== 200) {
    fail(label + " returned HTTP " + result.status + " (" + result.body.toString("utf8").slice(0, 160) + ")");
  }
}

function pageFile(path) {
  if (path === "/") {
    return "home.html";
  }

  return path.slice(1).replaceAll("/", "-") + ".html";
}

function publicFile(pathname) {
  const clean = new URL(pathname, BASE).pathname;
  const target = resolve(publicDir, "." + clean);

  if (target !== publicDir && !target.startsWith(publicDir + sep)) {
    fail("refusing to write outside the public directory: " + pathname);
  }

  return target;
}

function securityHeaders(response) {
  const headers = {};

  for (const name of SECURITY_HEADERS) {
    const value = response.headers.get(name);

    if (!value) {
      fail("missing security header " + name);
    }

    headers[name] = value;
  }

  return headers;
}

async function writeStatic(path, result) {
  assertOk(result, path);
  const target = publicFile(path);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, result.body);
  return target;
}

function normalizeText(value) {
  return value.replace(/\s+/g, " ").trim();
}

function inline(node) {
  if (node.nodeType === 3) {
    return node.textContent.replace(/\s+/g, " ");
  }

  if (node.nodeType !== 1) {
    return "";
  }

  const tag = node.tagName.toLowerCase();

  if (tag === "script" || tag === "style" || tag === "svg") {
    return "";
  }

  if (tag === "br") {
    return "\n";
  }

  if (tag === "img") {
    return "![" + (node.getAttribute("alt") ?? "") + "](" + (node.getAttribute("src") ?? "") + ")";
  }

  if (tag === "a") {
    const label = headingText(node).replaceAll("]", "\\]");
    const href = node.getAttribute("href") ?? "";
    return href ? "[" + label + "](" + href + ")" : label;
  }

  if (tag === "code") {
    const value = normalizeText(node.textContent).replaceAll("`", "\\`");
    return "`" + value + "`";
  }

  if (tag === "strong" || tag === "b") {
    return "**" + Array.from(node.childNodes).map(inline).join("").trim() + "**";
  }

  if (tag === "em" || tag === "i") {
    return "*" + Array.from(node.childNodes).map(inline).join("").trim() + "*";
  }

  const children = Array.from(node.childNodes).map(inline);
  const hasBlockChild = Array.from(node.children).some(child =>
    /^(h[1-6]|p|div|li|ul|ol|dl|dt|dd|pre|blockquote|figure|table)$/i.test(child.tagName),
  );

  return children.join(hasBlockChild ? " " : "");
}

function headingText(node) {
  return normalizeText(Array.from(node.childNodes).map(inline).join(" "));
}

function codeBlock(node) {
  const pre = node.querySelector("pre");
  const codeNode = pre?.querySelector("code") ?? pre;

  if (!codeNode) {
    return "";
  }

  const code = codeNode.textContent.replace(/^\n+/, "").replace(/\s+$/, "");
  const title = normalizeText(node.querySelector(".codeblock__title")?.textContent ?? "");
  const language = normalizeText(node.querySelector(".codeblock__lang")?.textContent ?? "").toLowerCase();
  const caption = normalizeText(node.querySelector(".codeblock__caption")?.textContent ?? "");
  let longest = 0;

  for (const match of code.matchAll(/`+/g)) {
    longest = Math.max(longest, match[0].length);
  }

  const fence = "`".repeat(Math.max(3, longest + 1));
  const parts = [];

  if (title) {
    parts.push("**" + title + "**");
  }

  parts.push(fence + (language === "text" ? "" : language) + "\n" + code + "\n" + fence);

  if (caption) {
    parts.push(caption);
  }

  return parts.join("\n\n");
}

function tableBlock(node) {
  const rows = Array.from(node.querySelectorAll("tr"));

  if (rows.length === 0) {
    return "";
  }

  const cells = row =>
    Array.from(row.children)
      .filter(cell => /^t[hd]$/i.test(cell.tagName))
      .map(cell => normalizeText(cell.textContent).replaceAll("|", "\\|"));

  const header = cells(rows[0]);
  const lines = [
    "| " + header.join(" | ") + " |",
    "| " + header.map(() => "---").join(" | ") + " |",
  ];

  for (const row of rows.slice(1)) {
    lines.push("| " + cells(row).join(" | ") + " |");
  }

  return lines.join("\n");
}

function diagramBlock(node) {
  const svg = node.querySelector("svg");
  const label = normalizeText(svg?.getAttribute("aria-label") ?? "");
  const caption = normalizeText(node.querySelector("figcaption")?.textContent ?? "");
  const parts = [];

  if (label) {
    parts.push("> **Diagram.** " + label);
  }

  if (caption) {
    parts.push(caption);
  }

  return parts.join("\n\n");
}

function block(node) {
  if (node.nodeType === 3) {
    return normalizeText(node.textContent);
  }

  if (node.nodeType !== 1) {
    return "";
  }

  const tag = node.tagName.toLowerCase();
  const classes = new Set((node.getAttribute("class") ?? "").split(/\s+/));

  if (classes.has("diagram")) {
    return diagramBlock(node);
  }

  if (classes.has("codeblock")) {
    return codeBlock(node);
  }

  if (classes.has("table-wrap")) {
    return tableBlock(node);
  }

  if (classes.has("callout")) {
    const title = normalizeText(node.querySelector(".callout__title")?.textContent ?? "");
    const body = node.querySelector(".callout__content");
    const content = body ? childrenBlock(body) : "";
    const text = (title ? "**" + title + "**\n\n" : "") + content;
    return text
      .split("\n")
      .map(line => (line ? "> " + line : ">"))
      .join("\n");
  }

  if (classes.has("check-list")) {
    return Array.from(node.children)
      .filter(child => child.tagName.toLowerCase() === "li")
      .map(child => "- " + normalizeText(inline(child)))
      .join("\n");
  }

  if (/^h[1-6]$/.test(tag)) {
    const level = Math.min(6, Math.max(1, tag === "h1" ? 1 : Number(tag[1]) - 0));
    return "#".repeat(level) + " " + headingText(node);
  }

  if (tag === "p") {
    const text = normalizeText(inline(node));
    return text;
  }

  if (tag === "ul" || tag === "ol") {
    const items = Array.from(node.children).filter(child => child.tagName.toLowerCase() === "li");

    return items
      .map((item, index) => {
        const prefix = tag === "ol" ? String(index + 1) + ". " : "- ";
        const blockChildren = Array.from(item.children).some(child =>
          ["p", "div", "pre", "ul", "ol", "blockquote", "figure", "table", "h2", "h3", "h4"].includes(
            child.tagName.toLowerCase(),
          ),
        );
        const content = blockChildren ? childrenBlock(item) : normalizeText(inline(item));
        const lines = content.split("\n");

        return prefix + (lines[0] ?? "") + (lines.length > 1 ? "\n" + lines.slice(1).map(line => "  " + line).join("\n") : "");
      })
      .join("\n");
  }

  if (tag === "hr") {
    return "---";
  }

  if (tag === "blockquote") {
    return childrenBlock(node)
      .split("\n")
      .map(line => (line ? "> " + line : ">"))
      .join("\n");
  }

  if (tag === "pre") {
    return "```\n" + node.textContent.replace(/\s+$/, "") + "\n```";
  }

  if (["script", "style", "svg", "button", "form", "select", "input", "textarea", "nav"].includes(tag)) {
    return "";
  }

  if (
    ["div", "section", "article", "main", "header", "footer", "aside", "figure", "details", "dl"].includes(tag)
  ) {
    return childrenBlock(node);
  }

  return normalizeText(inline(node));
}

function childrenBlock(node) {
  return Array.from(node.childNodes)
    .map(block)
    .filter(Boolean)
    .join("\n\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function pageMarkdown(html, path) {
  const { document } = parseHTML(html);
  const docHead = document.querySelector(".doc-head");
  let out = "";

  if (docHead) {
    const h1 = docHead.querySelector("h1");
    const lede = docHead.querySelector(".lede");
    out += "# " + (h1 ? headingText(h1) : path) + "\n\n";

    if (lede) {
      out += normalizeText(inline(lede)) + "\n\n";
    }

    const summary = document.querySelector(".page-summary__body");

    if (summary) {
      out += "## In short\n\n" + childrenBlock(summary) + "\n\n";
    }

    const article = document.querySelector("article.prose");

    if (article) {
      out += childrenBlock(article);
    }
  } else {
    const main = document.querySelector("main");

    if (main) {
      out += childrenBlock(main);
    }
  }

  return out.trim() + "\n";
}

async function main() {
  const binary = resolve(repoRoot, "target/debug/app");

  try {
    await access(binary);
    await access(join(appRoot, "bundle.js"));
  } catch {
    fail("Build the app first: pnpm build && CARGO_TARGET_DIR=target cargo build --manifest-path app/Cargo.toml --bin app");
  }

  await rm(publicDir, { recursive: true, force: true });
  await mkdir(join(publicDir, "__pages"), { recursive: true });
  await mkdir(join(publicDir, "__crawlers"), { recursive: true });
  await mkdir(generatedDir, { recursive: true });

  let stderr = "";
  const server = spawn(binary, [], {
    cwd: appRoot,
    env: { ...process.env, PORT: String(PORT) },
    stdio: ["ignore", "ignore", "pipe"],
  });
  server.stderr.on("data", chunk => {
    stderr += chunk.toString();
  });

  try {
    let healthy = false;

    for (let attempt = 0; attempt < 200; attempt += 1) {
      try {
        const response = await fetch(BASE + "/api/health");

        if (response.ok) {
          healthy = true;
          break;
        }
      } catch {
        // Still booting.
      }

      await delay(100);
    }

    if (!healthy) {
      fail("local r4 server did not start: " + stderr.trim().slice(-500));
    }

    // 1. Snapshot every manifest page, plus the streaming demo, 404 template and crawler files.
    const routesResult = await snapshot("/routes.json");
    assertOk(routesResult, "/routes.json");
    const routes = JSON.parse(routesResult.body.toString("utf8"));
    const pagePaths = routes.routes
      .filter(route => Array.isArray(route.methods) && route.methods.includes("GET"))
      .map(route => route.path);
    const pages = {};
    let sharedHeaders = null;

    for (const path of [...pagePaths, "/stream"]) {
      const result = await snapshot(path);
      assertOk(result, path);
      if (!(result.headers.get("content-type") ?? "").startsWith("text/html")) {
        fail(path + " is not HTML: " + result.headers.get("content-type"));
      }

      const currentHeaders = securityHeaders(result);
      if (sharedHeaders === null) {
        sharedHeaders = currentHeaders;
      } else if (JSON.stringify(currentHeaders) !== JSON.stringify(sharedHeaders)) {
        fail("security headers differ between pages at " + path);
      }

      const file = pageFile(path);
      await writeFile(join(publicDir, "__pages", file), result.body);
      pages[path] = {
        file,
        cacheControl: result.headers.get("cache-control") ?? "public, max-age=0, must-revalidate",
        link: result.headers.get("link") ?? null,
      };
    }

    const notFound = await snapshot("/missing");
    if (notFound.status !== 404) {
      fail("/missing returned " + notFound.status + " instead of 404");
    }
    securityHeaders(notFound);
    await writeFile(join(publicDir, "__pages", "not-found.html"), notFound.body);
    if (notFound.body.toString("utf8").split("/missing").length < 2) {
      fail("404 template does not contain the /missing placeholder");
    }

    // 1b. Markdown mirrors for agents and docs tools. These are derived from the
    // rendered snapshot so they cannot drift from what the page says.
    await mkdir(join(publicDir, "__markdown"), { recursive: true });
    const markdown = {};

    for (const path of pagePaths) {
      const html = await readFile(join(publicDir, "__pages", pageFile(path)), "utf8");
      const file = pageFile(path).replace(/\.html$/, ".md");
      await writeFile(join(publicDir, "__markdown", file), pageMarkdown(html, path));
      markdown[path] = { file };
    }

    // 2. Snapshot every browser asset from the allowlisted import map plus framework entrypoints.
    const importMapResult = await snapshot("/__assets/import-map.json");
    assertOk(importMapResult, "/__assets/import-map.json");
    const importMap = JSON.parse(importMapResult.body.toString("utf8"));
    const homeHtml = (await readFile(join(publicDir, "__pages", pageFile("/")), "utf8"));
    const routerMatch = /<script type="module" src="(\/__r4\/router\.[0-9a-f]{16}\.js)"/.exec(homeHtml);
    const routesMatch = /data-routes="(\/routes\.[0-9a-f]{16}\.json)"/.exec(homeHtml);

    if (!routerMatch || !routesMatch) {
      fail("could not find the versioned router or route manifest in the home HTML");
    }

    const assetPaths = new Set([
      "/__assets/import-map.json",
      "/__r4/router.js",
      "/routes.json",
      ...ICONS,
      routerMatch[1],
      routesMatch[1],
    ]);

    // Fetch the fingerprinted targets, not stable import-map keys. URL-like keys
    // such as /__assets/.r4/rpc are specifier aliases; the server serves their
    // fingerprinted targets, while the alias itself may intentionally 404.
    for (const [key, value] of Object.entries(importMap.imports ?? {})) {
      if (typeof value === "string" && value.startsWith("/")) {
        assetPaths.add(value);
      }
    }

    for (const scope of Object.values(importMap.scopes ?? {})) {
      for (const [key, value] of Object.entries(scope ?? {})) {
        if (typeof value === "string" && value.startsWith("/")) {
          assetPaths.add(value);
        }
      }
    }

    let assetBytes = 0;

    for (const path of [...assetPaths].sort()) {
      const result = await snapshot(path);
      assertOk(result, path);
      await writeStatic(path, result);
      assetBytes += result.body.length;
    }

    // 3. Crawler files are fetched with a placeholder origin and rewritten per request in the Worker.
    const crawlers = {};

    for (const [path, file, contentType] of CRAWLERS) {
      const result = await snapshot(path, {
        "x-forwarded-host": "site.invalid",
        "x-forwarded-proto": "https",
      });
      assertOk(result, path);
      const text = result.body.toString("utf8");

      if (!text.includes(PLACEHOLDER_ORIGIN)) {
        fail(path + " did not use the forwarded placeholder origin");
      }

      let body = result.body;

      if (path === "/llms.txt") {
        // This note is only true on the Worker deployment, where the exporter
        // writes the markdown mirrors and the Worker serves them.
        body = Buffer.from(
          text +
            "\n## Markdown on this host\n\n" +
            "Every page is also served as Markdown. Add .md to a page URL, for example " +
            originExample("/docs/getting-started.md") + ", or request the HTML URL with " +
            "Accept: text/markdown. This file is the index. The full one-file guide is " +
            originExample("/llms-full.txt") + ".\n",
        );
      }

      await writeFile(join(publicDir, "__crawlers", file), body);
      crawlers[path] = {
        file,
        contentType: result.headers.get("content-type") ?? contentType,
        cacheControl: result.headers.get("cache-control") ?? "public, max-age=3600, stale-while-revalidate=3600",
      };
    }

    // 4. Capture Worker-side metadata from the same origin.
    const healthResult = await snapshot("/api/health");
    assertOk(healthResult, "/api/health");
    const health = JSON.parse(healthResult.body.toString("utf8"));
    const site = {
      version: health.version,
      generatedAt: new Date().toISOString(),
      originPlaceholder: PLACEHOLDER_ORIGIN,
      headers: sharedHeaders,
      pages,
      markdown,
      notFound: { file: "not-found.html", cacheControl: "no-store" },
      crawlers,
    };

    await writeFile(
      generatedModule,
      "// Generated by workers/r4js/export.mjs. Do not edit by hand.\n" +
        "export const site = " + JSON.stringify(site, null, 2) + ";\n",
    );

    // Make sure the export captured what browsers need: the HTML references and route endpoints.
    const pageHtmlBytes = (await Promise.all([...pagePaths, "/stream"].map(async path => {
      const file = join(publicDir, "__pages", pageFile(path));
      return (await stat(file)).size;
    }))).reduce((sum, size) => sum + size, 0);
    console.log(JSON.stringify({
      pages: Object.keys(pages).length,
      markdownPages: Object.keys(markdown).length,
      assetPaths: assetPaths.size,
      pageHtmlBytes,
      assetBytes,
      crawlerFiles: Object.keys(crawlers).length,
      publicDir,
      generatedModule,
    }, null, 2));
  } finally {
    server.kill("SIGTERM");
  }
}

main().catch(error => {
  console.error("Cloudflare export failed: " + error.message);
  process.exitCode = 1;
});
