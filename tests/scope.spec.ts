import { test, expect } from "@playwright/test";

test("mock review binds allowed IDs in stable order to one campaign and save is idempotent", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("checkbox")).toHaveCount(15);
  const result = await page.evaluate(async () => {
    const scope = "/mock/v1/organizations/alder/campaigns/renewals";
    const post = async (endpoint: string, body: object, token = "") => {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": token },
        body: JSON.stringify(body),
      });
      return { status: response.status, body: await response.json() };
    };
    const filters = { business: "", consent: "", interest: "", analysis: "", city: "" };
    const leads = (await post(scope + "/audience/search", { filters, page: 1 })).body.items;
    const request = (ids: string[], prefix = scope) =>
      post(prefix + "/audience/reviews", {
        selection: { mode: "ids", ids },
        brief: { goal: "Example", instructions: "Example" },
      });
    const [first, second, missing, , blocked] = leads.map((lead: { id: string }) => lead.id);
    const ids = [first, second];
    const review = await request([second, first]);
    const { token, leads: resolved } = review.body;
    const save = (list: string[], prefix = scope) =>
      post(prefix + "/drafts", { token, leadIds: list }, token);
    const foreignOrg = scope.replace("alder", "linden");
    const wrongCampaign = scope.replace("renewals", "follow-up");
    const controls = [
      (await request([])).status,
      (await request([first, first])).status,
      (await request([missing])).status,
      (await request([blocked])).status,
      (await request(ids, foreignOrg)).status,
      (await request(ids, wrongCampaign)).status,
      (await save(ids, foreignOrg)).status,
      (await save(ids, wrongCampaign)).status,
      (await save([second, first])).status,
    ];
    const initial = await save(ids);
    const replay = await save(ids);
    return {
      controls,
      ids,
      resolved: resolved.map((lead: { id: string }) => lead.id),
      initial: initial.status,
      replay: replay.status,
      same: initial.body.id === replay.body.id,
      stored: replay.body.leadIds,
    };
  });
  expect(result.controls).toEqual([422, 422, 422, 422, 422, 422, 403, 403, 409]);
  expect(result.resolved).toEqual(result.ids);
  expect(result.stored).toEqual(result.ids);
  expect(result).toMatchObject({ initial: 201, replay: 200, same: true });
});

test("all-match review spans pages, excludes blocked rows, and honors individual exclusions", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Select all matches" }).click();
  await expect(page.getByText("41 selected", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByRole("checkbox", { name: /AL-1016/ })).toBeDisabled();
  const row = page.getByRole("checkbox", { name: /AL-1018/ });
  await expect(row).toBeChecked();
  await row.uncheck();
  await page.getByRole("button", { name: "Review draft" }).click();
  await expect(page.getByRole("heading", { name: "40 selected" })).toBeVisible();
  const ids = new Set<string>();
  for (let current = 1; current <= 3; current++) {
    const table = page.getByRole("table", { name: "Reviewed leads" });
    await expect(table.getByText("Do not call")).toHaveCount(0);
    await expect(table.getByText("Missing consent")).toHaveCount(0);
    for (const ref of await table.getByText(/^AL-\d+$/).allTextContents()) ids.add(ref);
    if (current < 3) await page.getByRole("button", { name: "Next page" }).click();
  }
  expect(ids.size).toBe(40);
  expect(ids.has("AL-1018")).toBe(false);
});

test("replace-selection confirmation is explicit and cancellable", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Select this page" }).click();
  const replace = page.getByRole("button", { name: "Select all matches" });
  page.once("dialog", (dialog) => dialog.dismiss());
  await replace.click();
  await expect(page.getByText("12 selected", { exact: true })).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await replace.click();
  await expect(page.getByText("41 selected", { exact: true })).toBeVisible();
});
