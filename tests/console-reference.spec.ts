import { expect, test } from "@playwright/test";

test("launch shows the supplied tree release over the workspace and then removes it", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Skip introduction" })).toBeVisible();
  const canvas = page.getByTestId("leaf-release");
  const splash = page.getByRole("main", { name: "Rosemont introduction" });
  await expect(splash).toHaveAttribute("data-phase", "leaving");
  await expect
    .poll(
      async () =>
        await canvas.evaluate((element) => {
          const layer = element as HTMLCanvasElement;
          const ctx = layer.getContext("2d");
          if (!ctx) return false;
          const start = Math.floor(layer.width * 0.65);
          return ctx
            .getImageData(start, 0, 80, layer.height)
            .data.some((value, index) => index % 4 === 3 && value > 0);
        }),
    )
    .toBe(true);
  await expect(canvas).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Service renewals" })).toBeVisible();
});

test("reduced motion avoids the intro and keyboard reaches scope and filters", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 850 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Service renewals" })).toBeVisible();
  await expect(page.getByTestId("leaf-release")).toHaveCount(0);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await page.getByRole("button", { name: /Lead discovery filters/ }).press("Enter");
  await expect(page.getByRole("searchbox", { name: "Business name" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test("global search follows campaign filters instead of a second data path", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("banner")).toHaveCSS("height", "48px");
  const search = page.getByRole("searchbox", { name: "Search this campaign" });
  await search.fill("Oak");
  await search.press("Enter");
  await expect(page).toHaveURL(/business=Oak/);
  await expect(search).toBeFocused();
  await expect(page.getByRole("searchbox", { name: "Business name" })).toHaveValue("Oak");
  await expect(page.getByRole("checkbox")).toHaveCount(7);
  const filter = page.getByRole("searchbox", { name: "Business name" });
  await filter.fill("Pine");
  await filter.press("Enter");
  await expect(search).toHaveValue("Pine");
  await expect(filter).toBeFocused();
});

test("mobile navigation closes on Escape and restores keyboard focus", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 850 });
  await page.goto("/");
  const menu = page.getByLabel("Workspace navigation");
  await menu.press("Enter");
  await page.keyboard.press("Tab");
  const link = page.getByRole("link", { name: "Campaigns" });
  await expect(link).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(link).toBeHidden();
  await menu.press("Enter");
  await link.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await expect(link).toBeHidden();
});

test("switching to reduced motion interrupts the opening", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.getByTestId("leaf-release")).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByTestId("leaf-release")).toHaveCount(0, { timeout: 1000 });
  await expect(page.getByRole("heading", { name: "Service renewals" })).toBeVisible();
});
