import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { z } from "zod";
import type {
  Account,
  Draft,
  LeadPage,
  LeadQuery,
  Review,
  Scope,
  Workspace,
  reviewRequest,
  saveRequest,
} from "./contracts";

function campaignPath({ org, campaign }: Scope) {
  return `organizations/${encodeURIComponent(org)}/campaigns/${encodeURIComponent(campaign)}`;
}

export const api = createApi({
  reducerPath: "workspaceApi",
  baseQuery: fetchBaseQuery({ baseUrl: "/mock/v1/", credentials: "omit", timeout: 10000 }),
  endpoints: (build) => ({
    account: build.query<Account, void>({ query: () => "session" }),
    workspace: build.query<Workspace, string>({
      query: (org) => `organizations/${encodeURIComponent(org)}`,
    }),
    leads: build.query<LeadPage, LeadQuery>({
      query: ({ org, campaign, ...body }) => ({
        url: `${campaignPath({ org, campaign })}/audience/search`,
        method: "POST",
        body,
      }),
    }),
    review: build.mutation<Review, Scope & z.infer<typeof reviewRequest>>({
      query: ({ org, campaign, ...body }) => ({
        url: `${campaignPath({ org, campaign })}/audience/reviews`,
        method: "POST",
        body,
      }),
    }),
    saveDraft: build.mutation<Draft, Scope & z.infer<typeof saveRequest>>({
      query: ({ org, campaign, ...body }) => ({
        url: `${campaignPath({ org, campaign })}/drafts`,
        method: "POST",
        body,
        headers: { "Idempotency-Key": body.token },
      }),
    }),
  }),
});

export function statusOf(error: unknown) {
  return error && typeof error === "object" && "status" in error ? error.status : undefined;
}

export function problemText(error: unknown) {
  switch (statusOf(error)) {
    case 403:
      return "You don’t have permission to access this audience.";
    case 404:
      return "This campaign is unavailable.";
    case 409:
      return "The campaign has changed. Review the exact selection again before saving.";
    case 410:
      return "The review expired. Review the selection again.";
    case 422:
      return "Check your selection. Use only eligible leads from this campaign.";
    default:
      return "The request failed. Try again.";
  }
}
