# JobGuard AI

AI-powered job-fraud detection web app. Users paste a job description and get a Fake/Safe verdict, confidence score, risk level, suspicious keywords, and an AI-style explanation. Results can be saved to history; users see personal insights and dashboards. An admin role unlocks system-wide analytics and user management.

## Stack

- **Frontend**: React + Vite (artifact `jobguard`, mounted at `/`).
- **Backend**: Express 5 + Drizzle ORM + PostgreSQL (artifact `api-server`, mounted at `/api`).
- **Auth**: Clerk (whitelabel) — proxy mounted at `/__clerk`. Secrets: `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PUBLISHABLE_KEY`.
- **API contract**: OpenAPI spec at `lib/api-spec/openapi.yaml`. Codegen produces:
  - `@workspace/api-zod` (server-side Zod validators)
  - `@workspace/api-client-react` (React Query hooks for the frontend)
- **Charts**: Recharts. Animations: Framer Motion. Icons: lucide-react. Toasts: sonner.

## Data model

- `users` — `{ id, clerkId (unique), email, name, role: 'user' | 'admin', createdAt }`. The first user to sign up is automatically promoted to `admin`. All others are `user`.
- `history` — `{ id, userId, text, verdict, confidence, riskLevel, reasons (jsonb), keywords (jsonb), explanation, createdAt }`.

## Analyzer

`artifacts/api-server/src/lib/analyzer.ts` is a transparent rule-based scorer (no ML library). It scans the text against a curated list of fraud patterns (registration fees, WhatsApp/Telegram contact, "earn money fast", unrealistic salary, urgent hiring, personal email/phone, etc.) and a list of legitimacy signals (degree requirements, concrete years of experience, real tech keywords, official careers links). Net score → verdict + confidence + risk level + a templated explanation.

## API endpoints (all under `/api`)

- `GET /healthz` — health probe
- `GET /me` — current user (auto-syncs from Clerk on first call)
- `POST /analyze` — analyze a job description
- `GET/POST /history`, `DELETE /history/:id` — per-user history
- `GET /dashboard` — user dashboard summary (totals, recent items, AI insight)
- `GET /insights` — user insights (totals, trend over time, top keywords, key insight)
- `GET /admin/overview`, `GET /admin/users`, `DELETE /admin/users/:id`, `GET /admin/keywords`, `GET /admin/trend` — admin only

## Frontend routes

- `/` — landing (signed-out) or redirect to `/dashboard` (signed-in)
- `/sign-in/*?`, `/sign-up/*?` — Clerk auth pages, themed dark glass
- `/dashboard`, `/analyze`, `/insights`, `/history`, `/profile` — signed-in user pages
- `/admin` — admin-only dashboard (forbidden screen for non-admins)

## Workflows

- `artifacts/api-server: API Server` — Express server, port `$PORT`
- `artifacts/jobguard: web` — Vite dev server, port `$PORT`

## Notes for future work

- After editing `lib/api-spec/openapi.yaml`, always re-run `pnpm --filter @workspace/api-spec run codegen`.
- After editing DB schemas in `lib/db/src/schema/*`, run `pnpm --filter @workspace/db run push` (or `push-force` if column conflicts).
- Server-side: use `req.log` (pino), never `console.log`. Use `requireAuth` (and `requireAdmin`) middleware on protected routes.
