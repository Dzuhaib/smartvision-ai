# Smart Vision AI

AI-powered **career & idea diagnostic** platform with:

- a public landing experience,
- a guided AI counselor (career + idea validation) with voice,
- a paid report / vault unlock flow (JazzCash / Easypaisa proof),
- a user vault + reviews + support,
- and an **admin command center** (students, payments, reports, meetings, settings).

Stack: **React 19 + Vite 8 + Tailwind v4**, an **Express/TSX** server that also proxies AI calls,
and **Supabase** (Postgres + Edge Functions) for data and admin actions.

> ⚠️ **Read this first**
> The repository ships with **placeholder configuration only**. The Supabase project used for
> development was a temporary testing project. **You must connect your own Supabase project**
> by following the steps below before deploying. Never reuse or commit the original testing keys.

### Important changes from the testing setup (please read)

The previous testing credentials were **removed from the code** so this project can be deployed
safely. Nothing will silently fall back to the old test project:

- **Admin passcode** — the hardcoded test passcode was removed from `server.ts`. The admin panel
  will now return **503 “not configured”** until you set `ADMIN_PASSCODE` in `.env` **and** the same
  value as the `admin-actions` Edge Function secret (`supabase secrets set ADMIN_PASSCODE=...`).
- **Supabase URL** — the hardcoded old testing URL fallback was removed from `server.ts` and
  `src/services/adminActionsClient.ts`. You **must** set `VITE_SUPABASE_URL` and
  `VITE_SUPABASE_ANON_KEY` in `.env`; the app no longer points at any old project.
- **AI provider keys** — no model API keys (OpenAI/Gemini/Groq/OpenRouter) are hardcoded. Add at
  least one server-side key in `.env` to enable AI features.
- **Database** — you must run `supabase/setup_new_project.sql` + the migrations on **your own**
  project; the old testing database is not used.

> In short: **create your own Supabase project, set your own admin passcode and keys, and run the
> SQL files.** The app will not work against the old testing project.

---

## TL;DR — developer quick start

If you are the developer receiving this PR, do these in order:

1. `npm install`
2. Create a **new Supabase project** → copy **Project URL** + **anon/publishable key**.
3. SQL Editor: run `supabase/setup_new_project.sql`, then `supabase/migrations/*.sql` in filename order.
4. `supabase login && supabase link --project-ref <ref>`
5. `supabase secrets set ADMIN_PASSCODE="<strong>" APP_URL="http://localhost:3000" ADMIN_ALLOWED_ORIGINS="http://localhost:3000"`
6. `supabase functions deploy admin-actions --no-verify-jwt`
7. `cp .env.example .env` → fill Supabase URL/anon key, `ADMIN_PASSCODE`, and one AI key.
8. `npm run dev` → open `http://localhost:3000` (admin: `/?admin=smartlearning`).

Detailed explanations and troubleshooting are below.

---

## Prerequisites

| Tool | Version |
| --- | --- |
| Node.js | **20.19+** (22 LTS recommended) |
| npm | 10+ |
| Supabase CLI | latest (`npm i -g supabase` or `npx supabase`) |
| Supabase account | free tier is enough |
| AI provider key | at least one of Groq / Google Gemini / OpenRouter |

---

## 1. Clone & install

```bash
git clone https://github.com/<your-user>/smartvision-ai.git
cd smartvision-ai
npm install
```

---

## 2. Create your own Supabase project

### 2.1 Create the project and copy keys

1. Go to <https://supabase.com/dashboard> → **New project**.
2. Choose a name, region, and a strong database password.
3. Open **Project Settings → API** and copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon / publishable key** → `VITE_SUPABASE_ANON_KEY`

> The anon/publishable key is safe to expose in the browser.
> **Never** put the `service_role` / secret key in the frontend or in a `VITE_` variable.

### 2.2 Create the database schema

Open **SQL Editor → New query** and run the files **in this order**:

1. `supabase/setup_new_project.sql`
   - This is the one-shot schema for a fresh project (tables, indexes, RLS policies, seed rows).
   - It is idempotent and safe to run again.
2. Then each migration in chronological order:
   - `supabase/migrations/20261202_full_sync_and_auto_report.sql`
   - `supabase/migrations/20261203_permanent_master_sync_fix.sql`
   - `supabase/migrations/20261203_public_privacy_reviews.sql`
   - `supabase/migrations/20261204_payment_first_linear_flow.sql`
   - `supabase/migrations/20261205_payment_schema_alignment.sql`
   - `supabase/migrations/20261206_admin_panel_schema_alignment.sql`

The setup file already creates the full base schema; the migrations are **additive and
idempotent** and keep the admin payment-approval and sync code paths aligned. Running the
migrations after the setup file will not delete data.

> `20261206_admin_panel_schema_alignment.sql` is **required** for the admin panel’s
> payment approval and sync bundle to work.

### 2.3 Deploy the Edge Functions

The admin login and admin actions run inside the `admin-actions` Edge Function
(the repo no longer trusts a passcode check in the browser).

```bash
# 1. Log in and link this folder to your new project
supabase login
supabase link --project-ref <your-project-ref>

# 2. Set the function secrets (use the SAME passcode as ADMIN_PASSCODE in .env)
supabase secrets set \
  ADMIN_PASSCODE="<a strong admin passcode>" \
  APP_URL="http://localhost:3000" \
  ADMIN_ALLOWED_ORIGINS="http://localhost:3000,https://your-domain.com"

# 3. Deploy the function
supabase functions deploy admin-actions --no-verify-jwt
```

Notes:

- `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided to Edge Functions automatically —
  do **not** put the service role key in `.env`.
- `--no-verify-jwt` is required because the app uses a publishable anon key (not a JWT).
  The function still enforces `ADMIN_PASSCODE` internally.
- `ADMIN_ALLOWED_ORIGINS` should list every origin that will call the admin panel
  (comma-separated). Add your production domain there as well.
- Optional/legacy: `supabase/functions/career-diagnostic-agent` can be deployed the same way
  (`supabase functions deploy career-diagnostic-agent --no-verify-jwt`) and needs at least one
  of `GROQ_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY` set as a secret.

---

## 3. Configure `.env`

Create `.env` from the template and fill in your own values:

```bash
cp .env.example .env
```

```dotenv
# Supabase (browser-safe)
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<your anon / publishable key>

# Admin + server
ADMIN_PASSCODE=<must match the Edge Function ADMIN_PASSCODE secret>
APP_URL=http://localhost:3000
PORT=3000

# AI providers (server-side only — at least one is required for AI features)
GROQ_API_KEY=
GEMINI_API_KEY=
OPENROUTER_API_KEY=
```

Important:

- Variables prefixed with `VITE_` are **compiled into the browser bundle**. Only put the
  Supabase URL and anon key there.
- AI provider keys are read by the local server (`server.ts`) and must **not** be prefixed
  with `VITE_`.
- Vite injects `VITE_*` at startup — **restart the dev server after changing `.env`**.
- `.env` is git-ignored. Never commit it.

---

## 4. Run locally

```bash
npm run dev
```

Open <http://localhost:3000>.

If port 3000 is busy (Windows PowerShell):

```powershell
$env:PORT=3100; npm run dev
```

macOS/Linux:

```bash
PORT=3100 npm run dev
```

Health checks:

- `GET /api/gemini/health` → confirms at least one AI key is configured.
- The app loads from the same port (Vite runs in middleware mode in development).

---

## 5. Admin dashboard

- Local URL: <http://localhost:3000/?admin=smartlearning> (also `/admin-sli`)
- Passcode: the `ADMIN_PASSCODE` you set in `.env` **and** in the Edge Function secrets.

Admin capabilities:

- Students, vaults, sessions, activity logs
- Payments ledger + **approve / reject** (this unlocks the user)
- Support queries, meetings, reviews
- Payment account settings and platform settings
- Report generation

The admin sidebar collapses to an icon rail on desktop and becomes a drawer on mobile/tablet.

---

## 6. Build & run in production

```bash
npm run build
NODE_ENV=production npx tsx server.ts
```

On Windows PowerShell:

```powershell
$env:NODE_ENV="production"; npm run build; npx tsx server.ts
```

The server serves the compiled `dist/` folder and the API routes from the same process.
Set `APP_URL`, `ADMIN_ALLOWED_ORIGINS`, and `VITE_SUPABASE_*` to your production values before
building — remember that `VITE_*` values are baked in at build time.

---

## 7. Payment accounts

`setup_new_project.sql` seeds two **dummy** JazzCash/Easypaisa test accounts.

Replace them before going live:

- Admin → **Settings** → payment account editor, or
- Edit the `payment_accounts` table directly.

Users upload a payment screenshot/TID after paying; an admin approves it and the account is
unlocked.

---

## 8. Receipt screenshots (optional external dependency)

Payment proof image upload currently posts to a PHP endpoint
(`/upload-receipt.php`, with a fallback to the previous host). This is a **legacy dependency**
and is the only remaining non-Supabase service.

Options:

1. Host the PHP upload script at `/upload-receipt.php` on your domain.
2. Or switch `uploadReceiptScreenshot()` in `src/services/telemetryStore.ts` to Supabase Storage.

Payment approval still works without an uploaded image (the TID/amount are stored), so this is
optional for a first deployment.

---

## 9. Question banks & dynamic AI validation

The career and idea questionnaires are **data, not code**. They live in [`questions/`](questions) as
JSON and are mirrored into the `public.question_banks` table so a backend agent can load them at
runtime instead of shipping fixed prompts and canned answers.

| File | DB track | Contents |
| --- | --- | --- |
| `questions/career.27.submits.json` | `career_ui` | 7 submits / 26 questions (`Q02`–`Q27`) used by the in-app counselor |
| `questions/career.agent.27.json` | `career_agent` | Verbatim 27-question agent bank (`Q01`–`Q27`) with Roman prompts |
| `questions/idea.25.questions.json` | `idea` | 25 open idea-validation questions + 5 submit openings |

Rebuild everything after editing the TypeScript sources:

```bash
npm run questions:build    # export TS -> JSON, then JSON -> SQL migration
# or separately:
npm run questions:export   # scripts/export-questions.mjs
npm run questions:sql      # scripts/build-questions-sql.mjs
```

Then run the generated `supabase/migrations/20261207_questions_bank.sql` on your project. See
[`questions/README.md`](questions/README.md) for the schema and a Python loader example.

> The idea validator must reason from each user's **actual answers** (customer validation, paying
> demand, competition, capital, runway, stop-loss, team, pre-mortem) and ground its verdict in
> reality. The bank supplies the questions; the agent owns the analysis — no fixed responses.

### Python agent backend

The dynamic agents live in [`backend/`](backend) — a FastAPI service with **no JS/TS**. The idea
agent loads the `question_banks` `idea` track, scores the founder's actual answers across five
dimensions, and returns a bilingual, evidence-grounded verdict. The career agent loads the
`career_agent` track, builds a deterministic RIASEC/VAK/Big Five dossier, and returns a bilingual
eight-module report with 2026 market context and degree/abroad guardrails. Idea validation keeps a
heuristic fallback; the career report is always written by the live LLM agent (Groq → Gemini →
OpenRouter), validated and repaired once if needed. If no valid LLM report can be produced the API
returns `502`/`503` instead of a template.

```bash
npm run backend:setup      # python -m venv backend/.venv
npm run backend:install    # pip install -r backend/requirements.txt
npm run backend:dev        # uvicorn on http://localhost:8000
# npm run build && npm run backend:serve   # serve the built SPA + API from Python only
```

Set `VITE_IDEA_API_URL=http://localhost:8000` in `.env` (included in `.env.example`) and run
`supabase/migrations/20261208_idea_agent_sessions.sql` plus
`supabase/migrations/20261209_career_agent_sessions.sql` to persist sessions. The React app calls the
Python idea agent first and only falls back to the built-in report pipeline if it is unreachable.
Career reports use `VITE_CAREER_API_URL` (falls back to `VITE_IDEA_API_URL`) under `/api/career/*`.
See [`backend/README.md`](backend/README.md).

---

## 10. Troubleshooting

| Symptom | Fix |
| --- | --- |
| Admin login says “not configured” | Set `ADMIN_PASSCODE` in `.env`, restart, and set the same secret: `supabase secrets set ADMIN_PASSCODE=...` |
| Admin login fails / 401 | Confirm `admin-actions` is deployed with `--no-verify-jwt` and the secret matches |
| Admin data is empty | Confirm `VITE_SUPABASE_URL` + anon key are correct and the SQL files were run |
| AI features return 503 | Add at least one of `GROQ_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY` and restart |
| CORS error on admin actions | Add your origin to `ADMIN_ALLOWED_ORIGINS` and redeploy |
| `.env` changes ignored | Restart `npm run dev` (Vite bakes `VITE_*` at startup) |
| `node server.ts` fails | Use `npx tsx server.ts` (TypeScript needs the `tsx` loader) |

---

## 11. Security checklist

- [ ] New Supabase project created; original testing keys are **not** used.
- [ ] `.env` is **not** committed.
- [ ] `ADMIN_PASSCODE` is strong and identical in `.env` and Edge Function secrets.
- [ ] `ADMIN_ALLOWED_ORIGINS` lists only your real domains.
- [ ] `service_role` key exists **only** inside Edge Function secrets and the Python backend env.
- [ ] The Python backend never exposes `service_role` to the browser; only `VITE_IDEA_API_URL` is public.
- [ ] Rotate any key that was ever shared in chat, screenshots, or old commits.
- [ ] Replace seeded dummy payment accounts.

---

## Project structure

```
├─ server.ts                 # Express + Vite middleware + AI proxy + admin passcode route
├─ backend/                  # Python FastAPI idea-validation agent (no JS/TS)
│  ├─ app/                   # main, config, banks, llm, heuristics, engine, store
│  └─ tests/                 # pytest suite
├─ questions/                # Data-driven question banks (JSON) + README
├─ scripts/                  # export-questions.mjs, build-questions-sql.mjs
├─ src/
│  ├─ App.tsx                # App shell, routing/state, admin gate
│  ├─ components/            # Landing, counselor, dashboard, admin modules
│  ├─ services/              # Supabase telemetry, admin client, stores
│  └─ career-agent/          # Multi-agent career diagnostic pipeline + PDF/HTML
├─ supabase/
│  ├─ setup_new_project.sql  # One-shot schema for a fresh project
│  ├─ migrations/            # Additive schema alignment
│  └─ functions/
│     ├─ admin-actions/      # Admin auth + payments + sync (service role)
│     └─ career-diagnostic-agent/
├─ .env.example
└─ README.md
```

---

## License

Add your preferred license (e.g. MIT) if this repository will be public.
