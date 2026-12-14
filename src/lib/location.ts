import { clearFilters, filtersSchema, type Filters } from "./contracts";

export function readLocation(params: URLSearchParams) {
  const entries = Object.fromEntries(params);
  const filters = filtersSchema.safeParse({ ...clearFilters, ...entries });
  const rawPage = params.get("page") ?? "1";
  const page = Number(rawPage);
  const keys = ["org", "campaign", "scenario", "page", ...Object.keys(clearFilters)];
  if (
    !filters.success ||
    !/^[1-9]\d*$/.test(rawPage) ||
    !Number.isSafeInteger(page) ||
    keys.some((key) => params.getAll(key).length > 1)
  )
    return null;
  return {
    org: params.get("org"),
    campaign: params.get("campaign"),
    filters: filters.data,
    page,
  };
}

export type LocationState = NonNullable<ReturnType<typeof readLocation>>;

export function navigate(
  options: { org?: string; campaign?: string; filters?: Filters; page?: number },
  replace = false,
) {
  const url = new URL(window.location.href);
  if (options.org) {
    url.searchParams.set("org", options.org);
    url.searchParams.delete("campaign");
  }
  if (options.campaign) url.searchParams.set("campaign", options.campaign);
  const filters = options.filters ?? (options.org || options.campaign ? clearFilters : undefined);
  if (filters) {
    for (const [key, value] of Object.entries(filters)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
  }
  url.searchParams.set("page", String(options.page ?? 1));
  if (replace) window.history.replaceState(null, "", url);
  else window.history.pushState(null, "", url);
}
