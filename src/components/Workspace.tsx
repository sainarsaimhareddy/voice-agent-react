import Image from "next/image";
import Link from "next/link";
import { Building2, Check, ChevronRight, Clock3, Megaphone, UserRound } from "lucide-react";
import { skipToken } from "@reduxjs/toolkit/query";
import type { LocationState } from "@/lib/location";
import { navigate } from "@/lib/location";
import { api, problemText } from "@/lib/api";
import Audience from "@/features/audience/Audience";
import { Loading, Notice } from "./Notice";

export default function Workspace({ location }: { location: LocationState }) {
  const account = api.useAccountQuery();
  const memberships = account.currentData?.memberships ?? [];
  const org = memberships.find((item) => item.id === (location.org ?? memberships[0]?.id));
  const workspace = api.useWorkspaceQuery(org?.id ?? skipToken);
  const current = workspace.currentData;
  const campaign = current?.campaigns.find(
    (c) => c.id === (location.campaign ?? current.campaigns[0]?.id),
  );
  if (account.isError)
    return (
      <main className="p-6">
        <Notice retry={account.refetch}>{problemText(account.error)}</Notice>
      </main>
    );
  if (!account.currentData)
    return (
      <main>
        <Loading>Checking membership…</Loading>
      </main>
    );
  if (!org)
    return (
      <main className="p-6">
        <Notice>
          Organization unavailable. <Link href="/">Return to workspace</Link>
        </Notice>
      </main>
    );

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-white focus:p-3"
      >
        Skip to content
      </a>
      <header className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-white px-3 py-1.5 sm:px-5">
        <div className="flex items-center gap-2 text-sm font-semibold tracking-tight text-ink lg:w-[188px]">
          <Image width={32} height={29} alt="" src="/rosemont.svg" />
          Rosemont
        </div>
        <label className="ml-auto flex min-w-0 items-center gap-2 sm:ml-0">
          <Building2 aria-hidden className="hidden size-4 text-muted sm:block" />
          <span className="sr-only">Organization</span>
          <select
            className="w-40 font-medium sm:w-52"
            value={org.id}
            onChange={(event) => navigate({ org: event.target.value })}
          >
            {memberships.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        <div className="ml-auto hidden items-center gap-3 sm:flex">
          <span className="rounded bg-soft px-2 py-1 text-xs font-medium text-muted">Mock data</span>
          <span className="flex items-center gap-2">
            <UserRound aria-hidden className="size-4 text-muted" />
            {account.currentData.name}
          </span>
        </div>
      </header>
      <div className="grid min-h-[calc(100dvh-50px)] grid-rows-[auto_1fr] lg:grid-cols-[220px_minmax(0,1fr)] lg:grid-rows-1">
        <aside
          aria-label="Campaigns"
          className="min-w-0 border-b border-line bg-surface px-3 py-3 lg:border-r lg:border-b-0 lg:pt-6"
        >
          <h2 className="mb-3 hidden px-2 text-xs font-medium tracking-wide text-muted uppercase lg:block">
            Campaigns
          </h2>
          {current && (
            <>
              <div className="hidden space-y-1 lg:block">
                {current.campaigns.map((c) => (
                  <button
                    key={c.id}
                    aria-current={campaign?.id === c.id ? "page" : undefined}
                    className="flex min-h-10 w-full items-center gap-2 rounded-ui px-2 text-left font-medium hover:bg-soft aria-[current=page]:bg-tint aria-[current=page]:text-accent"
                    onClick={() => {
                      if (c.id !== campaign?.id) navigate({ org: org.id, campaign: c.id });
                    }}
                  >
                    <Megaphone aria-hidden />
                    {c.name}
                    {c.id === campaign?.id && <Check className="ml-auto" aria-hidden />}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 lg:hidden">
                <label className="flex min-w-0 items-center gap-2">
                  <span className="sr-only text-xs text-muted sm:not-sr-only">Campaign</span>
                  <select
                    value={campaign?.id ?? ""}
                    onChange={(event) => navigate({ org: org.id, campaign: event.target.value })}
                  >
                    {!campaign && <option value="">Choose campaign</option>}
                    {current.campaigns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <span className="text-xs text-muted sm:hidden">Mock data</span>
              </div>
            </>
          )}
        </aside>
        <main tabIndex={-1} id="main" className="min-w-0 p-3 sm:p-5 lg:px-7">
          {workspace.isError ? (
            <Notice retry={workspace.refetch}>{problemText(workspace.error)}</Notice>
          ) : !current ? (
            <Loading>Loading campaigns…</Loading>
          ) : !campaign ? (
            <Notice>Campaign unavailable. Choose another campaign.</Notice>
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                <div className="hidden items-center gap-1 lg:flex">
                  Campaigns <ChevronRight aria-hidden className="size-3" />
                  {campaign.name}
                </div>
                <span className="flex items-center gap-1.5">
                  <Clock3 aria-hidden className="size-3.5" />
                  {current.timeZone}
                </span>
              </div>
              <Audience
                scope={{ org: org.id, campaign: campaign.id }}
                location={location}
                timeZone={current.timeZone}
                defaults={campaign.brief}
              />
            </>
          )}
        </main>
      </div>
    </>
  );
}
