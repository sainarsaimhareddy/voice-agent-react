# Rosemont · Campaign audience

A static Next.js App Router frontend for selecting campaign leads, reviewing an exact audience and saving a **mock draft**. This is a standalone build, not a port of the prototype.

## Run locally

Use Node 24 and npm 11. From the checkout root:

```sh
npm ci
npm run dev
```

The install script copies the locked MSW worker into `public/`. Open the local URL printed by Next. For a production-style static preview use `npm run build`, then `npm run preview` and open http://127.0.0.1:4173/. The preview server is test tooling, not part of the export. Serve only `out/` at an origin root over HTTPS or localhost. Do not open the HTML via file://.

## Try the flow

- Try `/?org=alder&campaign=renewals&business=Oak&page=1` or switch to Linden Group. The default view uses the first available membership and campaign. Times use the displayed organization's IANA zone.
- Edit the goal and instructions, apply filters, then select individual leads, this page or all eligible matches. Page numbers start at 1. Changes to the visible filters do not redefine an existing selection. Replacing manually picked IDs requires confirmation.
- Review the ordered list. A fixed selection and instructions are bound to a time-limited mock review token. Edit to go back. Save only creates a mock draft; there is no start, scheduling or dispatch action.
- Load `/?scenario=denied` for a denied user or `/?scenario=conflict` to reject the first save. Review again explicitly, then save. Scenarios are selected at page load.

## Boundaries

- Synthetic data only. MSW implements the provisional `/mock/v1/` contract in the browser. Drafts and tokens are held in memory for this document only. Reloading preserves URL filters and page, **not** selection, form edits or drafts. Do not enter real customer data. No backend or auth session is connected.
- The client provider creates a new Redux store on every organization or campaign change. RTK Query manages server responses; the selection slice retains IDs or a frozen filter, revision, count and exclusions. React Hook Form and Zod keep form input local.
- Mock eligibility, scope checks, stable resolution order and replay handling only demonstrate a future server contract, not production authorization. The real server must validate every request and save the exact reviewed audience. The review order is not a dialing order. Do not substitute a run-creation endpoint for a save.
- The supplied tree artwork is packaged as a static SVG with the supplied branch paths, neutral colors and resting canopy geometry. The opening grows the supplied tree and releases its leaves across the workspace. The animation is short, skippable, and disabled with reduced motion. The global workspace shell and two-column discovery retain the reference structure. On narrow screens the sidebar and filters fold away, and rows stack. Other workspace destinations are shown for orientation, not implemented.

## Verify

```sh
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright starts its own loopback preview on port 4173. Stop any manual preview first. To use an existing Chromium binary, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its absolute path. The tests exercise the export, not the dev server. Vitest includes React Testing Library; browser checks include keyboard input, reduced motion, responsive layouts at 360/768/1440 px, and automated axe checks. These are not a complete WCAG conformance assessment.
