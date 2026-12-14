import { http } from "msw";
import { z } from "zod";
import {
  filtersSchema,
  reviewRequest,
  saveRequest,
  type Filters,
  type Lead,
  type LeadPage,
  type Scope,
  type Review,
  type Draft,
  type Selection,
} from "@/lib/contracts";
import { account, fixtureLeads, workspaces } from "./fixtures";

const path = "/mock/v1/organizations/:org/campaigns/:campaign";
const searchRequest = z.object({
  filters: filtersSchema,
  page: z.number().int().positive(),
  snapshot: filtersSchema.optional(),
});
const fail = (status: number) => Response.json({ status }, { status });
const matches = (lead: Lead, f: Filters) =>
  lead.business.toLowerCase().includes(f.business.toLowerCase()) &&
  (!f.city || lead.city === f.city) &&
  (!f.consent || lead.consent === f.consent) &&
  (!f.interest || lead.interest === f.interest) &&
  (!f.analysis || lead.analysis === f.analysis);

function resolve(leads: Lead[], selection: Selection): Lead[] | null {
  const allowed = leads.filter((lead) => lead.eligible);
  if (selection.mode === "ids") {
    const picked = allowed.filter((lead) => selection.ids.includes(lead.id));
    return picked.length === selection.ids.length ? picked : null;
  }
  const group = allowed.filter((lead) => matches(lead, selection.filters));
  const picked = group.filter((lead) => !selection.excluded.includes(lead.id));
  return group.length === selection.count && picked.length === group.length - selection.excluded.length
    ? picked
    : null;
}

export function makeHandlers(scenario: string | null) {
  // Mock server state only. Never treat these checks as authorization in a real service.
  const reviews = new Map<string, Review>();
  const drafts = new Map<string, Draft>();
  const denied = scenario === "denied";
  let conflict = scenario === "conflict";
  function scoped(handle: (scope: Scope, body: unknown, request: Request) => Response) {
    return async ({ params, request }: { params: Record<string, unknown>; request: Request }) => {
      const org = String(params.org);
      const campaign = String(params.campaign);
      if (denied || !workspaces.has(org)) return fail(403);
      if (!workspaces.get(org)?.campaigns.some((c) => c.id === campaign)) return fail(404);
      const data = await request.json().catch(() => null);
      return handle({ org, campaign }, data, request);
    };
  }
  return [
    http.get("/mock/v1/session", () =>
      Response.json(denied ? { ...account, name: "Alex Chen" } : account),
    ),
    http.get("/mock/v1/organizations/:org", ({ params }) => {
      const workspace = workspaces.get(String(params.org));
      return workspace ? Response.json(denied ? { ...workspace, role: "Member" } : workspace) : fail(403);
    }),
    http.post(
      path + "/audience/search",
      scoped((scope, body) => {
        const parsed = searchRequest.safeParse(body);
        if (!parsed.success) return fail(422);
        const { filters, page, snapshot } = parsed.data;
        const all = fixtureLeads(scope);
        const candidates = all.filter((lead) => matches(lead, filters));
        const pageSize = 15;
        const start = (page - 1) * pageSize;
        return Response.json({
          items: candidates.slice(start, start + pageSize).map((lead) => ({
            ...lead,
            inSnapshot: !snapshot || matches(lead, snapshot),
          })),
          cities: [...new Set(all.map((lead) => lead.city))].sort(),
          total: candidates.length,
          eligibleCount: candidates.filter((lead) => lead.eligible).length,
          pageSize,
          revision: "fixture-v1",
        } satisfies LeadPage);
      }),
    ),
    http.post(
      path + "/audience/reviews",
      scoped((scope, body) => {
        const parsed = reviewRequest.safeParse(body);
        if (!parsed.success) return fail(422);
        const { selection, brief } = parsed.data;
        if (selection.mode === "matches" && selection.revision !== "fixture-v1") return fail(409);
        const leads = resolve(fixtureLeads(scope), selection);
        if (!leads?.length || leads.length > 1000) return fail(422);
        const review = {
          ...scope,
          brief,
          leads,
          token: crypto.randomUUID(),
          expiresAt: new Date(Date.now() + 900000).toISOString(),
        };
        reviews.set(review.token, review);
        return Response.json(review);
      }),
    ),
    http.post(
      path + "/drafts",
      scoped((scope, body, request) => {
        const parsed = saveRequest.safeParse(body);
        if (!parsed.success) return fail(422);
        const { token, leadIds } = parsed.data;
        if (request.headers.get("Idempotency-Key") !== token) return fail(422);
        const review = reviews.get(token);
        if (!review) return fail(410);
        if (review.org !== scope.org || review.campaign !== scope.campaign) return fail(403);
        if (review.leads.length !== leadIds.length || leadIds.some((id, i) => id !== review.leads[i].id))
          return fail(409);
        const existing = drafts.get(token);
        if (existing) return Response.json(existing);
        if (Date.parse(review.expiresAt) <= Date.now()) return fail(410);
        if (conflict) {
          conflict = false;
          reviews.delete(token);
          return fail(409);
        }
        const draft = {
          ...scope,
          id: crypto.randomUUID(),
          brief: review.brief,
          leadIds,
          savedAt: new Date().toISOString(),
        };
        drafts.set(token, draft);
        return Response.json(draft, { status: 201 });
      }),
    ),
    http.all("/mock/v1/*", () => fail(404)),
  ];
}
