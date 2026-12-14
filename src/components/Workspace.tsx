import Link from "next/link";
import { useEffect, useRef } from "react";
import {
  Bot,
  ChevronDown,
  Command,
  LayoutDashboard,
  Megaphone,
  Menu,
  MessageSquare,
  Search,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";
import { skipToken } from "@reduxjs/toolkit/query";
import { navigate, type LocationState } from "@/lib/location";
import { api, problemText } from "@/lib/api";
import Audience from "@/features/audience/Audience";
import { Loading, Notice } from "./Notice";

const destinations = [
  { name: "Dashboard", Icon: LayoutDashboard },
  { name: "Agents", Icon: Bot },
  { name: "Campaigns", Icon: Megaphone },
  { name: "Leads", Icon: Users },
  { name: "Chat", Icon: MessageSquare },
  { name: "Members", Icon: ShieldCheck },
  { name: "Settings", Icon: Settings },
];

function WorkspaceNav() {
  return (
    <nav className="workspace-menu" aria-label="Workspace">
      <h2 className="workspace-label">Workspace</h2>
      <ul>
        {destinations.map(({ name, Icon }) => (
          <li key={name}>
            {name === "Campaigns" ? (
              <a
                className="workspace-destination current"
                href="#main"
                aria-current="page"
                onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}
              >
                <Icon aria-hidden />
                {name}
              </a>
            ) : (
              <span
                className="workspace-destination unavailable"
                aria-disabled="true"
                title="Not in this preview"
              >
                <Icon aria-hidden />
                {name}
              </span>
            )}
          </li>
        ))}
      </ul>
      <p className="workspace-foot">
        Operations console
        <br />
        Synthetic demonstration data
      </p>
    </nav>
  );
}

export default function Workspace({ location }: { location: LocationState }) {
  const account = api.useAccountQuery();
  const memberships = account.currentData?.memberships ?? [];
  const org = memberships.find((item) => item.id === (location.org ?? memberships[0]?.id));
  const workspace = api.useWorkspaceQuery(org?.id ?? skipToken);
  const current = workspace.currentData;
  const campaign = current?.campaigns.find(
    (c) => c.id === (location.campaign ?? current.campaigns[0]?.id),
  );
  const name = account.currentData?.name;
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (search.current) search.current.value = location.filters.business;
  }, [location.filters.business]);
  if (account.isError)
    return (
      <main className="p-6">
        <Notice retry={account.refetch}>{problemText(account.error)}</Notice>
      </main>
    );
  if (!name)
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
  const pickCampaign = (value: string) => {
    if (value !== campaign?.id) navigate({ org: org.id, campaign: value });
  };

  return (
    <div className="console">
      <a href="#main" className="console-skip">
        Skip to content
      </a>
      <header className="console-topbar">
        <details
          className="console-mobile-menu"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget))
              event.currentTarget.open = false;
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.currentTarget.open = false;
              event.currentTarget.querySelector("summary")?.focus();
            }
          }}
        >
          <summary aria-label="Workspace navigation">
            <Menu aria-hidden />
          </summary>
          <WorkspaceNav />
        </details>
        <div className="console-brand">
          <Command aria-hidden />
          Rosemont
        </div>
        <label className="console-org">
          <span className="sr-only">Organization</span>
          <select value={org.id} onChange={(e) => navigate({ org: e.target.value })}>
            {memberships.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <ChevronDown aria-hidden />
        </label>
        {campaign && (
          <form
            className="console-search"
            aria-label="Search campaign"
            onSubmit={(event) => {
              event.preventDefault();
              const value = new FormData(event.currentTarget).get("business");
              if (typeof value === "string")
                navigate({ filters: { ...location.filters, business: value.trim() } });
            }}
          >
            <label>
              <Search aria-hidden />
              <span className="sr-only">Search this campaign</span>
              <input
                ref={search}
                type="search"
                name="business"
                placeholder="Search current table"
                defaultValue={location.filters.business}
                maxLength={120}
              />
            </label>
            <button type="submit" aria-label="Apply campaign search">
              <span aria-hidden>↵</span>
            </button>
          </form>
        )}
        <div className="console-account">
          {current && <span className="console-pill">{current.role}</span>}
          <span className="console-avatar" aria-hidden>
            {name
              .split(" ")
              .slice(0, 2)
              .map((word) => word[0])
              .join("")}
          </span>
          <span className="console-account-name">{name}</span>
        </div>
      </header>
      <aside className="console-sidebar">
        <WorkspaceNav />
      </aside>
      <main tabIndex={-1} id="main" className="console-workspace">
        {workspace.isError ? (
          <div className="p-6">
            <Notice retry={workspace.refetch}>{problemText(workspace.error)}</Notice>
          </div>
        ) : !current ? (
          <Loading>Loading campaigns…</Loading>
        ) : !campaign ? (
          <div className="space-y-3 p-6">
            <Notice>Campaign unavailable. Choose another campaign.</Notice>
            <CampaignSelect options={current.campaigns} value="" choose={pickCampaign} />
          </div>
        ) : (
          <Audience
            scope={{ org: org.id, campaign: campaign.id }}
            location={location}
            timeZone={current.timeZone}
            defaults={campaign.brief}
            orgName={org.name}
            campaignName={campaign.name}
            campaignSelect={
              <CampaignSelect
                options={current.campaigns}
                value={campaign.id}
                choose={pickCampaign}
              />
            }
          />
        )}
      </main>
    </div>
  );
}

function CampaignSelect({
  options,
  value,
  choose,
}: {
  options: { id: string; name: string }[];
  value: string;
  choose: (value: string) => void;
}) {
  return (
    <label className="campaign-picker">
      <Megaphone aria-hidden />
      <span className="sr-only">Campaign</span>
      <select value={value} onChange={(event) => choose(event.target.value)}>
        {!value && (
          <option value="" disabled>
            Choose campaign
          </option>
        )}
        {options.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden />
    </label>
  );
}
