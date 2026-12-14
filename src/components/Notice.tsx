import { CircleAlert, RotateCw } from "lucide-react";

export function Notice({ children, retry }: { children: React.ReactNode; retry?: () => void }) {
  return (
    <div role="alert" className="notice">
      <CircleAlert aria-hidden className="size-4 shrink-0 text-negative" />
      <div className="min-w-0 flex-1">{children}</div>
      {retry && (
        <button type="button" onClick={retry} className="quiet">
          <RotateCw aria-hidden />
          Retry
        </button>
      )}
    </div>
  );
}

export function Loading({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="p-5 text-sm text-muted">
      {children}
    </p>
  );
}
