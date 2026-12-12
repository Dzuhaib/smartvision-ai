# Smart Vision AI Python Agents

FastAPI backend for the **idea-validation** and **career-diagnostic** agents.

The idea agent validates a business idea from the founder's **actual answers**. It loads the
25-question bank from Supabase (`question_banks.track = 'idea'`, local JSON fallback), optionally
uses an LLM (Groq → Gemini → OpenRouter), and always has an **answer-grounded heuristic engine** so
it works with no API keys.

The career agent loads the 27-question `career_agent` bank, builds a deterministic psychometric
dossier (RIASEC, VAK, Big Five/grit, telemetry, consistency, hard locks, persona), and returns a
bilingual eight-module report with a 2026 knowledge base and guardrails for degree/abroad goals.
Its visible prose is **always written by the live LLM agent**, then schema-validated, repaired once
if needed, and overlaid with deterministic scores/deals. If no provider is configured the API returns
`503 career_llm_required`; if generation still fails after repair it returns `502 career_llm_failed`.
There is no template fallback for career reports.

No JavaScript/TypeScript runs here — this service is the agent backend.

## What it does

- **Dynamic questions** — `next-question` walks the idea bank and returns the next unanswered
  question plus a targeted probe based on the weakest dimension.
- **Reality-grounded verdict** — scores founder evidence, customer/paying proof, market position,
  capital/runway, and execution/risk, quoting the user's own answers.
- **Career dossier + report** — routes the user to Beginner / Stuck Hustler / Business Owner pivot,
  respects hard locks (low discipline, urgent cash, mobile-only, core fear), validates degree and
  abroad dreams, and asks the live LLM to write fresh prose for every module.
- **No canned output** — every red/green flag, reality check, roadmap, stop-loss rule, and
  assumption is derived from the submitted answers. Career prose is unique per session; if the LLM
  cannot produce a valid report, the API fails clearly instead of returning a template.
- **Persistence** — idea sessions live in `idea_agent_sessions`; career sessions live in
  `career_agent_sessions` (service role). Without Supabase both keep sessions in memory.

## Setup

```bash
# from the repo root
python -m venv backend/.venv
backend\.venv\Scripts\Activate.ps1      # Windows PowerShell
# source backend/.venv/bin/activate      # macOS/Linux

pip install -r backend/requirements.txt
copy backend\.env.example backend\.env   # then fill values (optional for local heuristic mode)
```

Add the session table to Supabase (SQL Editor or CLI):

```bash
# run supabase/migrations/20261208_idea_agent_sessions.sql
# run supabase/migrations/20261209_career_agent_sessions.sql
```

## Run

```bash
# from the repo root
backend\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000 --app-dir backend
```

- API: http://localhost:8000
- Docs: http://localhost:8000/docs
- Health: http://localhost:8000/health

After `npm run build`, the backend can also serve the built React app (including `/audio` and other
`public/` assets) from `dist/`:

```bash
backend\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000 --app-dir backend
# or: npm run backend:serve
```

The React app calls this via `VITE_IDEA_API_URL` (default `http://localhost:8000`). Set it to
`off` to skip the Python agent and use the old report pipeline.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Service + provider status |
| `GET` | `/api/idea/bank` | Questions + openings + bank source |
| `POST` | `/api/idea/next-question` | Next unanswered question + weakest-dimension probe |
| `POST` | `/api/idea/validate` | One-shot verdict from an answers object |
| `POST` | `/api/idea/sessions` | Create a session |
| `GET` | `/api/idea/sessions/{id}` | Session state |
| `POST` | `/api/idea/sessions/{id}/answers` | Save one answer, return next question |
| `POST` | `/api/idea/sessions/{id}/validate` | Validate the session and persist the verdict |
| `GET` | `/api/career/bank` | 27-question career bank + bank source |
| `POST` | `/api/career/analyze` | One-shot bilingual eight-module career report |
| `POST` | `/api/career/sessions` | Create a career session |
| `GET` | `/api/career/sessions/{id}` | Career session state + progress |
| `POST` | `/api/career/sessions/{id}/answers` | Save one career answer + progress |
| `POST` | `/api/career/sessions/{id}/analyze` | Analyze the session and persist the report |
| `POST` | `/api/career/qa` | Free-form question: web search + AI answer + deal promotion |
| `POST` | `/api/idea/qa` | Free-form question (idea flow): web search + AI answer + deal promotion |

### Example

```bash
curl -X POST http://localhost:8000/api/idea/validate ^
  -H "Content-Type: application/json" ^
  -d "{\"use_llm\": false, \"answers\": {\"founderIdentity\": \"Sara, 23, Karachi\", \"coreBusinessIdea\": \"Budget meal prep for students\", \"realCustomerValidation\": \"A - spoke to 12 students\", \"payingMarketProof\": \"A - 5 paid deposits\", \"thirtyDayActionPlan\": \"Interview 10, collect 5 pre-orders, launch landing page\"}}"
```

The response contains a `verdict` with `score`, `status`, `dimensions`, `evidence_rows`,
`red_flags`, `reality_checks`, `roadmap`, `stop_loss`, `assumptions_to_test`, `next_probe`, and
`quotes` (the exact answer snippets the verdict is based on).

## Tests

```bash
python -m pytest backend/tests -q
```

Covers the idea heuristic scoring/grounding and the career dossier, routing, hard locks,
degree/abroad validation, hygiene, bilingual module contract, and all API routes (no network calls).

## Layout

```
backend/
├─ app/
│  ├─ main.py        # FastAPI routes + CORS
│  ├─ config.py      # env settings
│  ├─ models.py      # idea request models
│  ├─ banks.py       # Supabase/local question bank loader
│  ├─ llm.py         # Groq → Gemini → OpenRouter JSON waterfall
│  ├─ heuristics.py  # idea answer-grounded scoring + verdict
│  ├─ engine.py      # idea LLM merge/validation, next-question logic
│  ├─ store.py       # idea session persistence (Supabase REST or memory)
│  └─ career/
│     ├─ engine.py       # bilingual eight-module report + LLM merge
│     ├─ signals.py      # RIASEC/VAK/Big Five/telemetry dossier
│     ├─ guardrails.py   # category, degree/abroad, hard locks, anti-fit
│     ├─ catalog.py      # 8 deals + scoring
│     ├─ questions.py    # bank normalization + transcript
│     ├─ knowledge.py    # 2026 knowledge loader
│     ├─ hygiene.py      # raw-label/duplicate cleanup
│     ├─ models.py       # career request models
│     ├─ store.py        # career session persistence
│     ├─ knowledge/      # 2026.json
│     └─ prompts/        # master_diagnostic.md
└─ tests/
```
