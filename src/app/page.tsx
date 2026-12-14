"use client";
import Link from "next/link";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Provider } from "react-redux";
import Opening from "@/components/Opening";
import Workspace from "@/components/Workspace";
import { Loading, Notice } from "@/components/Notice";
import { makeStore } from "@/lib/store";
import { readLocation, type LocationState } from "@/lib/location";

function ScopedProvider({ location }: { location: LocationState }) {
  const [store] = useState(makeStore);
  return (
    <Provider store={store}>
      <Workspace location={location} />
    </Provider>
  );
}

function Route() {
  const params = useSearchParams();
  const location = readLocation(new URLSearchParams(params));
  if (!location)
    return (
      <main className="p-6">
        <Notice>
          Invalid filters or page. <Link href="/">Reset workspace</Link>
        </Notice>
      </main>
    );
  // A new store, subscriptions and local form are created together. A late response
  // from the old organization can only update its now-unmounted store.
  const key = JSON.stringify([location.org, location.campaign]);
  return <ScopedProvider key={key} location={location} />;
}

export default function Home() {
  const [phase, setPhase] = useState<"starting" | "ready" | "error">("starting");
  useEffect(() => {
    if (typeof window === "undefined") return;
    let active = true;
    import("@/mocks/browser")
      .then(({ ready }) => ready)
      .then(
        () => {
          if (active) setPhase("ready");
        },
        () => {
          if (active) setPhase("error");
        },
      );
    return () => {
      active = false;
    };
  }, []);
  const loading = (
    <main>
      <Loading>Opening workspace…</Loading>
    </main>
  );
  return (
    <Opening>
      {phase === "error" ? (
        <main className="p-6">
          <Notice retry={() => window.location.reload()}>
            Mock data is unavailable. No requests sent.
          </Notice>
        </main>
      ) : phase === "starting" ? (
        loading
      ) : (
        <Suspense fallback={loading}>
          <Route />
        </Suspense>
      )}
    </Opening>
  );
}
