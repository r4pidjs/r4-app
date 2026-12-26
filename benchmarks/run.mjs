#!/usr/bin/env node
/*
 * Benchmark the r4 app in its current build.
 *
 *   node benchmarks/run.mjs --label r4-alpha.2
 *   node benchmarks/run.mjs --label r4-alpha.3
 *
 * The runner records two independent signals:
 *
 *   lighthouse  Lighthouse mobile + desktop scores and Core Web Vitals
 *               for fresh SSR renders and for a warm ISR cache hit.
 *   load        HTTP throughput and latency from `oha` for uncached SSR,
 *               cached SSR, streamed SSR, a native Axum endpoint, and a
 *               fingerprinted stylesheet.
 *
 * Every load sample starts a fresh release server and warms it with the same
 * request before the measured window. Lighthouse runs one discarded warm-up
 * and then takes the median of three measured runs. Raw Lighthouse reports,
 * oha JSON, and server logs go under .tmp/benchmarks/<label>/ (gitignored).
 * A compact summary is written to benchmarks/results/<label>.json.
 *
 * Requirements: a release build (cargo build --release --bin app), the app's
 * generated web assets (`pnpm build`), `oha` on PATH, Lighthouse installed at
 * .tmp/lighthouse (npm install --prefix .tmp/lighthouse lighthouse), and a
 * Chrome/Chromium binary (CHROME_PATH or Playwright's cached Chromium).
 */

import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  createWriteStream,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { arch, cpus, homedir, platform, release, totalmem } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const appDir = join(root, "app");

const LIGHTHOUSE_SCENARIOS = [
  {
    name: "mobile-home",
    formFactor: "mobile",
    path: "/",
    cacheBust: true,
    description: "Home page, fresh SSR render (unique query per run)",
  },
  {
    name: "mobile-home-cached",
    formFactor: "mobile",
    path: "/",
    cacheBust: false,
    description: "Home page after the ISR page cache was warmed",
  },
  {
    name: "mobile-about",
    formFactor: "mobile",
    path: "/about",
    cacheBust: true,
    description: "About page, fresh SSR render (unique query per run)",
  },
  {
    name: "mobile-stream",
    formFactor: "mobile",
    path: "/stream",
    cacheBust: true,
    description: "Streamed SSR page (unique query per run)",
  },
  {
    name: "desktop-home",
    formFactor: "desktop",
    path: "/",
    cacheBust: true,
    description: "Home page, desktop preset, fresh SSR render",
  },
];

const LOAD_SCENARIOS = [
  {
    name: "ssr-uncached",
    description: "GET / with a fresh 12-character query value per request (SSR, ISR miss)",
    useRandomQuery: true,
  },
  {
    name: "ssr-cached",
    description: "GET / after one prime request, so every measured hit is an ISR cache hit",
    prime: true,
  },
  {
    name: "stream",
    description: "GET /stream (streamed SSR on every request)",
    path: "/stream",
  },
  {
    name: "api-health",
    description: "GET /api/health (native Axum handler, no renderer)",
    path: "/api/health",
  },
  {
    name: "static-stylesheet",
    description: "GET the fingerprinted stylesheet from /__assets/import-map.json",
    stylesheet: true,
  },
];

const CHROME_FLAGS = "--headless=new --no-sandbox --disable-gpu --hide-scrollbars";

function parseArgs(argv) {
  const out = {};

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (!arg.startsWith("--")) {
      throw new Error("unexpected argument: " + arg);
    }

    const equals = arg.indexOf("=");

    if (equals !== -1) {
      out[arg.slice(2, equals)] = arg.slice(equals + 1);
      continue;
    }

    const key = arg.slice(2);
    const next = argv[index + 1];

    if (next === undefined || next.startsWith("--")) {
      out[key] = true;
    } else {
      out[key] = next;
      index += 1;
    }
  }

  return out;
}

function round(value, digits = 2) {
  if (typeof value !== "number" || !Number.isFinite(value)) return value;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function median(values) {
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);

  if (sorted.length % 2 === 1) return sorted[middle];
  return (sorted[middle - 1] + sorted[middle]) / 2;
}

function medianRecord(runs) {
  const out = {};

  for (const key of Object.keys(runs[0])) {
    const values = runs.map(run => run[key]).filter(value => typeof value === "number" && Number.isFinite(value));

    if (values.length > 0) out[key] = round(median(values), 4);
  }

  return out;
}

function commandResult(command, argv) {
  const result = spawnSync(command, argv, { encoding: "utf8" });
  if (result.status !== 0) return null;
  return result.stdout.trim();
}

function git(args) {
  const result = spawnSync("git", args, { cwd: root, encoding: "utf8" });
  return result.status === 0 ? result.stdout.trim() : null;
}

function sha256(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

function fileInfo(path) {
  return { bytes: statSync(path).size, sha256: sha256(path) };
}

function findChrome(requested) {
  const candidates = [
    requested,
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }

  const playwrightRoot = join(homedir(), "Library", "Caches", "ms-playwright");

  if (existsSync(playwrightRoot)) {
    const entries = readdirSync(playwrightRoot).filter(name => name.startsWith("chromium-")).sort().reverse();

    for (const entry of entries) {
      const base = join(playwrightRoot, entry);

      for (const child of readdirSync(base)) {
        const dir = join(base, child);

        if (!statSync(dir).isDirectory()) continue;

        for (const rel of [
          "Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
          "chrome",
          "chrome-linux64/chrome",
        ]) {
          const candidate = join(dir, rel);

          if (existsSync(candidate)) return candidate;
        }
      }
    }
  }

  throw new Error("Chrome not found. Set CHROME_PATH to a Chrome or Chromium binary.");
}

function readR4Pins() {
  const cargo = readFileSync(join(appDir, "Cargo.toml"), "utf8");
  const packageJson = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const workspace = readFileSync(join(root, "pnpm-workspace.yaml"), "utf8");
  const cargoTag = /r4\s*=\s*\{[^}]*tag\s*=\s*"([^"]+)"/.exec(cargo)?.[1] ?? null;
  const workspaceAlpha = [...workspace.matchAll(/@r4pidjs\/[^@\s]+@([0-9A-Za-z.\-]+)/g)].map(match => match[1]);

  return {
    cargoTag,
    npm: packageJson.devDependencies?.["@r4pidjs/r4"] ?? null,
    workspaceReleaseAgeExclusions: [...new Set(workspaceAlpha)],
  };
}

const args = parseArgs(process.argv.slice(2));
const label = args.label ?? "run";
const port = Number(args.port ?? 4500);
const outDir = resolve(root, args.out ?? join(".tmp", "benchmarks", label));
const summaryPath = resolve(root, args.summary ?? join("benchmarks", "results", label + ".json"));
const appBin = resolve(root, args["app-bin"] ?? join("target", "release", "app"));
const lighthouseCli = resolve(
  root,
  args["lighthouse-cli"] ?? join(".tmp", "lighthouse", "node_modules", "lighthouse", "cli", "index.js"),
);
const lighthouseRuns = Number(args["lighthouse-runs"] ?? 3);
const loadRuns = Number(args["load-runs"] ?? 3);
const connections = Number(args.connections ?? 16);
const loadDuration = args["load-duration"] ?? "10s";
const loadWarmup = args["load-warmup"] ?? "2s";
const lighthouseOnly = args["lighthouse-scenarios"] ? String(args["lighthouse-scenarios"]).split(",") : null;
const loadOnly = args["load-scenarios"] ? String(args["load-scenarios"]).split(",") : null;
const skipLighthouse = Boolean(args["skip-lighthouse"]);
const skipLoad = Boolean(args["skip-load"]);
const base = "http://127.0.0.1:" + port;

if (!existsSync(appBin)) {
  throw new Error("release binary not found at " + appBin + ". Run `CARGO_TARGET_DIR=target cargo build --release --manifest-path app/Cargo.toml --bin app` first.");
}
if (!existsSync(join(appDir, ".r4", "manifest.json"))) {
  throw new Error("app build manifest missing. Run `pnpm build` first.");
}

mkdirSync(outDir, { recursive: true });
mkdirSync(join(outDir, "logs"), { recursive: true });
mkdirSync(join(outDir, "lighthouse"), { recursive: true });
mkdirSync(join(outDir, "load"), { recursive: true });
mkdirSync(dirname(summaryPath), { recursive: true });

const chromePath = skipLighthouse ? null : findChrome(args["chrome-path"]);
if (!skipLighthouse && !existsSync(lighthouseCli)) {
  throw new Error("Lighthouse CLI not found at " + lighthouseCli + ". Install it with `npm install --prefix .tmp/lighthouse lighthouse`.");
}

const environment = {
  os: platform() + " " + release(),
  arch: arch(),
  cpu: cpus()[0]?.model?.trim() ?? "unknown",
  logicalCpus: cpus().length,
  memoryBytes: totalmem(),
  node: process.version,
  pnpm: commandResult("pnpm", ["--version"]),
  cargo: commandResult("cargo", ["--version"]),
  rustc: commandResult("rustc", ["--version"]),
  oha: commandResult("oha", ["--version"]),
  lighthouse: skipLighthouse ? null : commandResult(process.execPath, [lighthouseCli, "--version"]),
  chrome: skipLighthouse ? null : commandResult(chromePath, ["--version"]),
  chromePath,
  renderWorkersEnv: process.env.R4_RENDER_WORKERS ?? null,
};

console.log("[bench] label=" + label + " base=" + base + " out=" + relative(root, outDir));
console.log("[bench] r4 pins: " + JSON.stringify(readR4Pins()));

/* ------------------------------------------------------------------------- */
/* Server lifecycle                                                          */
/* ------------------------------------------------------------------------- */

let serverSequence = 0;

async function startServer() {
  serverSequence += 1;
  const logPath = join(outDir, "logs", "server-" + String(serverSequence).padStart(2, "0") + ".log");
  const logStream = createWriteStream(logPath);
  const env = { ...process.env, PORT: String(port) };

  for (const key of ["R4_DEV", "R4_BUNDLE_PATH", "R4_ASSET_DIR", "R4_ASSET_MANIFEST"]) delete env[key];

  const startedAt = performance.now();
  const child = spawn(appBin, [], { cwd: appDir, env, stdio: ["ignore", "pipe", "pipe"] });
  let log = "";
  let exited = false;

  child.stdout.on("data", chunk => {
    log += chunk;
    logStream.write(chunk);
  });
  child.stderr.on("data", chunk => {
    log += chunk;
    logStream.write(chunk);
  });
  child.once("exit", () => {
    exited = true;
  });

  const deadline = Date.now() + 60000;
  let healthy = false;

  while (Date.now() < deadline) {
    if (exited) {
      logStream.end();
      throw new Error("server exited before becoming healthy:\n" + log.slice(-3000));
    }

    try {
      const response = await fetch(base + "/api/health", { signal: AbortSignal.timeout(1000) });

      if (response.ok) {
        healthy = true;
        break;
      }
    } catch {
      // Still booting its V8 workers.
    }

    await delay(50);
  }

  if (!healthy) {
    child.kill("SIGKILL");
    logStream.end();
    throw new Error("server did not become healthy in 60s:\n" + log.slice(-3000));
  }

  const startupMs = performance.now() - startedAt;

  async function stop() {
    if (!exited) {
      child.kill("SIGTERM");

      const stopDeadline = Date.now() + 10000;

      while (!exited && Date.now() < stopDeadline) await delay(25);

      if (!exited) child.kill("SIGKILL");
    }

    for (let attempt = 0; attempt < 100 && !exited; attempt += 1) await delay(25);
    logStream.end();

    for (let attempt = 0; attempt < 100; attempt += 1) {
      try {
        await fetch(base + "/api/health", { signal: AbortSignal.timeout(300) });
        await delay(25);
      } catch {
        break;
      }
    }
  }

  return { startupMs, stop, logPath };
}

/* ------------------------------------------------------------------------- */
/* Lighthouse                                                               */
/* ------------------------------------------------------------------------- */

function extractLighthouse(report) {
  const score = name => {
    const value = report.categories?.[name]?.score;
    return typeof value === "number" ? Math.round(value * 100) : null;
  };
  const audit = id => report.audits?.[id]?.numericValue ?? null;

  return {
    performance: score("performance"),
    accessibility: score("accessibility"),
    bestPractices: score("best-practices"),
    seo: score("seo"),
    fcpMs: round(audit("first-contentful-paint"), 1),
    lcpMs: round(audit("largest-contentful-paint"), 1),
    tbtMs: round(audit("total-blocking-time"), 1),
    cls: round(audit("cumulative-layout-shift"), 4),
    speedIndexMs: round(audit("speed-index"), 1),
    serverResponseTimeMs: round(audit("server-response-time"), 1),
    totalByteWeightBytes: audit("total-byte-weight"),
  };
}

const lighthouseSpecs = LIGHTHOUSE_SCENARIOS.filter(
  scenario => !lighthouseOnly || lighthouseOnly.includes(scenario.name),
);

async function runLighthouseSuite() {
  const scenarios = {};
  const server = await startServer();

  try {
    for (const scenario of lighthouseSpecs) {
      const stamp = Date.now().toString(36);
      const makeUrl = phase => {
        if (!scenario.cacheBust) return base + scenario.path;
        const separator = scenario.path.includes("?") ? "&" : "?";
        return base + scenario.path + separator + "lh=" + encodeURIComponent(scenario.name + "-" + stamp + "-" + phase);
      };
      const lighthouseTarget = (url, outputBase, label) => {
        const outputPath = join(outDir, "lighthouse", outputBase + ".json");
        const argv = [
          lighthouseCli,
          url,
          "--quiet",
          "--output=json",
          "--output-path=" + outputPath,
          "--only-categories=performance,accessibility,best-practices,seo",
          "--chrome-flags=" + CHROME_FLAGS,
        ];

        if (scenario.formFactor === "desktop") argv.push("--preset=desktop");

        const result = spawnSync(process.execPath, argv, {
          encoding: "utf8",
          timeout: 300000,
          maxBuffer: 20 * 1024 * 1024,
          env: { ...process.env, CHROME_PATH: chromePath },
        });

        if (result.error) throw result.error;
        if (result.status !== 0) {
          throw new Error("lighthouse failed for " + label + " (status " + result.status + "): " + (result.stderr ?? "").slice(-2000));
        }
        if (!existsSync(outputPath)) throw new Error("lighthouse did not write " + outputPath);

        const report = JSON.parse(readFileSync(outputPath, "utf8"));

        if (report.runtimeError) {
          throw new Error("lighthouse runtime error for " + label + ": " + JSON.stringify(report.runtimeError));
        }

        return extractLighthouse(report);
      };

      console.log("[lighthouse] " + scenario.name + " warm-up");
      lighthouseTarget(makeUrl("warmup"), scenario.name + "-warmup", scenario.name + " warm-up");

      const runs = [];

      for (let index = 0; index < lighthouseRuns; index += 1) {
        const tag = "run" + (index + 1);

        console.log("[lighthouse] " + scenario.name + " " + tag + "/" + lighthouseRuns);
        runs.push(lighthouseTarget(makeUrl(tag), scenario.name + "-" + (index + 1), scenario.name + " " + tag));
      }

      scenarios[scenario.name] = {
        description: scenario.description,
        formFactor: scenario.formFactor,
        path: scenario.path,
        cacheBust: scenario.cacheBust,
        runs,
        median: medianRecord(runs),
      };
    }
  } finally {
    await server.stop();
  }

  return {
    tool: environment.lighthouse,
    chrome: environment.chrome,
    runs: lighthouseRuns,
    warmupRunsDiscarded: 1,
    scenarios,
  };
}

/* ------------------------------------------------------------------------- */
/* Load with oha                                                             */
/* ------------------------------------------------------------------------- */

function parsePrometheus(text) {
  const values = {};

  for (const line of text.split("\n")) {
    const match = /^(r4_[a-z_]+)\s+([0-9]+(?:\.[0-9]+)?)$/.exec(line.trim());

    if (match) values[match[1]] = Number(match[2]);
  }

  return values;
}

async function readPrometheus() {
  const response = await fetch(base + "/metrics");

  if (!response.ok) throw new Error("GET /metrics returned " + response.status);
  return parsePrometheus(await response.text());
}

function runOha({ target, random, duration, warmup }) {
  const argv = ["--no-tui", "--output-format", "json", "-z", duration, "-c", String(connections), "-w"];

  if (random) argv.push("--rand-regex-url");
  argv.push(target);

  const result = spawnSync("oha", argv, { encoding: "utf8", timeout: 300000, maxBuffer: 50 * 1024 * 1024 });

  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error("oha failed (status " + result.status + "): " + (result.stderr ?? "").slice(-2000));
  }

  let payload;

  try {
    payload = JSON.parse(result.stdout);
  } catch {
    throw new Error("oha did not return JSON: " + result.stdout.slice(0, 1000));
  }

  if (!warmup) {
    const file = join(outDir, "load", targetFileSafe(target) + "-" + Date.now() + ".json");
    writeFileSync(file, JSON.stringify(payload, null, 2) + "\n");
  }

  return payload;
}

function targetFileSafe(target) {
  return target
    .replace(/^https?:\/\/[^/]+\/?/, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60) || "root";
}

function summarizeOha(payload) {
  const status = payload.statusCodeDistribution ?? {};
  const requests = Object.values(status).reduce((total, count) => total + count, 0);

  return {
    requests,
    successRate: payload.summary.successRate,
    rps: round(payload.metrics.requests_per_sec, 1),
    meanMs: round(payload.metrics.latency_ms.mean, 3),
    p50Ms: round(payload.latencyPercentiles.p50 * 1000, 3),
    p95Ms: round(payload.latencyPercentiles.p95 * 1000, 3),
    p99Ms: round(payload.latencyPercentiles.p99 * 1000, 3),
    status,
    errors: payload.errorDistribution ?? {},
  };
}

const loadSpecs = LOAD_SCENARIOS.filter(scenario => !loadOnly || loadOnly.includes(scenario.name));

async function runLoadSuite() {
  const scenarios = {};

  for (const scenario of loadSpecs) {
    const runs = [];

    for (let index = 0; index < loadRuns; index += 1) {
      const server = await startServer();

      try {
        let target;
        let random = false;

        if (scenario.useRandomQuery) {
          target = base + "/\\?bench=[a-z0-9]{12}";
          random = true;
        } else if (scenario.stylesheet) {
          const map = await (await fetch(base + "/__assets/import-map.json")).json();
          target = base + (map.imports?.["/__assets/web/style.css"] ?? "");

          if (!target || target === base) throw new Error("stylesheet missing from import map");
        } else {
          target = base + (scenario.path ?? "/");
        }

        if (scenario.prime) {
          const response = await fetch(target);
          await response.text();
        }

        let warmupTarget = target;

        if (scenario.useRandomQuery) warmupTarget = target; // random URL per request already.

        runOha({ target: warmupTarget, random, duration: loadWarmup, warmup: true });

        const before = await readPrometheus();
        const payload = runOha({ target, random, duration: loadDuration, warmup: false });
        const after = await readPrometheus();
        const summary = summarizeOha(payload);
        const delta = key => (after[key] ?? 0) - (before[key] ?? 0);
        const warnings = [];
        const succeeded = summary.successRate >= 0.999;

        if (!succeeded) warnings.push("successRate=" + summary.successRate);

        if (scenario.useRandomQuery) {
          if (delta("r4_cache_misses") < summary.requests * 0.99) {
            warnings.push("cache misses " + delta("r4_cache_misses") + " < requests " + summary.requests);
          }
        } else if (scenario.prime) {
          if (delta("r4_cache_hits") < summary.requests * 0.99) {
            warnings.push("cache hits " + delta("r4_cache_hits") + " < requests " + summary.requests);
          }
        } else if (scenario.path === "/stream") {
          if (delta("r4_render_renders") < summary.requests * 0.99) {
            warnings.push("renders " + delta("r4_render_renders") + " < requests " + summary.requests);
          }
        } else if (delta("r4_render_renders") !== 0) {
          warnings.push("expected no renders, saw " + delta("r4_render_renders"));
        }

        const record = {
          ...summary,
          peakRssMiB: round((after.r4_process_peak_resident_memory_bytes ?? 0) / (1024 * 1024), 1),
          renders: delta("r4_render_renders"),
          cacheHits: delta("r4_cache_hits"),
          cacheMisses: delta("r4_cache_misses"),
          recycles: after.r4_render_recycles ?? null,
          rejected: after.r4_render_rejected ?? null,
          respawns: after.r4_render_respawns ?? null,
          startupMs: round(server.startupMs, 1),
          warnings,
        };

        if (warnings.length > 0) {
          console.log("[load] " + scenario.name + " run " + (index + 1) + " WARN " + warnings.join("; "));
        }

        console.log(
          "[load] " + scenario.name + " run " + (index + 1) + "/" + loadRuns +
            " rps=" + record.rps + " p50=" + record.p50Ms + "ms p95=" + record.p95Ms +
            "ms p99=" + record.p99Ms + "ms requests=" + record.requests +
            " peakRss=" + record.peakRssMiB + "MiB",
        );

        runs.push(record);
      } finally {
        await server.stop();
      }
    }

    const medians = medianRecord(runs.map(run => ({
      requests: run.requests,
      successRate: run.successRate,
      rps: run.rps,
      meanMs: run.meanMs,
      p50Ms: run.p50Ms,
      p95Ms: run.p95Ms,
      p99Ms: run.p99Ms,
      peakRssMiB: run.peakRssMiB,
      renders: run.renders,
      cacheHits: run.cacheHits,
      cacheMisses: run.cacheMisses,
      recycles: run.recycles,
      rejected: run.rejected,
      respawns: run.respawns,
      startupMs: run.startupMs,
    })));

    scenarios[scenario.name] = {
      description: scenario.description,
      runs,
      median: medians,
    };
  }

  return {
    tool: environment.oha,
    connections,
    duration: loadDuration,
    warmup: loadWarmup,
    runs: loadRuns,
    scenarios,
  };
}

/* ------------------------------------------------------------------------- */
/* Main                                                                      */
/* ------------------------------------------------------------------------- */

const startedAt = new Date();
const summary = {
  schema: 1,
  label,
  generatedAt: startedAt.toISOString(),
  r4: readR4Pins(),
  git: {
    commit: git(["rev-parse", "HEAD"]),
    branch: git(["rev-parse", "--abbrev-ref", "HEAD"]),
    status: git(["status", "--porcelain"]),
  },
  environment,
  artifacts: {
    releaseBinary: { path: relative(root, appBin), ...fileInfo(appBin) },
    serverBundle: { path: "app/bundle.js", ...fileInfo(join(appDir, "bundle.js")) },
    appManifest: { path: "app/.r4/manifest.json", ...fileInfo(join(appDir, ".r4", "manifest.json")) },
  },
  lighthouse: null,
  load: null,
};

if (!skipLighthouse) {
  summary.lighthouse = await runLighthouseSuite();
}

if (!skipLoad) {
  summary.load = await runLoadSuite();
}

summary.elapsedSeconds = round((Date.now() - startedAt.getTime()) / 1000, 1);
writeFileSync(summaryPath, JSON.stringify(summary, null, 2) + "\n");

console.log("[bench] wrote " + relative(root, summaryPath) + " in " + summary.elapsedSeconds + "s");
