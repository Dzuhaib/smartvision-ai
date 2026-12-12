"""Backtest for the free-form Q&A endpoint (POST /api/career/qa).

Uses the seeded Hamza Tariq profile (src/data/seedAdminData.ts) as the
counseling context, then asks a small set of questions through the QA
endpoint (web search + heuristic answer + deal promotion).
"""

from __future__ import annotations

import asyncio
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from fastapi.testclient import TestClient

from app.career.store import create_session as create_career_session
from app.career.store import save_answer as save_career_answer

ROOT = Path(__file__).resolve().parent.parent
OUT_PATH = ROOT / "reports" / "backtest_qa_results.json"

# Seeded Hamza Tariq profile (src/data/seedAdminData.ts)
SEED_ANSWERS = {
    "nameAndAge": "Hamza Tariq, 21 Years",
    "city": "Lahore",
    "education": "Bachelors / University",
    "device": "Laptop / PC Hai",
    "dailyHours": "3-4 Hours Daily",
    "experience": "Basic Coding",
    "interest": "AI, Tech & Coding",
    "englishLevel": "Fluent English",
    "careerGoal": "Ghar Baith Kar Dollar Freelancing",
    "biggestFear": "AI Ki Wajah Se Job Khatam Hone Ka Dar",
}

QUESTIONS = [
    "Which Smart Learning deal best matches my profile?",
    "How do I get my first paid freelance client?",
    "What courses should I take in the next 30 days?",
]


def main() -> None:
    from app.main import app

    async def setup() -> str:
        session = await create_career_session(
            user_ref="backtest-hamza",
            user_name="Hamza Tariq",
            city="Lahore",
        )
        for qid, value in SEED_ANSWERS.items():
            await save_career_answer(session["id"], qid, None, value, None)
        return session["id"]

    session_id = asyncio.run(setup())
    client = TestClient(app)

    results = []
    for question in QUESTIONS:
        response = client.post(
            "/api/career/qa",
            json={"question": question, "session_id": session_id, "use_llm": False},
        )
        data = response.json()
        results.append(
            {
                "question": question,
                "ok": bool(data.get("ok")),
                "answer": data.get("answer"),
                "deals": data.get("deals"),
                "search_result_count": len(data.get("search_results") or []),
            }
        )

    session_response = client.get(f"/api/career/sessions/{session_id}")
    session = session_response.json()["session"]
    output = {
        "user": "Hamza Tariq",
        "city": "Lahore",
        "questions": QUESTIONS,
        "results": results,
        "qa_transcript_count": len(session.get("qa_transcript") or []),
        "qa_transcript": session.get("qa_transcript") or [],
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as handle:
        json.dump(output, handle, indent=2, ensure_ascii=False)
    print(f"backtest written to {OUT_PATH}")


if __name__ == "__main__":
    main()
