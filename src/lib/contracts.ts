import { z } from "zod";

export const filtersSchema = z.object({
  business: z.string().trim().max(120),
  city: z.string().max(80),
  consent: z.enum(["", "Granted", "Missing consent", "Do not call"]),
  interest: z.enum(["", "Interested", "Not interested", "Unknown"]),
  analysis: z.enum(["", "Available", "Not available"]),
});
export type Filters = z.infer<typeof filtersSchema>;
export const clearFilters: Filters = { business: "", city: "", consent: "", interest: "", analysis: "" };

export const briefSchema = z.object({
  goal: z.string().trim().min(1, "Enter a goal.").max(120),
  instructions: z.string().trim().min(1, "Enter instructions.").max(2000),
});
export type Brief = z.infer<typeof briefSchema>;
export const selectionSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("ids"), ids: z.array(z.uuid()).max(1000) }),
  z.object({
    mode: z.literal("matches"),
    filters: filtersSchema,
    excluded: z.array(z.uuid()).max(1000),
    count: z.number().int().positive(),
    revision: z.string(),
  }),
]);
export type Selection = z.infer<typeof selectionSchema>;
export type Scope = { org: string; campaign: string };
export type Account = { name: string; memberships: { id: string; name: string }[] };
export type Workspace = {
  role: "Manager" | "Member";
  timeZone: string;
  campaigns: { id: string; name: string; brief: Brief }[];
};
export type Lead = {
  id: string;
  reference: string;
  name: string;
  business: string;
  city: string;
  consent: Exclude<Filters["consent"], "">;
  eligible: boolean;
  interest: Exclude<Filters["interest"], "">;
  analysis: Exclude<Filters["analysis"], "">;
  updatedAt: string;
};
export type LeadQuery = Scope & { page: number; filters: Filters; snapshot?: Filters };
export type LeadPage = {
  items: (Lead & { inSnapshot: boolean })[];
  cities: string[];
  revision: string;
  total: number;
  pageSize: number;
  eligibleCount: number;
};
export type Review = Scope & {
  token: string;
  brief: Brief;
  leads: Lead[];
  expiresAt: string;
};
export type Draft = Scope & { id: string; brief: Brief; leadIds: string[]; savedAt: string };
export const reviewRequest = z.object({ selection: selectionSchema, brief: briefSchema });
export const saveRequest = z.object({ token: z.uuid(), leadIds: z.array(z.uuid()).min(1).max(1000) });

export function filterLabel(filters: Filters) {
  return Object.values(filters).filter(Boolean).join(" · ") || "All campaign leads";
}

export function localTime(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}
