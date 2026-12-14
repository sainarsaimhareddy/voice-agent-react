import { setupWorker } from "msw/browser";
import { makeHandlers } from "./handlers";

// No real API switch: these fixtures only exist in this document's lifetime.
const scenario = new URLSearchParams(window.location.search).get("scenario");
const worker = setupWorker(...makeHandlers(scenario));
export const ready = worker.start({ quiet: true, onUnhandledFrame: "bypass" });
