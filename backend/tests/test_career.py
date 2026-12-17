from __future__ import annotations

import asyncio
import copy
import json

import pytest
from fastapi.testclient import TestClient

import app.career.engine as career_engine
from app.banks import _load_local
from app.career.engine import CareerReportError, analyze_career, build_heuristic_report
from app.career.guardrails import degree_abroad_signals, route_category
from app.career.hygiene import report_has_bugs
from app.career.policy import apply_career_guardrails, apply_idea_guardrails
from app.career.questions import normalize_assessment
from app.config import Settings
from app.main import app

client = TestClient(app)


def _raw_answers() -> dict[str, dict[str, str]]:
    answers = {f"Q{number:02d}": {"selectedOption": "A"} for number in range(1, 28)}
    for qid in ("Q01", "Q03", "Q08", "Q12", "Q16", "Q20", "Q27"):
        answers[qid]["textResponse"] = (
            "Main apna schedule daily complete karta hoon aur client ka project finish kiya. "
            "Family support karti hai aur main business build karna chahta hoon."
        )
    answers["Q23"]["selectedOption"] = "B"
    answers["Q24"]["selectedOption"] = "A"
    return answers


def _assessment(**changes: str):
    answers = _raw_answers()
    for qid, value in changes.items():
        answers[qid]["textResponse"] = value
    return normalize_assessment(
        {
            "sessionId": "career-test",
            "userName": "Ayesha",
            "city": "Lahore",
            "answers": answers,
        }
    )


def _settings(*, llm: bool) -> Settings:
    return Settings(
        supabase_url="",
        supabase_key="",
        groq_api_key="test-key" if llm else "",
        gemini_api_key="",
        openrouter_api_key="",
        allowed_origins=(),
        request_timeout_seconds=1.0,
        llm_timeout_seconds=1.0,
        bank_cache_seconds=60.0,
        bank_table="question_banks",
    )


def _fake_llm_payload() -> dict:
    result = build_heuristic_report(_assessment(), _load_local("career_agent"))
    source = copy.deepcopy(result["report"])
    for language in ("english", "romanUrdu"):
        source[language]["module1"]["coreStrengths"] = [
            f"Fresh strength one for {language}.",
            f"Fresh strength two for {language}.",
            f"Fresh strength three for {language}.",
        ]
        source[language]["module3"]["primaryCognitiveReasoning"] = (
            f"Fresh cognitive reasoning for {language} tied to the user's own evidence."
        )
        source[language]["module7"]["greetingHeader"] = (
            "Assalam-o-Alaikum, Ayesha. This session-specific opening was written fresh."
        )
        source[language]["module6"]["months"][0]["goal"] = (
            f"Fresh first milestone for {language}."
        )
    text = json.dumps(source, ensure_ascii=False)
    for phrase in career_engine._BANNED_PHRASES:
        text = text.replace(phrase, "first paid skill")
    text = text.replace("template", "diagnostic")
    return json.loads(text)


def test_heuristic_report_has_eight_bilingual_modules():
    result = build_heuristic_report(_assessment(), _load_local("career_agent"))

    assert result["engine"] == "heuristic"
    assert result["provider"] == "rules"
    assert result["category"]["category"].startswith("CATEGORY_")
    assert result["knowledgeEdition"]
    assert result["sources"]
    for language in ("english", "romanUrdu"):
        report = result["report"][language]
        assert set(report) == {f"module{number}" for number in range(1, 9)}
        assert len(report["module1"]["coreStrengths"]) == 3
        assert report["module2"]["evidenceRows"]
        assert 45 <= report["module3"]["primaryMatchPercent"] <= 97
        assert len(report["module4"]["rows"]) == 4
        assert report["module5"]["trapsToAvoid"]
        assert report["module6"]["months"]
        assert report["module7"]["summaryBullets"]
        assert report["module8"]["deals"][0]["dealNumber"]
    assert not report_has_bugs(result["report"])


def test_degree_and_abroad_goal_is_validated_not_opposed():
    assessment = _assessment(
        Q27="I want to do MBBS in Germany and need a scholarship for medical admission."
    )
    signals = degree_abroad_signals(assessment)

    assert signals["degree"] is True
    assert signals["abroad"] is True
    assert signals["dedicatedProfession"] == "mbbs"
    assert "degree" in signals["upgradeScript"].lower()

    result = build_heuristic_report(assessment, _load_local("career_agent"))
    assert result["degreeAbroad"]["degree"] is True
    assert result["degreeAbroad"]["abroad"] is True
    assert any("Dropping the degree or abroad goal" in item for item in result["antiFit"])


def test_mobile_only_lock_filters_heavy_pc_paths():
    answers = _raw_answers()
    answers["Q24"]["selectedOption"] = "C"
    assessment = normalize_assessment({"answers": answers})
    result = build_heuristic_report(assessment, _load_local("career_agent"))

    assert result["dossier"]["hardConflictConstraints"]["ruleC_mobileOnlyFilter"] is True
    assert any("Mobile only" in item for item in result["hardLocks"])
    assert any("PC-only" in item for item in result["antiFit"])


def test_degree_detection_does_not_match_substrings():
    assessment = _assessment(
        Q27="The shop is busy because customers keep asking for online delivery and better stock."
    )
    signals = degree_abroad_signals(assessment)

    assert signals["degree"] is False
    assert signals["abroad"] is False


def test_running_business_routes_to_owner_pivot():
    answers = _raw_answers()
    answers["Q01"]["textResponse"] = (
        "I run a shop with a team of employees and an agency serving local companies."
    )
    answers["Q21"]["selectedOption"] = "C"
    answers["Q22"]["selectedOption"] = "C"
    assessment = normalize_assessment({"answers": answers})

    category = route_category(assessment)
    assert category["category"] == "CATEGORY_3_BUSINESS_OWNER_PIVOT"
    assert category["confidence"] >= 0.5


def test_career_bank_returns_27_questions():
    response = client.get("/api/career/bank")
    assert response.status_code == 200
    body = response.json()
    assert body["ok"] is True
    assert body["meta"]["question_count"] == 27
    assert len(body["questions"]) == 27
    assert body["questions"][0]["questionId"] == "Q01"


def test_career_analyze_endpoint_uses_heuristic():
    response = client.post(
        "/api/career/analyze",
        json={"use_llm": False, "answers": _raw_answers()},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["ok"] is True
    assert body["engine"] == "heuristic"
    assert body["report"]["english"]["module3"]["primaryTrackTitle"]
    assert body["question_bank_source"] in {"local", "supabase"}


def test_career_analyze_endpoint_returns_full_report_shapes():
    response = client.post(
        "/api/career/analyze",
        json={"use_llm": False, "answers": _raw_answers()},
    )
    assert response.status_code == 200
    body = response.json()

    expected_pages = {
        "language",
        "page_1_personality_and_nlp",
        "page_2_positive_strengths_and_cognitive_dna",
        "page_3_career_fit_vs_mismatch",
        "page_4_six_month_roadmap_and_earning",
        "master_revelation_five_parts",
    }
    assert expected_pages <= set(body["fullReportEnglish"])
    assert expected_pages <= set(body["fullReportRomanUrdu"])
    assert body["fullReport"]["language"] == "roman_urdu"
    assert body["fullReportEnglish"]["language"] == "roman_urdu"
    fit = body["fullReportEnglish"]["page_3_career_fit_vs_mismatch"]["top_3_careers"]
    assert len(fit) >= 3
    reconsider = body["fullReportEnglish"]["page_3_career_fit_vs_mismatch"].get("careers_to_reconsider") or []
    assert len(reconsider) >= 3
    scores = [int(str(c["match_percentage"]).rstrip("%")) for c in fit]
    assert scores == sorted(scores, reverse=True)
    assert [c["rank"] for c in fit] == list(range(1, len(fit) + 1))
    assert len({tuple(c["evidence_supporting"]) for c in fit}) >= 2
    resource = body["fullReportEnglish"]["resource_profile"]
    assert resource["primary_device"] in {"smartphone", "laptop_or_pc", "mixed", "unknown"}
    assert "Unknown fields are not treated as proof of limited access." in resource["notes"]
    revelation = body["fullReportEnglish"]["master_revelation_five_parts"]
    assert set(revelation) == {
        "part_1_deep_psychological_mirror",
        "part_2_friction_forensics",
        "part_3_blind_spots_and_self_sabotage",
        "part_4_hyper_aligned_paths",
        "part_5_ninety_day_ignition_roadmap",
    }

    envelope = body["intelligenceReport"]
    assert envelope["mode"] == "career"
    assert envelope["aiGenerated"] is False
    assert envelope["careerReport"]["english"]["module1"]["clarityScore"] == (
        body["report"]["english"]["module1"]["clarityScore"]
    )
    assert body["guardrails"]["version"] >= 1
    assert body["guardrails"]["maxDeals"] == 3


def test_career_analyze_requires_llm_when_requested(monkeypatch):
    monkeypatch.setattr(career_engine, "get_settings", lambda: _settings(llm=False))

    response = client.post("/api/career/analyze", json={"answers": _raw_answers()})

    assert response.status_code == 503
    assert response.json()["detail"]["code"] == "career_llm_required"


def test_career_analyze_endpoint_returns_llm_agent_report(monkeypatch):
    payload = _fake_llm_payload()

    async def fake_call_json(system: str, user: str, *, temperature: float = 0.3):
        return payload, "fake:model"

    monkeypatch.setattr(career_engine, "call_json", fake_call_json)
    monkeypatch.setattr(career_engine, "get_settings", lambda: _settings(llm=True))

    response = client.post("/api/career/analyze", json={"answers": _raw_answers()})

    assert response.status_code == 200
    body = response.json()
    assert body["engine"] == "llm-agent"
    assert body["provider"] == "fake:model"
    assert body["narrativeSeed"]
    assert body["report"]["english"]["module1"]["coreStrengths"][0].startswith(
        "Fresh strength one"
    )


def test_llm_agent_writes_validated_fresh_prose(monkeypatch):
    payload = _fake_llm_payload()
    seen: list[str] = []

    async def fake_call_json(system: str, user: str, *, temperature: float = 0.3):
        seen.append(user)
        assert "UNIQUE-REPORT MANDATE" in system
        assert "VOICE SEED" in user
        assert temperature >= 0.8
        return payload, "fake:model"

    monkeypatch.setattr(career_engine, "call_json", fake_call_json)
    monkeypatch.setattr(career_engine, "get_settings", lambda: _settings(llm=True))

    bank = _load_local("career_agent")
    result = asyncio.run(analyze_career(_assessment(), bank, use_llm=True))

    assert result["engine"] == "llm-agent"
    assert result["provider"] == "fake:model"
    assert result["narrativeSeed"]
    assert result["report"]["english"]["module1"]["coreStrengths"][0].startswith(
        "Fresh strength one"
    )
    expected = build_heuristic_report(_assessment(), bank)
    assert (
        result["report"]["english"]["module1"]["clarityScore"]
        == expected["report"]["english"]["module1"]["clarityScore"]
    )


def test_llm_agent_repairs_then_raises_instead_of_template_fallback(monkeypatch):
    bad = _fake_llm_payload()
    bad["english"]["module1"]["coreStrengths"] = ["the core skill"]
    calls = {"count": 0}

    async def fake_call_json(system: str, user: str, *, temperature: float = 0.3):
        calls["count"] += 1
        return bad, "fake:model"

    monkeypatch.setattr(career_engine, "call_json", fake_call_json)
    monkeypatch.setattr(career_engine, "get_settings", lambda: _settings(llm=True))

    with pytest.raises(CareerReportError):
        asyncio.run(
            analyze_career(_assessment(), _load_local("career_agent"), use_llm=True)
        )

    assert calls["count"] == 2


def test_career_session_flow():
    created = client.post(
        "/api/career/sessions",
        json={"userName": "Ayesha", "city": "Lahore"},
    ).json()
    session_id = created["session"]["id"]

    for qid in ("Q1", "Q2", "Q3"):
        answer = client.post(
            f"/api/career/sessions/{session_id}/answers",
            json={"question_id": qid, "selected_option": "A"},
        )
        assert answer.status_code == 200
        assert answer.json()["progress"]["answered"] >= 1

    fetched = client.get(f"/api/career/sessions/{session_id}")
    assert fetched.status_code == 200
    assert fetched.json()["session"]["answers"]["Q01"]["selectedOption"] == "A"
    assert fetched.json()["progress"]["next_question_id"] == "Q04"

    analyzed = client.post(
        f"/api/career/sessions/{session_id}/analyze",
        json={"use_llm": False},
    )
    assert analyzed.status_code == 200
    assert analyzed.json()["engine"] == "heuristic"
    assert analyzed.json()["session_id"] == session_id

    missing = client.get("/api/career/sessions/does-not-exist")
    assert missing.status_code == 404


def test_guardrails_hide_course_upsell_for_dedicated_profession():
    assessment = _assessment(
        Q27="I want to do MBBS in Germany and need a scholarship for medical admission."
    )
    result = build_heuristic_report(assessment, _load_local("career_agent"))
    result["guardrails"] = {}
    apply_career_guardrails(result)

    for language in ("english", "romanUrdu"):
        assert result["report"][language]["module8"]["hideForDedicatedNonIt"] is True
    assert "dedicated_profession_hide" in result["guardrails"]["applied"]
    assert result["guardrails"]["dedicatedProfession"] == "mbbs"


def test_guardrails_trim_deals_and_sanitize_promises():
    def deal(number: int) -> dict:
        return {
            "dealId": f"D{number}",
            "title": "Guaranteed income growth pack" if number == 0 else f"Deal {number}",
            "tierRole": "primary" if number == 0 else "complementary",
        }

    result = {
        "report": {
            "english": {"module8": {"deals": [deal(i) for i in range(5)]}},
            "romanUrdu": {"module8": {"deals": [deal(i) for i in range(5)]}},
        },
        "degreeAbroad": {},
        "dossier": {"hardConflictConstraints": {}},
    }
    apply_career_guardrails(result)

    assert len(result["report"]["english"]["module8"]["deals"]) == 3
    assert "deal_limit" in result["guardrails"]["applied"]
    assert "guaranteed income" not in json.dumps(result).lower()
    assert "phrase_sanitizer" in result["guardrails"]["applied"]


def test_guardrails_drop_pc_only_deals_for_mobile_only_profiles():
    result = {
        "report": {
            "english": {
                "module8": {
                    "deals": [
                        {"title": "Unity game development", "tierRole": "primary"},
                        {"title": "Social media management", "tierRole": "complementary"},
                    ]
                }
            },
            "romanUrdu": {"module8": {"deals": []}},
        },
        "degreeAbroad": {},
        "dossier": {"hardConflictConstraints": {"ruleC_mobileOnlyFilter": True}},
    }
    apply_career_guardrails(result)

    titles = [deal["title"] for deal in result["report"]["english"]["module8"]["deals"]]
    assert titles == ["Social media management"]
    assert "mobile_only_filter" in result["guardrails"]["applied"]


def test_idea_guardrails_cap_budget_and_limit_deals():
    result = {
        "ideaReport": {
            "english": {
                "module5": {"startingCapitalPkr": 100_000},
                "module6": {"maxTestBudgetPkr": "PKR 90,000"},
                "module8": {"deals": [{"title": f"D{i}"} for i in range(5)]},
            }
        }
    }
    apply_idea_guardrails(result)

    module = result["ideaReport"]["english"]
    assert "PKR" not in module["module6"]["maxTestBudgetPkr"]
    assert "10,000 (<=10% of capital)" in module["module6"]["maxTestBudgetPkr"]
    assert len(module["module8"]["deals"]) == 3
    assert "budget_cap" in result["guardrails"]["applied"]
    assert "deal_limit" in result["guardrails"]["applied"]
