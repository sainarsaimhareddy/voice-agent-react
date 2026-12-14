import { useState } from "react";
import { ArrowLeft, Save } from "lucide-react";
import { problemText } from "@/lib/api";
import { localTime, type Review } from "@/lib/contracts";
import { Notice } from "@/components/Notice";
import { LeadTable, Pagination } from "./LeadTable";

type Props = {
  review: Review;
  timeZone: string;
  edit: () => void;
  submit: (ids: string[]) => void;
  saving: boolean;
  error: unknown;
  invalidated: boolean;
};

export function Reviewed({ review, timeZone, edit, submit, saving, error, invalidated }: Props) {
  const [page, setPage] = useState(1);
  const { brief, leads, expiresAt } = review;
  const size = 15;
  const ids = leads.map((lead) => lead.id);
  return (
    <div className="space-y-4">
      <section aria-label="Review summary" className="sheet space-y-3 p-4">
        <h2 className="wrap-anywhere">{brief.goal}</h2>
        <p className="whitespace-pre-wrap wrap-anywhere">{brief.instructions}</p>
        <p className="text-xs text-muted">
          Review expires {localTime(expiresAt, timeZone)} {timeZone}. Saving won’t start calls.
        </p>
      </section>
      {!!error && <Notice>{problemText(error)}</Notice>}
      <section aria-label="Exact audience" className="sheet">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
          <h2>{leads.length} selected</h2>
          <div className="flex flex-wrap items-center gap-2">
            <button className="quiet" disabled={saving} onClick={edit} type="button">
              <ArrowLeft aria-hidden />
              Edit selection
            </button>
            <button
              className="btn primary"
              disabled={saving || !ids.length}
              type="button"
              onClick={() => submit(ids)}
            >
              <Save aria-hidden />
              {saving ? "Saving…" : invalidated ? "Review again" : "Save draft"}
            </button>
          </div>
        </div>
        <LeadTable rows={leads.slice((page - 1) * size, page * size)} timeZone={timeZone} />
        <Pagination page={page} change={setPage} total={leads.length} pageSize={size} />
      </section>
    </div>
  );
}
