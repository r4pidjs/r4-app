import { expect, test } from "@playwright/test";

type ThemeProbe = {
  __vt?: number;
};

declare global {
  interface Window extends ThemeProbe {}
}

test("system dark preference is applied on load", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");

  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", { name: "Switch color theme" })).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(10, 11, 13)");
  expect(await page.locator('meta[name="theme-color"]').getAttribute("content")).toBe("#0a0b0d");
});

test("theme toggle uses a document view transition, respects reduced motion, and persists", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.getByRole("button", { name: "Switch color theme" })).toBeVisible();

  expect(await page.evaluate(() => typeof document.startViewTransition)).toBe("function");
  await page.evaluate(() => {
    window.__vt = 0;
    const documentWithTransitions = document as Document & {
      startViewTransition: (callback: () => void) => unknown;
    };
    const original = documentWithTransitions.startViewTransition;
    documentWithTransitions.startViewTransition = function (callback) {
      window.__vt = (window.__vt ?? 0) + 1;
      return original.call(document, callback);
    };
  });

  await page.getByRole("button", { name: "Switch color theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", { name: "Switch color theme" })).toBeVisible();
  expect(await page.evaluate(() => window.__vt)).toBe(1);
  expect(await page.evaluate(() => localStorage.getItem("r4-theme"))).toBe("dark");
  expect(await page.locator('meta[name="theme-color"]').getAttribute("content")).toBe("#0a0b0d");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => {
    window.__vt = 0;
  });
  await page.getByRole("button", { name: "Switch color theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(await page.evaluate(() => window.__vt)).toBe(0);

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("theme survives client-side navigation and keeps its accessible label", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Switch color theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Features", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Features in r4 0.0.1-alpha.5");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", { name: "Switch color theme" })).toBeVisible();
});

test.describe("dark visual", () => {
  test.use({ colorScheme: "dark" });

  test("dark home page", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page).toHaveScreenshot("home-dark.png");
  });

  test("dark API reference page", async ({ page }) => {
    await page.goto("/docs/api/assets");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page).toHaveScreenshot("docs-api-assets-dark.png");
  });

  test("dark demo page", async ({ page }) => {
    await page.goto("/demo");
    await page.locator("[data-island='counter'][data-hydrated]").waitFor();
    await page.locator("[data-island='greet'][data-hydrated]").waitFor();
    await page.locator("[data-island='bff'] .api-panel").waitFor();
    await expect(page).toHaveScreenshot("demo-dark.png", {
      mask: [page.locator("[data-vrt-mask]")],
      maskColor: "#0b1420",
    });
  });
});
