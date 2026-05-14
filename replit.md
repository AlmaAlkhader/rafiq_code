# Rafiq — رفيق

A cinematic React presentation web app built as a live backdrop for the Arab AI Olympiad 2026 talk on Rafiq, an AI-powered Arabic pronunciation learning toy. Six tabs (Problem, How It Works, The Toy, Circuit, Live Demo, Parent App) with live Firebase data, Wokwi/3D iframe embeds, and a click-to-enter opening animation.

## Product

- Opening screen embeds an existing Arabic letter animation; click anywhere to enter the deck.
- Tabs walk through the problem, the device flow, the physical toy, the circuit (with click-to-zoom schematic), a live Firebase-backed demo with Wokwi simulator, and a parent-app iframe slot.
- Live Demo tab subscribes to a public Firebase Realtime Database (`rafiq-2026-default-rtdb`) and lets the presenter simulate correct/wrong, start, and reset sessions in real time.
- Parent app URL is pasteable at presentation time and persisted via localStorage.

## Where things live

- `artifacts/rafiq/src/App.tsx` — opening screen + tab shell with framer-motion transitions
- `artifacts/rafiq/src/tabs/` — one file per tab
- `artifacts/rafiq/src/components/IframeEmbed.tsx`, `Lightbox.tsx` — shared visual primitives
- `artifacts/rafiq/src/lib/firebase.ts` — Firebase init (single instance via `getApps()`)
- `artifacts/rafiq/public/circuit_image.png` — drop the schematic here; the Circuit tab references it

## Gotchas

- `circuit_image.png` is not yet uploaded — the Circuit tab shows a graceful placeholder until you drop it into `artifacts/rafiq/public/`.
- The Parent App tab starts blank; paste the published parent-app URL into the input and press Load.
- The Firebase config is a public demo project — safe to embed client-side.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

_Populate as you build — short repo map plus pointers to the source-of-truth file for DB schema, API contracts, theme files, etc._

## Architecture decisions

_Populate as you build — non-obvious choices a reader couldn't infer from the code (3-5 bullets)._

## Product

_Describe the high-level user-facing capabilities of this app once they exist._

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
