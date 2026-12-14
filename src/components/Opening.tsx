import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

export default function Opening({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  const skip = useCallback(() => setOpen(false), []);
  useEffect(() => {
    if (!open) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = setTimeout(skip, motion.matches ? 0 : 1150);
    motion.addEventListener("change", skip);
    return () => {
      clearTimeout(timer);
      motion.removeEventListener("change", skip);
    };
  }, [open, skip]);

  if (!open) return children;
  return (
    <main
      className="entry"
      onKeyDown={(event) => {
        if (event.key === "Escape") skip();
      }}
    >
      <div className="grid justify-items-center gap-3">
        <Image priority src="/rosemont.svg" alt="" className="entry-logo" width={180} height={162} />
        <h1 className="text-2xl">Rosemont</h1>
        <button type="button" className="quiet motion-reduce:hidden" onClick={skip}>
          Skip introduction
        </button>
      </div>
    </main>
  );
}
