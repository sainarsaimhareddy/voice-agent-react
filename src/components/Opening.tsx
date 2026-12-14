import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { OPENING_DURATION, startLeafMotion } from "./leaf-motion";

export default function Opening({ children }: { children: React.ReactNode }) {
  const [phase, setPhase] = useState<"opening" | "leaving" | "done">("opening");
  const [revealed, setRevealed] = useState(false);
  const [fallback, setFallback] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tree = useRef<SVGSVGElement>(null);
  const finish = useCallback(() => setPhase("done"), []);
  const skip = useCallback(() => {
    finish();
    requestAnimationFrame(() => document.querySelector<HTMLElement>(".console-skip")?.focus());
  }, [finish]);
  const active = phase !== "done";

  useEffect(() => {
    if (!active) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stopForPreference = (event: MediaQueryListEvent) => {
      if (event.matches) finish();
    };
    const skipOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") skip();
    };
    if (preference.matches) {
      const timer = window.setTimeout(finish, 0);
      return () => window.clearTimeout(timer);
    }
    const cleanup =
      canvas.current && tree.current
        ? startLeafMotion(canvas.current, tree.current, () => setPhase("leaving"))
        : null;
    const fallbackTimer = cleanup ? undefined : window.setTimeout(() => setFallback(true), 0);
    const timer = window.setTimeout(finish, cleanup ? OPENING_DURATION : 900);
    preference.addEventListener("change", stopForPreference);
    window.addEventListener("keydown", skipOnEscape);
    return () => {
      cleanup?.();
      window.clearTimeout(timer);
      window.clearTimeout(fallbackTimer);
      preference.removeEventListener("change", stopForPreference);
      window.removeEventListener("keydown", skipOnEscape);
    };
  }, [active, finish, skip]);

  return (
    <>
      <div inert={active && !revealed}>{children}</div>
      {active && (
        <main
          className="opening"
          inert={revealed}
          data-phase={phase}
          aria-label="Rosemont introduction"
        >
          <div className="opening-surface" aria-hidden onAnimationEnd={() => setRevealed(true)} />
          <div className="opening-brand">
            {fallback ? (
              <Image src="/rosemont.svg" alt="" width={300} height={270} />
            ) : (
              <svg ref={tree} className="opening-tree" viewBox="0 0 300 270" aria-hidden>
                <line
                  className="opening-ground"
                  x1="60"
                  x2="240"
                  y1="260"
                  y2="260"
                  strokeWidth="1.2"
                  stroke="#cbd2dc"
                />
                <g className="opening-trunk">
                  <path
                    fill="currentColor"
                    d="M116 260 C130 250 137 238 139 218 C141 202 140 192 139 180 L161 180 C160 192 159 202 161 218 C163 238 170 250 184 260 Z"
                  />
                  <g
                    fill="none"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    opacity="0.35"
                    stroke="#fff"
                  >
                    <path d="M145 252 C147 232 146 212 146 192" />
                    <path d="M153 254 C155 236 154 214 155 194" />
                    <path d="M138 246 C142 238 143 228 143 218" />
                  </g>
                </g>
                <g
                  className="opening-branches"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                >
                  <path pathLength="1" strokeWidth="9" d="M146 190 C132 172 112 160 92 142" />
                  <path pathLength="1" strokeWidth="9" d="M154 190 C168 172 190 160 210 140" />
                  <path pathLength="1" strokeWidth="8" d="M150 184 C150 168 149 156 150 136" />
                </g>
              </svg>
            )}
            <h1 aria-label="Rosemont">
              {"Rosemont".split("").map((letter, i) => (
                <span key={i} style={{ animationDelay: 670 + i * 22 + "ms" }} aria-hidden>
                  {letter}
                </span>
              ))}
            </h1>
          </div>
          <canvas ref={canvas} className="opening-leaves" data-testid="leaf-release" aria-hidden />
          <div className="opening-footer">
            <div className="opening-bar" aria-hidden />
            <p>Preparing your workspace</p>
            <button type="button" className="quiet" onClick={skip}>
              Skip introduction
            </button>
          </div>
        </main>
      )}
    </>
  );
}
