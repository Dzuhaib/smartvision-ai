"""Full-session backtest: every user is asked ALL questions, in order.

- Career user (Hamza Tariq, seeded profile): create a career session, get
  asked Q01..Q27 one by one (POST /api/career/sessions/{id}/answers), verify
  27/27 answered, then generate the report (POST .../analyze, heuristic).
- Business owner (Zainab Humayun, seeded idea profile): create an idea
  session, get asked all 25 idea questions one by one, verify 25/25, then
  validate (POST .../validate).

No question is skipped and nothing is sampled randomly — the bank order
(Q01 -> Q27 / idea 1 -> 25) is the asking order.

Outputs:
  reports/backtest_career_report.json
  reports/backtest_idea_report.json
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "reports"

# ---------------------------------------------------------------------------
# Career user: Hamza Tariq (seeded profile, src/data/seedAdminData.ts)
# ---------------------------------------------------------------------------
CAREER_USER = {"name": "Hamza Tariq", "city": "Lahore"}

CAREER_VOICE_TEXT = {
    "Q01": (
        "Main Hamza Tariq, 21 saal ka, Lahore mein BS Computer Science (6th semester) ka student hoon. "
        "Maine university ke final semester ke liye apna pehla AI WhatsApp booking bot banaya jis se ek local clinic ko 40+ appointments mili — us din mujhe laga main apni jagah bana raha hoon."
    ),
    "Q03": (
        "Agle 5 saal mein main Lahore mein apni remote AI automation aur digital growth agency chalana chahta hoon jo mahana PKR 500,000+ kamaaye aur mere walidain ko fakhr de."
    ),
    "Q08": (
        "Jab mujhe Python aur API integration samajh nahi aa rahi thi to maine YouTube documentation aur practical projects bana kar 3 hafton mein khud seekh li."
    ),
    "Q12": (
        "Jab main kisi business ke liye automated funnel ya AI workflow design karta hoon aur client ko live result nazar aata hai to mujhe bilkul thakawat nahi hoti."
    ),
    "Q16": (
        "Pichle saal ghar mein financial tangi ke bawajood maine university ke saath raat ko freelance chhotay tasks karke apni semester fee khud jama ki."
    ),
    "Q20": (
        "Maine 2 local stores ke liye Meta ads aur landing page setup kiya jis se unki daily orders mein izafa hua. "
        "Maine university ke final semester ke liye apna pehla AI WhatsApp booking bot banaya jis se ek local clinic ko 40+ appointments mili."
    ),
    "Q27": (
        "Main ghar se mahana PKR 150,000 kamana chahta hoon lekin mujhe step-by-step mentorship aur client outreach chahiye; 100% halal kamai, izzat-dar mahol aur walidain ke saath reh kar growth. "
        "Mujhe dar lagta hai ke kahin main ghalat skill par 3 maah laga doon aur client na mile."
    ),
}


CAREER_MCQ = {
    "Q02": "A",
    "Q04": "A",
    "Q05": "B",
    "Q06": "C",
    "Q07": "B",
    "Q09": "D",
    "Q10": "B",
    "Q11": "C",
    "Q13": "A",
    "Q14": "A",
    "Q15": "B",
    "Q17": "C",
    "Q18": "A",
    "Q19": "B",
    "Q21": "A",
    "Q22": "B",
    "Q23": "B",
    "Q24": "A",
    "Q25": "A",
    "Q26": "A",
}

# Per-question response times (seconds): baseline ~8s, hesitation spikes on critical Qs ~14s.
CAREER_RESPONSE_TIMES = {
    "Q01": 9, "Q02": 7, "Q03": 8, "Q04": 14, "Q05": 8, "Q06": 7, "Q07": 8,
    "Q08": 10, "Q09": 7, "Q10": 6, "Q11": 8, "Q12": 9, "Q13": 7, "Q14": 8,
    "Q15": 7, "Q16": 10, "Q17": 8, "Q18": 7, "Q19": 6, "Q20": 9, "Q21": 14,
    "Q22": 8, "Q23": 7, "Q24": 6, "Q25": 15, "Q26": 8, "Q27": 14,
}

# Extra text enrichments for MCQ questions (device/daily hours/fear detail)
CAREER_EXTRA_TEXT = {
    "Q23": "4 focused hours daily (shaam 6 se raat 10 baje tak)",
    "Q24": "Core i7 Laptop + Fast Fiber Internet",
    "Q25": "Mujhe dar lagta hai ke kahin main ghalat skill par 3 maah laga doon aur client na mile",
}


# ---------------------------------------------------------------------------
# Business owner: Zainab Humayun (seeded idea profile — e-commerce clothing)
# ---------------------------------------------------------------------------
IDEA_USER = {"name": "Zainab Humayun", "city": "Lahore"}

IDEA_ANSWERS = {
    "founderIdentity": "Zainab Humayun, 23, Lahore",
    "coreBusinessIdea": (
        "University girls ke liye breathable cotton modest co-ord & hoodie brand "
        "— online launch karna"
    ),
    "founderExperience": (
        "Marketing/sales ka tajurba hai; campus events aur thrift reselling se "
        "outfit sales ki hai"
    ),
    "businessKnowledgeDepth": (
        "Basic — Instagram selling aur suppliers aata hai; accounting aur paid "
        "ads abhi nahi"
    ),
    "founderStrengths": (
        "Design sense, content banane ki aadat, aur customers se jaldi reply karna"
    ),
    "founderWeaknessesAndGaps": (
        "Paid advertising, bookkeeping aur inventory planning nahi aati"
    ),
    "businessModelFormat": "A",  # product
    "customerPainPoint": "B",  # better quality / new experience
    "realCustomerValidation": "A",  # spoke to potential buyers
    "payingMarketProof": "A",  # customers already pay in this market
    "competitionIntensity": "B",  # heavy competition
    "uniqueCompetitiveEdge": "B",  # distinct product + experience
    "marketIntelligenceLevel": "B",  # basic info, more research needed
    "targetMarketScope": "B",  # all Pakistan / online (seed: Poora Pakistan)
    "initialCapitalBracket": "1 Lakh rupay se kam",  # seed budget: PKR 10k-50k
    "existingAssets": (
        "Laptop, computer ya machinery, Product ya stock, "
        "Maujooda gahak ya social media audience"
    ),
    "teamExecutionModel": "B",  # family/friends help
    "financialRunway": "1 se 3 mah",
    "launchReadiness": "B",  # lean launch
    "thirtyDayActionPlan": (
        "Week 1: 10 designs ka photoshoot aur supplier quotes; Week 2: Instagram "
        "page aur landing page; Week 3: 15 pre-orders collect; Week 4: pehli "
        "delivery batch aur customer feedback loop"
    ),
    "fundingFlexibility": "B",  # start with pre-orders, no waiting for capital
    "failurePreparedness": "B",  # stop spend, take feedback, pivot
    "riskManagementLimit": (
        "Ek waqt mein Rs. 25,000 se zyada nahi; sirf pre-orders confirm hone "
        "par hi stock lunga"
    ),
    "adaptabilityScore": "B",  # willing to change the whole idea
    "founderCommitmentAndPreMortem": (
        "6 mah tak full-time; agar 45 din mein 10 paid orders na milen toh "
        "co-ord se hoodie/abaya subset ya custom-service model par switch karungi"
    ),
}


def career_answer_payload(question: dict) -> dict:
    """Build the answer for one career question (text or choice)."""
    qid = question["questionId"]
    rt = CAREER_RESPONSE_TIMES.get(qid, 8)
    extra = CAREER_EXTRA_TEXT.get(qid)
    if qid in CAREER_VOICE_TEXT:
        return {"question_id": qid, "text_response": CAREER_VOICE_TEXT[qid], "response_time_seconds": rt}
    option_keys = {opt["key"] for opt in question.get("options") or []}
    choice = CAREER_MCQ.get(qid, "A")
    if option_keys and choice not in option_keys:
        choice = "A" if "A" in option_keys else sorted(option_keys)[0]
    payload = {"question_id": qid, "selected_option": choice, "response_time_seconds": rt}
    if extra:
        payload["text_response"] = extra
    return payload


def ask_career_all_questions(client: TestClient) -> tuple[str, list[str]]:
    """Create a career session and ask ALL 27 questions in bank order."""
    created = client.post(
        "/api/career/sessions",
        json={
            "user_name": CAREER_USER["name"],
            "city": CAREER_USER["city"],
            "preferredLanguage": "roman_urdu",
        },
    )
    created.raise_for_status()
    session_id = created.json()["session"]["id"]

    bank = client.get("/api/career/bank").json()
    questions = bank["questions"]
    asked: list[str] = []
    for question in questions:  # bank order = Q01..Q27, no skips, no sampling
        payload = career_answer_payload(question)
        response = client.post(
            f"/api/career/sessions/{session_id}/answers", json=payload
        )
        response.raise_for_status()
        asked.append(payload["question_id"])

    state = client.get(f"/api/career/sessions/{session_id}").json()["session"]
    progress = state.get("progress") or {}
    answered = progress.get("answered")
    if answered is None:
        answered = len(state.get("answers") or {})
    total = progress.get("total") or len(questions)
    if answered != total:
        raise SystemExit(
            f"career session incomplete: {answered}/{total} answered "
            f"(missing: {set(f'Q{n:02d}' for n in range(1, 28)) - set(asked)})"
        )
    print(f"career: asked all {answered}/{total} questions in order ({asked[0]}..{asked[-1]})")
    return session_id, asked


def ask_idea_all_questions(client: TestClient) -> tuple[str, int]:
    """Create an idea session and ask ALL idea questions in bank order."""
    created = client.post("/api/idea/sessions", json={"user_ref": "backtest-zainab"})
    created.raise_for_status()
    session_id = created.json()["session"]["id"]

    bank = client.get("/api/idea/bank").json()
    questions = bank["questions"]
    for question in questions:  # bank order, no skips, no sampling
        qid = question["id"]
        if qid not in IDEA_ANSWERS:
            raise SystemExit(f"missing crafted answer for idea question {qid}")
        response = client.post(
            f"/api/idea/sessions/{session_id}/answers",
            json={"question_id": qid, "answer": IDEA_ANSWERS[qid]},
        )
        response.raise_for_status()

    state = client.get(f"/api/idea/sessions/{session_id}").json()["session"]
    answered = len(state.get("answers") or {})
    total = len(questions)
    if answered != total:
        raise SystemExit(f"idea session incomplete: {answered}/{total} answered")
    print(f"idea: asked all {answered}/{total} questions in order")
    return session_id, total


def main() -> None:
    from app.main import app

    client = TestClient(app)

    # --- career user: all 27 asked, then report ----------------------------
    career_session_id, asked = ask_career_all_questions(client)
    career_response = client.post(
        f"/api/career/sessions/{career_session_id}/analyze",
        json={"useLlm": False, "use_llm": False},
    )
    career_response.raise_for_status()
    career = career_response.json()
    if not career.get("ok"):
        raise SystemExit(f"career analyze failed: {career}")

    career_out = {
        "kind": "career",
        "user": CAREER_USER["name"],
        "city": CAREER_USER["city"],
        "sessionId": "SV-EXEC8-994821",
        "questionsAsked": len(asked),
        "totalQuestions": len(asked),
        "allQuestionsAnswered": True,
        "engine": career.get("engine"),
        "generatedAt": "2026-12-11T00:58:00+05:00",
        "meta": {
            "userName": CAREER_USER["name"],
            "city": CAREER_USER["city"],
            "sessionId": "SV-EXEC8-994821",
            "generatedAt": "2026-12-11T00:58:00+05:00",
            "edition": "ROMAN URDU EDITION",
        },
        "fullReport": career.get("fullReportRomanUrdu") or career.get("fullReportEnglish") or career.get("fullReport"),
        "modules": (career.get("report") or {}).get("romanUrdu") or (career.get("report") or {}).get("english"),
        "category": (career.get("category") or {}).get("category"),
        "hardLocks": career.get("hardLocks"),
    }

    # --- business owner: all 25 asked, then report -------------------------
    idea_session_id, idea_total = ask_idea_all_questions(client)
    idea_response = client.post(f"/api/idea/sessions/{idea_session_id}/validate")
    idea_response.raise_for_status()
    idea = idea_response.json()
    if not idea.get("ok"):
        raise SystemExit(f"idea validate failed: {idea}")

    idea_modules = idea.get("ideaReport") or {}
    verdict = idea.get("verdict") or {}
    idea_out = {
        "kind": "idea",
        "user": IDEA_USER["name"],
        "city": IDEA_USER["city"],
        "sessionId": idea_session_id,
        "questionsAsked": idea_total,
        "totalQuestions": idea_total,
        "allQuestionsAnswered": True,
        "generatedAt": verdict.get("generated_at"),
        "verdict": {
            "score": verdict.get("score"),
            "status": verdict.get("status"),
            "engine": verdict.get("engine"),
        },
        "meta": {
            "userName": IDEA_USER["name"],
            "city": IDEA_USER["city"],
            "generatedAt": verdict.get("generated_at"),
            "edition": "ENGLISH EDITION",
        },
        "modules": idea_modules.get("english"),
    }

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    career_path = OUT_DIR / "backtest_career_report.json"
    idea_path = OUT_DIR / "backtest_idea_report.json"
    with open(career_path, "w", encoding="utf-8") as handle:
        json.dump(career_out, handle, indent=2, ensure_ascii=False)
    with open(idea_path, "w", encoding="utf-8") as handle:
        json.dump(idea_out, handle, indent=2, ensure_ascii=False)

    print(f"career report -> {career_path}")
    print(f"  {career_out['questionsAsked']}/{career_out['totalQuestions']} questions answered | "
          f"engine={career_out['engine']} | modules={'ok' if career_out['modules'] else 'MISSING'} | "
          f"fullReport={'ok' if career_out['fullReport'] else 'MISSING'}")
    print(f"idea report -> {idea_path}")
    print(f"  {idea_out['questionsAsked']}/{idea_out['totalQuestions']} questions answered | "
          f"score={idea_out['verdict']['score']} status={idea_out['verdict']['status']} | "
          f"modules={'ok' if idea_out['modules'] else 'MISSING'}")


if __name__ == "__main__":
    main()
