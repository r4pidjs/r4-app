import { expect, test } from "@playwright/test";

test("end to end: home → live islands → features → 404", async ({ page }) => {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];

  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error" && !/favicon|status of 404|404 \(Not Found\)/i.test(message.text())) {
      consoleErrors.push(message.text());
    }
  });

  // 1. The home page is server-rendered HTML with no island markers.
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Render React in Rust");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Hydrate only the islands");
  expect(await page.locator("[data-island]").count()).toBe(0);

  const probe = await page.evaluate(() => {
    const current = window as {
      __probe?: string;
      __viewTransitions?: number;
    };

    current.__probe = "kept";
    current.__viewTransitions = 0;

    const doc = document as Document & {
      startViewTransition?: (callback: () => void) => { finished: Promise<void> };
    };
    const original = doc.startViewTransition;

    if (typeof original === "function") {
      doc.startViewTransition = callback => {
        current.__viewTransitions = (current.__viewTransitions ?? 0) + 1;
        return original.call(doc, callback);
      };
    }

    return { supported: typeof original === "function" };
  });

  await expect(page).toHaveScreenshot("flow-1-home.png");

  // 2. The hero link client-navigates to the only page that hydrates islands.
  await page.getByRole("link", { name: "Try the live demo" }).click();
  await expect(page).toHaveURL(/\/demo$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Three islands. Everything else is HTML.");
  await page.locator("[data-island='counter'][data-hydrated]").waitFor();
  await page.locator("[data-island='greet'][data-hydrated]").waitFor();
  await page.locator("[data-island='bff'][data-hydrated]").waitFor();
  await page.locator("[data-island='bff'] .api-panel").waitFor();

  expect(await page.evaluate(() => (window as { __probe?: string }).__probe)).toBe("kept");
  expect(
    await page.evaluate(() => (window as { __viewTransitions?: number }).__viewTransitions ?? 0),
  ).toBe(probe.supported ? 1 : 0);

  const count = page.getByRole("button", { name: /Count:/ });
  await expect(count).toHaveText("Count: 0");
  await count.click();
  await count.click();
  await expect(count).toHaveText("Count: 2");

  await expect(page.locator("[data-island='bff'] .api-panel__status")).toContainText("ok");

  await page.getByLabel("Name to greet").fill("Ada");
  await page.getByRole("button", { name: "Call bff.greet" }).click();
  await expect(page.locator(".rpc-result")).toHaveText("Hello, Ada, from typed RPC");

  await expect(page).toHaveScreenshot("flow-2-demo.png", {
    mask: [page.locator("[data-vrt-mask]")],
    maskColor: "#0b1420",
  });

  // 3. Navigating to a feature swaps the full chrome and returns to island-free HTML.
  const primary = page.getByRole("navigation", { name: "Primary" });
  await primary.getByRole("link", { name: "Features", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Features in r4 0.0.1-alpha.5");
  await expect(page).toHaveURL(/\/features$/);
  expect(await page.evaluate(() => (window as { __probe?: string }).__probe)).toBe("kept");
  expect(await page.locator("[data-island]").count()).toBe(0);
  await expect(primary.locator(".is-active")).toHaveText("Features");
  await expect(page).toHaveScreenshot("flow-3-features.png");

  expect(pageErrors, JSON.stringify(pageErrors, null, 2)).toEqual([]);
  expect(consoleErrors, JSON.stringify(consoleErrors, null, 2)).toEqual([]);

  // 4. Unknown paths still render the Rust 404 page with status 404.
  const response = await page.goto("/missing");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("That path is not in the manifest.");
  await expect(page.getByText("Nothing is routed at /missing.")).toBeVisible();
  await expect(page).toHaveScreenshot("flow-4-not-found.png");

  expect(pageErrors, JSON.stringify(pageErrors, null, 2)).toEqual([]);
});
