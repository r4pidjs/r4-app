import { expect, test } from "@playwright/test";

test("home page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Render React in Rust");
  await expect(page).toHaveScreenshot("home.png");
});

test("features overview", async ({ page }) => {
  await page.goto("/features");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Features in r4 0.0.1-alpha.5");
  await expect(page).toHaveScreenshot("features.png");
});

test("react ssr feature", async ({ page }) => {
  await page.goto("/features/ssr");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("React 19 server rendering in Rust");
  await expect(page).toHaveScreenshot("feature-ssr.png");
});

test("philosophy page", async ({ page }) => {
  await page.goto("/philosophy");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Design philosophy");
  await expect(page).toHaveScreenshot("philosophy.png");
});

test("benchmarks page", async ({ page }) => {
  await page.goto("/benchmarks");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Benchmarks and method");
  await expect(page).toHaveScreenshot("benchmarks.png");
});

test("getting started guide", async ({ page }) => {
  await page.goto("/docs/getting-started");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Get started");
  await expect(page).toHaveScreenshot("getting-started.png");
});

test("migration hub", async ({ page }) => {
  await page.goto("/migrate");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Migrating a React app to r4");
  await expect(page).toHaveScreenshot("migrate.png");
});

test("compare page", async ({ page }) => {
  await page.goto("/compare");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("r4 compared with five frameworks");
  await expect(page).toHaveScreenshot("compare.png");
});

test("faq page", async ({ page }) => {
  await page.goto("/faq");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("r4 FAQ: status, limits and next steps");
  await expect(page).toHaveScreenshot("faq.png");
});

test("roadmap page", async ({ page }) => {
  await page.goto("/roadmap");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("r4 roadmap: shipped, partial and proposed");
  await expect(page).toHaveScreenshot("roadmap.png");
});

test("about page", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("About this site");
  await expect(page).toHaveScreenshot("about.png");
});

test("live demo page", async ({ page }) => {
  await page.goto("/demo");
  await page.locator("[data-island='counter'][data-hydrated]").waitFor();
  await page.locator("[data-island='greet'][data-hydrated]").waitFor();
  await page.locator("[data-island='bff'] .api-panel").waitFor();
  await expect(page).toHaveScreenshot("demo.png", {
    mask: [page.locator("[data-vrt-mask]")],
    maskColor: "#0b1420",
  });
});

test("streamed page", async ({ page }) => {
  await page.goto("/stream");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Stream");
  await expect(page).toHaveScreenshot("stream.png", { fullPage: true });
});

test("not found page", async ({ page }) => {
  const response = await page.goto("/missing");

  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("That path is not in the manifest.");
  await expect(page).toHaveScreenshot("not-found.png");
});
