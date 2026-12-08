# Question Banks

The career and idea questionnaires are stored here as **data, not code**. They are generated from
the TypeScript sources so the React app and any backend agent (for example a Python career/idea
agent) can load the exact same questions at runtime.

| File | DB track | Contents |
| --- | --- | --- |
| `career.27.submits.json` | `career_ui` | 7 submits / 26 questions (`Q02`–`Q27`) used by the in-app counselor UI |
| `career.agent.27.json` | `career_agent` | Verbatim 27-question agent bank (`Q01`–`Q27`) with Roman prompts + `diagnosticTag` |
| `idea.25.questions.json` | `idea` | 25 open idea-validation questions + 5 submit openings |

> The UI bank intentionally starts at `Q02`; `Q01` (identity) is handled during onboarding. The
> agent bank is the canonical `Q01`–`Q27` set.

## Regenerate

After editing the TypeScript question sources (`src/data/careerAssessment27.ts`,
`src/data/ideaData.ts`, `src/career-agent/careerQuestions.ts`), rebuild both the JSON and the SQL
migration:

```bash
npm run questions:build    # export TS -> JSON, then JSON -> SQL
```

Or individually:

```bash
npm run questions:export   # scripts/export-questions.mjs  -> questions/*.json
npm run questions:sql      # scripts/build-questions-sql.mjs -> supabase/migrations/20261207_questions_bank.sql
```

Then run `supabase/migrations/20261207_questions_bank.sql` on your project (SQL Editor or CLI).
Do **not** hand-edit the generated SQL.

## Database

The migration creates `public.question_banks`:

| Column | Type | Notes |
| --- | --- | --- |
| `track` | `text` PK | `career_ui`, `career_agent`, `idea` |
| `version` | `integer` | Bank version |
| `is_active` | `boolean` | Only active banks should be used |
| `payload` | `jsonb` | The full bank (submits, questions, openings) |
| `updated_at` | `timestamptz` | Auto-updated |

It has RLS enabled with a public **read** policy; writes should use the service role.

## Loading from a backend agent (Python)

```python
from supabase import create_client

supabase = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

def load_bank(track: str) -> dict:
    return (
        supabase.table("question_banks")
        .select("payload, version")
        .eq("track", track)
        .eq("is_active", True)
        .single()
        .execute()
    ).data["payload"]

career = load_bank("career_agent")
idea = load_bank("idea")
```

The agent should then choose follow-ups and produce its verdict from each user's **actual answers**
(customer validation, paying-market proof, competition, capital, runway, stop-loss, etc.). The bank
supplies the questions; the agent owns the reasoning and must stay grounded in reality instead of
replaying fixed responses.
