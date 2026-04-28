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

## Analyzer (dual-engine)

`artifacts/api-server/src/lib/analyzer.ts` runs **both** detectors and reports each separately plus a combined verdict.

1. **Rule-based scorer** — transparent, no library. Curated fraud patterns (fees, WhatsApp/Telegram, "earn money fast", unrealistic salary, urgency, personal email/phone) vs. legitimacy signals (degrees, real tech keywords, careers URLs).
2. **ML classifier** — Multinomial Naive Bayes with Laplace smoothing in `lib/ml-classifier.ts`. Trained lazily once at startup via `lib/ml-model.ts` on a curated dataset (~50 fake + ~50 safe postings in `lib/ml-dataset.ts`) using a deterministic 80/20 stratified split (seed=42). Returns probability, verdict, and top-token log-odds for explainability.
3. **Combined verdict** — average of rule-fake-prob and ml-fake-prob; final confidence clamped 55–99%.

## API endpoints (all under `/api`)

- `GET /healthz` — health probe
- `GET /me` — current user (auto-syncs from Clerk on first call)
- `POST /analyze` — analyze a job description (returns combined + ruleBased + ml + topTokens)
- `POST /analyze/batch` — bulk analyze up to 50 items
- `POST /analyze/url` — fetch + analyze a public URL (SSRF-guarded, html→text)
- `GET/POST /history`, `DELETE /history/:id` — per-user history
- `GET /dashboard`, `GET /insights` — user analytics
- `GET /admin/overview|users|keywords|trend|model-metrics`, `DELETE /admin/users/:id`, `PATCH /admin/users/:id/role` — admin only

## Frontend routes

- `/` — landing (signed-out) or redirect to `/dashboard` (signed-in)
- `/sign-in/*?`, `/sign-up/*?` — Clerk auth pages
- `/dashboard`, `/analyze`, `/scan` (image OCR + URL), `/insights`, `/history`, `/profile` — signed-in user pages
- `/admin` — admin-only dashboard (with ML model metrics + confusion matrix)

## Tier 1 academic features (complete)

- ML classifier (Naive Bayes) with confusion matrix, accuracy/precision/recall/F1.
- Side-by-side **Rule vs ML** verdict cards on the analyze page.
- **XAI**: dual-color highlighting in the original text (red = rule signals, amber = ML signals) + token contribution badges.
- **Image OCR scan** — upload a screenshot of a job posting; tesseract.js extracts text in-browser, then dual-engine analysis runs.
- **URL scan** with SSRF-safe fetch and html-to-text extraction.
- **PDF report** export via `jspdf` (`src/lib/pdf-export.ts`).
- **Admin model dashboard** — train/test sizes, vocabulary, accuracy/precision/recall/F1, confusion matrix.

## Workflows

- `artifacts/api-server: API Server` — Express server, port `$PORT`
- `artifacts/jobguard: web` — Vite dev server, port `$PORT`

## Notes for future work

- After editing `lib/api-spec/openapi.yaml`, always re-run `pnpm --filter @workspace/api-spec run codegen`.
- After editing DB schemas in `lib/db/src/schema/*`, run `pnpm --filter @workspace/db run push` (or `push-force` if column conflicts).
- Server-side: use `req.log` (pino), never `console.log`. Use `requireAuth` (and `requireAdmin`) middleware on protected routes.
