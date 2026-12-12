from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["ok"] is True
    assert "llm_configured" in body


def test_bank_returns_25_questions():
    response = client.get("/api/idea/bank")
    assert response.status_code == 200
    body = response.json()
    assert body["ok"] is True
    assert body["meta"]["question_count"] == 25
    assert len(body["questions"]) == 25
    assert body["questions"][0]["id"] == "founderIdentity"


def test_validate_heuristic_endpoint():
    response = client.post(
        "/api/idea/validate",
        json={
            "use_llm": False,
            "answers": {
                "founderIdentity": "Sara, 23, Karachi",
                "coreBusinessIdea": "Budget meal prep for students",
                "realCustomerValidation": "A — spoke to 12 students",
                "payingMarketProof": "A — 5 paid deposits",
                "thirtyDayActionPlan": "Interview 10, collect 5 pre-orders, launch landing page",
            },
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["ok"] is True
    verdict = body["verdict"]
    assert verdict["engine"] == "heuristic"
    assert verdict["score"] >= 0
    assert verdict["red_flags"]
    assert verdict["quotes"]


def test_validate_returns_idea_report_modules():
    response = client.post(
        "/api/idea/validate",
        json={
            "use_llm": False,
            "answers": {
                "founderIdentity": "Sara, 23, Karachi",
                "coreBusinessIdea": "Budget meal prep for students",
                "realCustomerValidation": "A — spoke to 12 students",
                "payingMarketProof": "A — 5 paid deposits",
                "thirtyDayActionPlan": "Interview 10, collect 5 pre-orders, launch landing page",
                "initialCapitalBracket": "1 lakh rupay se kam",
            },
        },
    )
    assert response.status_code == 200
    body = response.json()

    modules = body["ideaReport"]
    assert set(modules) == {"english", "romanUrdu"}
    for language in ("english", "romanUrdu"):
        assert set(modules[language]) == {f"module{number}" for number in range(1, 9)}
        assert 0 <= modules[language]["module1"]["scorePercent"] <= 100
        assert modules[language]["module1"]["statusBadge"] in {
            "HIGH POTENTIAL",
            "NEEDS RE-ENGINEERING",
            "CRITICAL LOSS ALERT",
        }
        assert len(modules[language]["module8"]["deals"]) == 3

    envelope = body["intelligenceReport"]
    assert envelope["mode"] == "idea"
    assert envelope["aiGenerated"] is False
    assert envelope["ideaReport"]["english"]["module1"]["statusBadge"] == (
        modules["english"]["module1"]["statusBadge"]
    )
    assert body["guardrails"]["version"] >= 1
    assert body["guardrails"]["maxDeals"] == 3


def test_next_question_advances():
    response = client.post(
        "/api/idea/next-question",
        json={"answers": {"founderIdentity": "Sara, 23, Karachi"}},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["progress"]["answered"] == 1
    assert body["progress"]["complete"] is False
    assert body["next_question"]["id"] == "coreBusinessIdea"


def test_session_flow():
    created = client.post("/api/idea/sessions", json={"user_ref": "test-user"}).json()
    session_id = created["session"]["id"]

    answer = client.post(
        f"/api/idea/sessions/{session_id}/answers",
        json={
            "question_id": "founderIdentity",
            "answer": "Sara, 23, Karachi",
        },
    )
    assert answer.status_code == 200
    assert answer.json()["progress"]["answered"] == 1

    fetched = client.get(f"/api/idea/sessions/{session_id}")
    assert fetched.status_code == 200
    assert "founderIdentity" in fetched.json()["session"]["answers"]

    validated = client.post(f"/api/idea/sessions/{session_id}/validate")
    assert validated.status_code == 200
    assert validated.json()["verdict"]["score"] >= 0

    missing = client.get("/api/idea/sessions/does-not-exist")
    assert missing.status_code == 404
