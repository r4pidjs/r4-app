import { expect, test } from "@playwright/test";

test.describe("mobile layout", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("mobile home", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Render React in Rust");
    await expect(page).toHaveScreenshot("home-mobile.png");
  });

  test("mobile getting started", async ({ page }) => {
    await page.goto("/docs/getting-started");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Get started");
    await expect(page).toHaveScreenshot("getting-started-mobile.png");
  });

  test("mobile demo", async ({ page }) => {
    await page.goto("/demo");
    await page.locator("[data-island='bff'] .api-panel").waitFor();
    await expect(page).toHaveScreenshot("demo-mobile.png", {
      mask: [page.locator("[data-vrt-mask]")],
      maskColor: "#0b1420",
    });
  });

  test("mobile menu opens, navigates client-side, and closes with the new root", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Open navigation menu").click();
    await expect(page.getByRole("navigation", { name: "Mobile" })).toBeVisible();

    await page.evaluate(() => {
      (window as { __mobileProbe?: string }).__mobileProbe = "kept";
    });

    await page.getByRole("navigation", { name: "Mobile" }).getByRole("link", { name: "Features", exact: true }).click();
    await expect(page).toHaveURL(/\/features$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Features in r4 0.0.1-alpha.5");
    expect(
      await page.evaluate(() => (window as { __mobileProbe?: string }).__mobileProbe),
    ).toBe("kept");
    await expect(page.locator(".mobile-menu")).not.toHaveAttribute("open", "");
  });
});
