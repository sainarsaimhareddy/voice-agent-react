import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const filters = (page: Page) => page.getByRole("searchbox", { name: "Business name" });
const review = (page: Page) => page.getByRole("button", { name: "Review draft" });
const save = (page: Page) => page.getByRole("button", { name: "Save draft" });
const selectPage = (page: Page) => page.getByRole("button", { name: "Select this page" });
const options = { name: "Select all matches" };

async function apply(page: Page, value: string) {
  const disclosure = page.getByRole("button", { name: /Lead discovery filters/ });
  if (
    (await disclosure.isVisible()) &&
    (await disclosure.getAttribute("aria-expanded")) === "false"
  ) {
    await disclosure.click();
  }
  await filters(page).fill(value);
  await page.getByRole("button", { name: "Apply filters" }).click();
}

async function accessible(page: Page) {
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
}

for (const width of [360, 768, 1440]) {
  test(`filter, review and save at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 950 });
    await page.goto("/");
    await expect(page.getByText("Asia/Kolkata")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Service renewals" })).toBeVisible();
    if (width >= 1024) {
      await expect(page.getByRole("link", { name: "Campaigns" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      const filterRail = await page
        .getByRole("complementary", { name: "Lead discovery filters" })
        .boundingBox();
      const results = await page.getByRole("region", { name: "Campaign audience" }).boundingBox();
      expect(
        filterRail && results && Math.abs(filterRail.x + filterRail.width - results.x),
      ).toBeLessThan(2);
    } else {
      await expect(page.getByRole("button", { name: /Lead discovery filters/ })).toHaveAttribute(
        "aria-expanded",
        "false",
      );
    }
    await expect(page.getByRole("checkbox")).toHaveCount(15);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    if (process.env.CAPTURE_DIR)
      await page.screenshot({
        path: process.env.CAPTURE_DIR + "/" + width + ".png",
        fullPage: true,
      });
    await accessible(page);
    await apply(page, "Oak");
    await expect(page).toHaveURL(/business=Oak/);
    await expect(page.getByRole("checkbox")).toHaveCount(7);
    await selectPage(page).click();
    await expect(page.getByText("5 selected")).toBeVisible();
    await page.getByText("Goal and instructions", { exact: false }).first().click();
    await page.getByLabel("Run goal").fill("Confirm renewal dates");
    await review(page).click();
    await expect(page.getByRole("heading", { name: "Confirm renewal dates" })).toBeVisible();
    await expect(page.getByRole("table", { name: "Reviewed leads" }).getByRole("row")).toHaveCount(
      6,
    );
    await expect(page.getByText("Do not call")).toHaveCount(0);
    await expect(page.getByText("Missing consent")).toHaveCount(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await accessible(page);
    if (process.env.CAPTURE_DIR)
      await page.screenshot({ path: process.env.CAPTURE_DIR + "/review-" + width + ".png" });
    await save(page).click();
    await expect(page.getByRole("heading", { name: "Draft saved" })).toBeVisible();
    await expect(page.getByText(/No calls scheduled/)).toBeVisible();
    await accessible(page);
  });
}

test("all matches freezes filters and exclusions; editing returns to that snapshot", async ({
  page,
}) => {
  await page.goto("/");
  await apply(page, "Oak");
  await expect(page.getByRole("checkbox")).toHaveCount(7);
  await page.getByRole("button", options).click();
  await page.getByRole("checkbox", { name: /Ari Shah/ }).uncheck();
  await expect(page.getByText("4 selected")).toBeVisible();
  await apply(page, "Pine");
  await expect(page.getByText("Pine Tools")).toBeVisible();
  await expect(page.getByText("4 selected")).toBeVisible();
  await expect(page.getByRole("checkbox").first()).toBeDisabled();
  await review(page).click();
  await expect(page.getByText("Oak Print")).toBeVisible();
  await expect(page.getByText("Pine Tools")).toHaveCount(0);
  await expect(page.getByText("Oak Supply")).toHaveCount(0);
  await page.getByRole("button", { name: "Edit selection" }).click();
  await expect(filters(page)).toHaveValue("Pine");
  await expect(page.getByText("4 selected")).toBeVisible();

  const scope = "/mock/v1/organizations/alder/campaigns/renewals";
  const reviewed = page.waitForResponse("**" + scope + "/audience/reviews");
  await review(page).click();
  const snapshot = await (await reviewed).json();
  expect(snapshot.leads.map((lead: { reference: string }) => lead.reference)).toEqual([
    "AL-1009",
    "AL-1025",
    "AL-1033",
    "AL-1041",
  ]);
  await expect(page.getByRole("heading", { name: "Review draft" })).toBeFocused();
  const saved = page.waitForResponse("**" + scope + "/drafts");
  await save(page).click();
  const result = await saved;
  expect(result.status()).toBe(201);
  expect(await result.json()).toMatchObject({
    org: "alder",
    campaign: "renewals",
    brief: snapshot.brief,
    leadIds: snapshot.leads.map((lead: { id: string }) => lead.id),
  });
  await expect(page.getByRole("heading", { name: "Draft saved" })).toBeFocused();
});

test("pagination, back, literal filter, no results and reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByText("Page 2 of 4")).toBeVisible();
  await apply(page, "A_%");
  await expect(page.getByRole("checkbox")).toHaveCount(1);
  await expect(page.getByText("A_% Print")).toBeVisible();
  await page.reload();
  await expect(filters(page)).toHaveValue("A_%");
  await apply(page, "absent company");
  await expect(page.getByText(/No matching leads/)).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("checkbox")).toHaveCount(1);
  await page.goBack();
  await expect(page.getByText("Page 2 of 4")).toBeVisible();
});

test("scope changes discard selections, stale pages and local form state", async ({ page }) => {
  await page.goto("/");
  await selectPage(page).click();
  await page.getByRole("combobox", { name: "Campaign" }).selectOption("follow-up");
  await expect(page.getByText("0 selected")).toBeVisible();
  await selectPage(page).click();
  await page.getByRole("combobox", { name: "Organization" }).selectOption("linden");
  await expect(page.getByText("America/New_York")).toBeVisible();
  await expect(page.getByText("0 selected")).toBeVisible();
  await expect(page.getByText("East Oak Supply")).toBeVisible();
  await expect(page.getByText("AL-1001")).toHaveCount(0);
  await page.goBack();
  await expect(page.getByText("Asia/Kolkata")).toBeVisible();
  await expect(page.getByText("0 selected")).toBeVisible();
});

test("permission denial cannot fall back to leads", async ({ page }) => {
  await page.goto("/?scenario=denied");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("permission");
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await expect(review(page)).toBeDisabled();
});

test("version conflict requires explicit re-review before save", async ({ page }) => {
  await page.goto("/?scenario=conflict");
  await selectPage(page).click();
  await review(page).click();
  await save(page).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("changed");
  await expect(save(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Review again" }).click();
  await save(page).click();
  await expect(page.getByRole("heading", { name: "Draft saved" })).toBeVisible();
});

test("keyboard can skip the introduction and reach selection", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.getByRole("button", { name: "Skip introduction" }).press("Enter");
  const lead = page.getByRole("checkbox").first();
  await lead.focus();
  await expect(lead).toBeFocused();
  await page.keyboard.press("Space");
  await expect(lead).toBeChecked();
});
