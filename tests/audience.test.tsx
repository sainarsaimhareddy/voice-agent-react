import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { readLocation } from "@/lib/location";
import { clearFilters, localTime } from "@/lib/contracts";
import { makeStore, allMatches, setChecked } from "@/lib/store";
import { LeadTable } from "@/features/audience/LeadTable";
import { fixtureLeads } from "@/mocks/fixtures";

describe("navigation", () => {
  it("preserves literal input on a deep link", () => {
    expect(readLocation(new URLSearchParams("business=A_%25&page=3"))).toEqual({
      org: null,
      campaign: null,
      filters: { ...clearFilters, business: "A_%" },
      page: 3,
    });
  });
  it.each(["page=0", "page=2&page=1", "consent=other", "org=x&org=y"])(
    "does not widen invalid %s",
    (query) => {
      expect(readLocation(new URLSearchParams(query))).toBeNull();
    },
  );
  it("renders the same timestamp in the requested zone", () => {
    expect(localTime("2026-07-01T10:15:00Z", "Asia/Kolkata")).toContain("15:45");
    expect(localTime("2026-07-01T10:15:00Z", "America/New_York")).toContain("06:15");
  });
});

describe("scoped selection", () => {
  it("combines page IDs without duplicates, independent of another app instance", () => {
    const first = makeStore();
    first.dispatch(setChecked({ ids: ["a", "b"], checked: true }));
    first.dispatch(setChecked({ ids: ["b", "c"], checked: true }));
    first.dispatch(setChecked({ ids: ["a"], checked: false }));
    expect(first.getState().selection).toEqual({ mode: "ids", ids: ["b", "c"] });
    expect(makeStore().getState().selection).toEqual({ mode: "ids", ids: [] });
  });
  it("edits only exclusions in an all-match selection", () => {
    const store = makeStore();
    const frozen = {
      mode: "matches" as const,
      filters: { ...clearFilters, business: "Oak" },
      revision: "v1",
      count: 5,
      excluded: [],
    };
    store.dispatch(allMatches(frozen));
    store.dispatch(setChecked({ ids: ["a", "b", "b"], checked: false }));
    store.dispatch(setChecked({ ids: ["a"], checked: true }));
    expect(store.getState().selection).toEqual({ ...frozen, excluded: ["b"] });
  });
  it("exposes labelled controls and honors the server's disabled rows", async () => {
    const rows = fixtureLeads({ org: "alder", campaign: "renewals" }).slice(0, 5);
    const toggle = vi.fn();
    const user = userEvent.setup();
    render(
      <LeadTable
        timeZone="Asia/Kolkata"
        rows={rows}
        picker={{ checked: new Set(), enabled: new Set([rows[0].id]), toggle }}
      />,
    );
    await user.click(screen.getByRole("checkbox", { name: /Ari Shah/ }));
    expect(toggle).toHaveBeenCalledWith(rows[0].id, true);
    expect(screen.getByRole("checkbox", { name: /Rory Kelly/ })).toBeDisabled();
    expect(screen.getByText("Do not call")).toBeVisible();
  });
});
