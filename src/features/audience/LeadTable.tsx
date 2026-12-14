import { useMemo } from "react";
import { createColumnHelper, tableFeatures, useTable } from "@tanstack/react-table";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { localTime, type Lead } from "@/lib/contracts";

const features = tableFeatures({});
const helper = createColumnHelper<typeof features, Lead>();
const consentStyle = {
  Granted: "bg-[#e9f5ed] text-positive",
  "Missing consent": "bg-[#fff5df] text-warning",
  "Do not call": "bg-[#fceced] text-negative",
};

type Picker = {
  checked: ReadonlySet<string>;
  enabled: ReadonlySet<string>;
  toggle: (id: string, checked: boolean) => void;
};

export function LeadTable({
  rows,
  timeZone,
  picker,
}: {
  rows: Lead[];
  timeZone: string;
  picker?: Picker;
}) {
  const columns = useMemo(
    () =>
      helper.columns([
        helper.accessor("name", {
          header: "Lead",
          cell: ({ row, getValue }) => (
            <>
              <strong className="font-semibold">{getValue()}</strong>
              <span className="ml-2 text-xs font-normal text-muted">{row.original.reference}</span>
            </>
          ),
        }),
        helper.accessor("business", { header: "Business" }),
        helper.accessor("city", { header: "City" }),
        helper.accessor("consent", {
          header: "Consent",
          cell: ({ getValue }) => (
            <span
              className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${consentStyle[getValue()]}`}
            >
              {getValue()}
            </span>
          ),
        }),
        helper.accessor("interest", { header: "AI interest" }),
        helper.accessor("updatedAt", {
          header: "Updated",
          cell: ({ getValue }) => (
            <time dateTime={getValue()} className="text-xs text-muted">
              {localTime(getValue(), timeZone)}
            </time>
          ),
        }),
      ]),
    [timeZone],
  );
  const table = useTable({ features, columns, data: rows, getRowId: (row) => row.id });
  return (
    <table className="leads w-full text-left" aria-label={picker ? "Campaign leads" : "Reviewed leads"}>
      <thead className="bg-soft text-xs text-muted">
        {table.getHeaderGroups().map((group) => (
          <tr key={group.id}>
            {picker && (
              <th scope="col" className="w-11">
                <span className="sr-only">Select</span>
              </th>
            )}
            {group.headers.map((header) => (
              <th scope="col" key={header.id}>
                <table.FlexRender header={header} />
              </th>
            ))}
          </tr>
        ))}
      </thead>
      <tbody>
        {table.getRowModel().rows.map((row) => {
          const checked = picker?.checked.has(row.id);
          return (
            <tr key={row.id} className={checked ? "bg-tint" : "hover:bg-canvas"}>
              {picker && (
                <td className="pick">
                  <label className="check">
                    <input
                      type="checkbox"
                      aria-label={`Select ${row.original.name} ${row.original.reference}`}
                      disabled={!picker.enabled.has(row.id)}
                      checked={!!checked}
                      onChange={(event) => picker.toggle(row.id, event.target.checked)}
                    />
                  </label>
                </td>
              )}
              {row.getAllCells().map((cell) => (
                <td key={cell.id} className={cell.column.id}>
                  <table.FlexRender cell={cell} />
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function Pagination({
  page,
  pageSize,
  total,
  change,
}: {
  page: number;
  pageSize: number;
  total: number;
  change: (page: number) => void;
}) {
  const pages = Math.ceil(total / pageSize);
  return (
    <nav
      className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-xs text-muted"
      aria-label="Lead pages"
    >
      <span>
        {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total} leads
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="btn px-2"
          aria-label="Previous page"
          disabled={page <= 1}
          onClick={() => change(page - 1)}
        >
          <ChevronLeft aria-hidden />
        </button>
        <span>
          Page {page} of {pages}
        </span>
        <button
          type="button"
          className="btn px-2"
          aria-label="Next page"
          disabled={page >= pages}
          onClick={() => change(page + 1)}
        >
          <ChevronRight aria-hidden />
        </button>
      </div>
    </nav>
  );
}
