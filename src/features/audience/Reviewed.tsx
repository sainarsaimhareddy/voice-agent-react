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
    <div className="discovery-layout">
      <aside aria-label="Review summary" className="discovery-filters review-summary">
        <h2>Goal and instructions</h2>
        <h3 className="wrap-anywhere">{brief.goal}</h3>
        <p className="whitespace-pre-wrap wrap-anywhere">{brief.instructions}</p>
        <p className="text-xs text-muted">
          Review expires {localTime(expiresAt, timeZone)} {timeZone}.
        </p>
      </aside>
      <section aria-label="Exact audience" className="discovery-content">
        <div className="discovery-summary">
          <h2 className="text-ui">{leads.length} selected</h2>
          <span>Saving won’t start calls.</span>
          <span className="console-pill mock-pill">Mock data</span>
        </div>
        <div className="discovery-tabs" role="group" aria-label="Draft steps">
          <span>Lead discovery</span>
          <span aria-current="step">Draft review</span>
        </div>
        {!!error && <Notice>{problemText(error)}</Notice>}
        <div className="discovery-toolbar">
          <strong>Exact audience</strong>
          <div className="discovery-actions">
            <button className="btn" disabled={saving} onClick={edit} type="button">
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
