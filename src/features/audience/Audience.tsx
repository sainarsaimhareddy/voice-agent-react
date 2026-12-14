import { useEffect, useRef } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, CheckCircle2, Pencil, UsersRound } from "lucide-react";
import { Loading, Notice } from "@/components/Notice";
import { api, problemText, statusOf } from "@/lib/api";
import {
  briefSchema,
  filterLabel,
  localTime,
  type Brief,
  type LeadPage,
  type Scope,
} from "@/lib/contracts";
import { navigate, type LocationState } from "@/lib/location";
import { useAppDispatch, useAppSelector, setChecked, allMatches, clear } from "@/lib/store";
import { SearchFilters } from "./Filters";
import { LeadTable, Pagination } from "./LeadTable";
import { Reviewed } from "./Reviewed";
import "./table.css";

type Props = { scope: Scope; location: LocationState; timeZone: string; defaults: Brief };

export default function Audience({ scope, location, timeZone, defaults }: Props) {
  const dispatch = useAppDispatch();
  const selection = useAppSelector((state) => state.selection);
  const count =
    selection.mode === "ids" ? selection.ids.length : selection.count - selection.excluded.length;
  const { filters, page } = location;
  const [review, preview] = api.useReviewMutation();
  const [save, draft] = api.useSaveDraftMutation();
  const leads = api.useLeadsQuery(
    {
      ...scope,
      filters,
      page,
      snapshot: selection.mode === "matches" ? selection.filters : undefined,
    },
    { skip: !!preview.data },
  );
  const form = useForm<Brief>({ defaultValues: defaults, resolver: zodResolver(briefSchema) });
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;
  const goal = useWatch({ control: form.control, name: "goal" });
  const heading = useRef<HTMLHeadingElement>(null);
  const invalidated = statusOf(draft.error) === 409 || statusOf(draft.error) === 410;
  const expired = statusOf(preview.error) === 409;
  const stage = draft.data ? "Draft saved" : preview.data ? "Review draft" : "Choose audience";
  useEffect(() => {
    if (stage !== "Choose audience") heading.current?.focus();
  }, [stage]);

  function edit() {
    draft.reset();
    preview.reset();
    heading.current?.focus();
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 tabIndex={-1} ref={heading}>
          {stage}
        </h1>
        {!draft.data && (
          <div aria-label="Draft progress" className="flex gap-3 text-xs text-muted">
            <span
              className={!preview.data ? "font-semibold text-accent" : ""}
              aria-current={!preview.data ? "step" : undefined}
            >
              1. Audience
            </span>
            <span
              className={preview.data ? "font-semibold text-accent" : ""}
              aria-current={preview.data ? "step" : undefined}
            >
              2. Review
            </span>
          </div>
        )}
      </div>
      {draft.data ? (
        <div className="sheet grid justify-items-start gap-3 p-5">
          <p role="status" className="flex items-center gap-2 font-medium">
            <CheckCircle2 aria-hidden className="size-5 text-positive" />
            {draft.data.leadIds.length} selected · {localTime(draft.data.savedAt, timeZone)} {timeZone}
          </p>
          <h2 className="break-words">{draft.data.brief.goal}</h2>
          <p className="whitespace-pre-wrap wrap-anywhere">{draft.data.brief.instructions}</p>
          <p className="text-muted">Saved in this mock session only. No calls scheduled.</p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              edit();
              form.reset();
            }}
          >
            Start another draft
          </button>
        </div>
      ) : preview.data ? (
        <Reviewed
          review={preview.data}
          timeZone={timeZone}
          edit={edit}
          saving={draft.isLoading}
          error={draft.error}
          invalidated={invalidated}
          submit={(ids) => {
            const current = preview.data;
            if (!current) return;
            if (invalidated) {
              draft.reset();
              void review({ ...scope, selection: { mode: "ids", ids }, brief: current.brief });
            } else {
              void save({ ...scope, token: current.token, leadIds: ids }).then((result) => {
                if (result.data) dispatch(clear());
              });
            }
          }}
        />
      ) : (
        <div className="space-y-4">
          <form
            onSubmit={handleSubmit((brief) => {
              if (count > 0) void review({ ...scope, selection, brief });
            })}
            className="sheet"
            id="brief"
          >
            <details className="group" open={Object.keys(errors).length ? true : undefined}>
              <summary className="flex flex-wrap items-center gap-2 px-4 py-3 text-sm font-medium">
                <Pencil aria-hidden className="size-4 text-muted" /> Goal and instructions
                <span className="max-w-full truncate text-ui font-normal text-muted group-open:hidden">
                  {goal}
                </span>
                <span className="ml-auto text-xs text-accent group-open:hidden">Edit</span>
                <span className="ml-auto hidden text-xs text-accent group-open:inline">Collapse</span>
              </summary>
              <fieldset className="grid gap-3 border-t border-line p-4" disabled={preview.isLoading}>
                <label className="field">
                  Run goal
                  <input {...register("goal")} aria-invalid={!!errors.goal} maxLength={120} />
                  {errors.goal && (
                    <span className="danger" role="alert">
                      {errors.goal.message}
                    </span>
                  )}
                </label>
                <label className="field">
                  Instructions
                  <textarea
                    {...register("instructions")}
                    aria-invalid={!!errors.instructions}
                    maxLength={2000}
                    rows={3}
                  />
                  {errors.instructions && (
                    <span className="danger" role="alert">
                      {errors.instructions.message}
                    </span>
                  )}
                </label>
              </fieldset>
            </details>
          </form>
          {preview.isError && <Notice>{problemText(preview.error)}</Notice>}
          <section className="sheet" aria-label="Campaign audience">
            <SearchFilters
              key={JSON.stringify(filters)}
              applied={filters}
              cities={leads.currentData?.cities ?? []}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-canvas px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <span role="status" className="flex items-center gap-2 font-semibold text-ink">
                  <UsersRound aria-hidden className="size-4" />
                  {count} selected
                </span>
                {(count > 0 || selection.mode === "matches") && (
                  <button
                    type="button"
                    disabled={preview.isLoading}
                    className="quiet"
                    onClick={() => {
                      dispatch(clear());
                      preview.reset();
                    }}
                  >
                    Clear selection
                  </button>
                )}
              </div>
              <button
                form="brief"
                type="submit"
                className="btn primary"
                disabled={!count || preview.isLoading || !leads.currentData || leads.isError || expired}
              >
                {preview.isLoading ? "Preparing review…" : "Review draft"}
                <ArrowRight aria-hidden />
              </button>
            </div>
            {selection.mode === "matches" && (
              <div className="border-t border-line bg-tint px-4 py-2 text-xs wrap-anywhere">
                Selection fixed to: <strong>{filterLabel(selection.filters)}</strong> ·{" "}
                {selection.excluded.length} excluded. Clear selection to choose outside these matches.
              </div>
            )}
            {leads.isError ? (
              <Notice retry={leads.refetch}>{problemText(leads.error)}</Notice>
            ) : !leads.currentData ? (
              <Loading>Loading leads…</Loading>
            ) : (
              <Results
                data={leads.currentData}
                location={location}
                timeZone={timeZone}
                busy={preview.isLoading}
              />
            )}
          </section>
        </div>
      )}
    </>
  );
}

function Results({
  data,
  location,
  timeZone,
  busy,
}: {
  data: LeadPage;
  location: LocationState;
  timeZone: string;
  busy: boolean;
}) {
  const { page, filters } = location;
  const dispatch = useAppDispatch();
  const selection = useAppSelector((s) => s.selection);
  const enabled = new Set(
    data.items.filter((row) => row.eligible && row.inSnapshot).map((row) => row.id),
  );
  const checked = new Set(
    selection.mode === "ids"
      ? selection.ids
      : [...enabled].filter((id) => !selection.excluded.includes(id)),
  );
  const pageChecked = enabled.size > 0 && [...enabled].every((id) => checked.has(id));
  const toggle = (ids: string[], value: boolean) => dispatch(setChecked({ ids, checked: value }));
  if (!data.items.length)
    return (
      <div role="status" className="border-t border-line p-5 text-muted">
        {page === 1 ? (
          "No matching leads. Change or clear your filters."
        ) : (
          <>
            This page is empty.{" "}
            <button type="button" className="quiet" onClick={() => navigate({ page: 1 })}>
              Return to first page
            </button>
          </>
        )}
      </div>
    );
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-line px-3 py-2 text-xs">
        <button
          type="button"
          className="quiet disabled:text-muted"
          disabled={!enabled.size || busy}
          onClick={() => toggle([...enabled], !pageChecked)}
        >
          {pageChecked ? "Deselect this page" : "Select this page"}
        </button>
        {selection.mode === "ids" && (
          <button
            type="button"
            className="quiet disabled:text-muted"
            disabled={busy || !data.eligibleCount}
            onClick={() => {
              if (
                selection.ids.length &&
                !window.confirm(
                  "Replace the current selection with all eligible matches for these filters?",
                )
              )
                return;
              dispatch(
                allMatches({
                  mode: "matches",
                  filters,
                  count: data.eligibleCount,
                  revision: data.revision,
                  excluded: [],
                }),
              );
            }}
          >
            Select all matches
          </button>
        )}
        <span className="ml-auto text-muted" role="status">
          {data.eligibleCount} eligible of {data.total} matches
        </span>
      </div>
      <LeadTable
        rows={data.items}
        timeZone={timeZone}
        picker={{
          enabled: busy ? new Set() : enabled,
          checked,
          toggle: (id, value) => toggle([id], value),
        }}
      />
      <Pagination
        pageSize={data.pageSize}
        total={data.total}
        page={page}
        change={(next) => navigate({ page: next })}
      />
    </>
  );
}
