import { expect, test } from "@playwright/test";

const islandNetwork = (url: string) =>
  url.includes("/__assets/npm/") ||
  url.includes("islands-client") ||
  url.includes("/web/islands/");

test("island-free pages never request React or the island registry", async ({ page }) => {
  const requested: string[] = [];

  page.on("request", request => {
    if (islandNetwork(request.url())) {
      requested.push(request.url());
    }
  });

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Render React in Rust");
  await page.waitForLoadState("networkidle");
  expect(await page.locator("[data-island]").count()).toBe(0);
  expect(requested).toEqual([]);

  await page.goto("/features/ssr");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("React 19 server rendering in Rust");
  await page.waitForLoadState("networkidle");
  expect(await page.locator("[data-island]").count()).toBe(0);
  expect(requested).toEqual([]);
});

test("the demo loads only its three islands plus one shared vendor", async ({ page }) => {
  const requested: string[] = [];

  page.on("request", request => {
    if (islandNetwork(request.url())) {
      requested.push(new URL(request.url()).pathname);
    }
  });

  await page.goto("/demo");
  await page.locator("[data-island='counter'][data-hydrated]").waitFor();
  await page.locator("[data-island='greet'][data-hydrated]").waitFor();
  await page.locator("[data-island='bff'][data-hydrated]").waitFor();
  await page.waitForLoadState("networkidle");

  expect(requested.some(url => url.includes("islands-client"))).toBe(true);
  expect(requested.some(url => url.includes("/web/islands/counter"))).toBe(true);
  expect(requested.some(url => url.includes("/web/islands/greet"))).toBe(true);
  expect(requested.some(url => url.includes("/web/islands/bff"))).toBe(true);
  expect(requested.some(url => url.includes("/npm/vendor"))).toBe(true);
  expect(requested.some(url => url.includes("/web/islands/") && !/counter|greet|bff/.test(url))).toBe(false);
});

test("the counter island hydrates and keeps state", async ({ page }) => {
  await page.goto("/demo");
  await page.locator("[data-island='counter'][data-hydrated]").waitFor();
  const count = page.getByRole("button", { name: /Count:/ });

  await expect(count).toHaveText("Count: 0");
  await count.click();
  await expect(count).toHaveText("Count: 1");
});

test("the BFF island reads the native Axum endpoints", async ({ page }) => {
  await page.goto("/demo");
  await page.locator("[data-island='bff'] .api-panel__path").waitFor();

  const panel = page.locator("[data-island='bff'] .api-panel");
  await expect(panel.locator(".api-panel__path")).toHaveText("GET /api/health");
  await expect(panel.locator(".api-panel__status")).toContainText("ok");
  await expect(panel.locator(".api-panel__stats")).toContainText("app version");
  await expect(panel.locator(".api-panel__stats")).toContainText("cache hits");
});

test("the typed RPC island calls the generated client and shows success and validation", async ({ page }) => {
  await page.goto("/demo");
  await page.locator("[data-island='greet'][data-hydrated]").waitFor();

  const input = page.getByLabel("Name to greet");
  const result = page.locator(".rpc-result");

  await input.fill("Ada");
  await page.getByRole("button", { name: "Call bff.greet" }).click();
  await expect(result).toHaveText("Hello, Ada, from typed RPC");
  await expect(page.locator(".rpc-result--error")).toHaveCount(0);

  await input.fill("   ");
  await page.getByRole("button", { name: "Call bff.greet" }).click();
  await expect(result).toHaveClass(/rpc-result--error/);
  await expect(result).toHaveText("name must not be empty");
});

test("client navigation swaps server HTML without a page reload", async ({ page }) => {
  await page.goto("/");

  await page.evaluate(() => {
    (window as { __probe?: string }).__probe = "kept";
  });

  const primary = page.getByRole("navigation", { name: "Primary" });
  await primary.getByRole("link", { name: "Features", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Features in r4 0.0.1-alpha.5");
  await expect(page).toHaveURL(/\/features$/);
  expect(await page.evaluate(() => (window as { __probe?: string }).__probe)).toBe("kept");
  await expect(primary.locator(".is-active")).toHaveText("Features");

  await page.getByRole("banner").getByRole("link", { name: "r4 home" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Render React in Rust");
  await expect(page).toHaveURL(/\/$/);
  expect(await page.evaluate(() => (window as { __probe?: string }).__probe)).toBe("kept");
});

test("client navigation refreshes per-page description and social metadata", async ({ page }) => {
  await page.goto("/");
  const description = page.locator('meta[name="description"]');
  const homeDescription = await description.getAttribute("content");
  await expect(page).toHaveTitle("r4 — Rust SSR for React 19");

  const primary = page.getByRole("navigation", { name: "Primary" });
  await primary.getByRole("link", { name: "Docs", exact: true }).click();
  await expect(page).toHaveURL(/\/docs$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Documentation");
  await expect(page).toHaveTitle("Documentation — r4");
  const docsDescription = await description.getAttribute("content");
  expect(docsDescription).not.toBe(homeDescription);
  expect(docsDescription).toContain("Documentation for r4");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "Documentation — r4");
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", docsDescription ?? "");
  await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute("content", "Documentation — r4");
  await expect(page.locator('meta[name="twitter:description"]')).toHaveAttribute("content", docsDescription ?? "");

  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page).toHaveTitle("r4 — Rust SSR for React 19");
  await expect(description).toHaveAttribute("content", homeDescription ?? "");
});

test("browser back and forward replay client navigation", async ({ page }) => {
  await page.goto("/");

  const primary = page.getByRole("navigation", { name: "Primary" });

  await primary.getByRole("link", { name: "Features", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Features in r4 0.0.1-alpha.5");

  await primary.getByRole("link", { name: "Docs", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Documentation");
  await expect(page).toHaveURL(/\/docs$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/features$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Features in r4 0.0.1-alpha.5");

  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Render React in Rust");

  await page.goForward();
  await expect(page).toHaveURL(/\/features$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Features in r4 0.0.1-alpha.5");
});

test("guide AI prompt is visible and Copy prompt copies its exact text", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/docs/getting-started");

  await expect(page.locator("h2#ai-prompt")).toHaveText("Prompt for your coding agent");
  const prompt = page.locator("[data-agent-prompt] .agent-prompt__text");
  await expect(prompt).toBeVisible();
  const text = (await prompt.innerText()).trim();
  expect(text).toContain("Read https://r4js.motss.workers.dev/docs/getting-started.md");

  const copy = page.getByRole("button", { name: "Copy prompt" });
  await expect(copy).toBeVisible();
  await copy.click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect((await page.evaluate(() => navigator.clipboard.readText())).trim()).toBe(text);
});

test("prompt copy feedback resets independently per button", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/docs/getting-started");

  const prompt = page.locator("[data-agent-prompt]");
  await prompt.evaluate(node => node.insertAdjacentHTML("afterend", node.outerHTML));

  const buttons = page.getByRole("button", { name: "Copy prompt" });
  await expect(buttons).toHaveCount(2);
  await buttons.nth(0).click();
  await buttons.nth(1).click();
  await expect(page.getByRole("button", { name: "Copied" })).toHaveCount(2);
  await expect(buttons).toHaveCount(2, { timeout: 5000 });
});

test("the counter responds to keyboard activation", async ({ page }) => {
  await page.goto("/demo");
  await page.locator("[data-island='counter'][data-hydrated]").waitFor();
  const count = page.getByRole("button", { name: /Count:/ });

  await count.focus();
  await page.keyboard.press("Enter");
  await expect(count).toHaveText("Count: 1");
});
