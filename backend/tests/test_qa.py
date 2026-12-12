from __future__ import annotations

import asyncio

from app.qa import _extract_bing_results, build_qa_heuristic, recommend_deals_for_question


def test_extract_bing_results():
    html = """
    <li class="b_algo"><h2><a href="https://example.com/a">Example A</a></h2>
    <p class="b_lineclamp">Snippet A.</p></li>
    <li class="b_algo"><h2><a href="https://example.com/b">Example B</a></h2>
    <p class="b_lineclamp">Snippet B.</p></li>
    """
    results = _extract_bing_results(html)
    assert len(results) == 2
    assert results[0]["title"] == "Example A"
    assert results[0]["url"] == "https://example.com/a"
    assert results[0]["snippet"] == "Snippet A."
    assert results[1]["title"] == "Example B"


def test_recommend_deals_for_question_keywords():
    deals = recommend_deals_for_question("How do I get my first paid freelance client?")
    assert deals
    assert deals[0]["dealId"] == "FREELANCING_LAUNCH"
    assert "client" in deals[0]["reason"]


def test_build_qa_heuristic_without_web_results():
    data = build_qa_heuristic("What is the best course?", "", [])
    assert "answer" in data
    assert "deals" in data
    assert "No web results" in data["answer"]


def test_build_qa_heuristic_with_web_results():
    fake = [{"title": "T", "url": "u", "snippet": "S"}]
    data = build_qa_heuristic("What is X?", "", fake)
    assert data["answer"].startswith("Based on available sources:")


def test_answer_question_uses_heuristic_when_no_llm():
    import app.qa as qa_module

    async def fake_search(query, max_results=5):
        return []

    original = qa_module.search_web
    qa_module.search_web = fake_search
    try:
        data = asyncio.run(qa_module.answer_question("What is X?", use_llm=False))
    finally:
        qa_module.search_web = original
    assert data["ok"] is True
    assert data["search_results"] == []
    assert "answer" in data
    assert isinstance(data["deals"], list)
