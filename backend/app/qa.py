from __future__ import annotations

import html as html_lib
import re
from typing import Any

import httpx

from . import llm
from .config import get_settings
from .career.catalog import DEALS, select_best_deals

# ---------------------------------------------------------------------------
# Web search (Bing HTML)
# ---------------------------------------------------------------------------

_BING_BLOCK_RE = re.compile(r'<li class="b_algo"', re.DOTALL)
_BING_URL_RE = re.compile(r'<a href="([^"]+)"', re.DOTALL)
_BING_TITLE_RE = re.compile(r"<h2[^>]*>\s*<a[^>]*>(.*?)</a>", re.DOTALL)
_BING_SNIP_RE = re.compile(r'<p class="b_lineclamp[^>]*>(.*?)</p>', re.DOTALL)


def _strip_html(text: str) -> str:
    text = re.sub(r"<[^>]+>", " ", text)
    text = html_lib.unescape(text)
    return " ".join(text.split())


def _extract_bing_results(html: str) -> list[dict[str, str]]:
    results: list[dict[str, str]] = []
    for block in _BING_BLOCK_RE.split(html)[1:]:
        block = block.split("</li>")[0]
        url_match = _BING_URL_RE.search(block)
        title_match = _BING_TITLE_RE.search(block)
        snip_match = _BING_SNIP_RE.search(block)
        if not url_match or not title_match:
            continue
        results.append(
            {
                "title": _strip_html(title_match.group(1)),
                "url": url_match.group(1),
                "snippet": _strip_html(snip_match.group(1)) if snip_match else "",
            }
        )
    return results


_DDG_ANCHOR_RE = re.compile(r"<a rel=\"nofollow\" href=\"([^\"]+)\" class='result-link'>(.*?)</a>", re.DOTALL)
_DDG_SNIP_RE = re.compile(r"<td class='result-snippet'>(.*?)</td>", re.DOTALL)


def _extract_ddg_lite_results(html: str) -> list[dict[str, str]]:
    anchors = _DDG_ANCHOR_RE.findall(html)
    snippets = _DDG_SNIP_RE.findall(html)
    results: list[dict[str, str]] = []
    for (url, title), snippet in zip(anchors, snippets):
        decoded_url = url
        uddg = re.search(r"uddg=([^&]+)", url)
        if uddg:
            import base64
            from urllib.parse import unquote

            b64 = unquote(uddg.group(1))
            b64 += "=" * (-len(b64) % 4)
            try:
                decoded_url = base64.b64decode(b64).decode("utf-8", "ignore")
            except Exception:
                decoded_url = url
        results.append(
            {
                "title": _strip_html(title),
                "url": decoded_url,
                "snippet": _strip_html(snippet),
            }
        )
    return results


async def search_web(query: str, max_results: int = 5) -> list[dict[str, str]]:
    settings = get_settings()
    headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
    try:
        async with httpx.AsyncClient(timeout=settings.request_timeout_seconds) as client:
            response = await client.get(
                "https://www.bing.com/search",
                params={"q": query},
                headers=headers,
            )
        response.raise_for_status()
        results = _extract_bing_results(response.text)
        if results:
            return results[:max_results]
    except Exception:
        pass
    try:
        async with httpx.AsyncClient(timeout=settings.request_timeout_seconds) as client:
            response = await client.get(
                "https://lite.duckduckgo.com/lite/",
                params={"q": query},
                headers=headers,
            )
        response.raise_for_status()
        results = _extract_ddg_lite_results(response.text)
        return results[:max_results]
    except Exception:
        return []


# ---------------------------------------------------------------------------
# Deal recommendation
# ---------------------------------------------------------------------------

def _token_set(text: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]+", text.lower()))


def recommend_deals_for_question(
    question: str, dossier: dict[str, Any] | None = None, limit: int = 3
) -> list[dict[str, str]]:
    if dossier:
        best = select_best_deals(dossier)
        picks = [best["primary"]]
        if best.get("secondary"):
            picks.append(best["secondary"])
        return [
            {
                "dealId": str(item["dealId"]),
                "dealName": str(item["dealName"]),
                "reason": "Matched to your career dossier profile",
            }
            for item in picks[:limit]
        ]
    question_tokens = _token_set(question)
    scored: list[tuple[int, dict[str, str]]] = []
    for deal in DEALS:
        haystack = " ".join(
            [deal["name"]] + list(deal["courses"]) + list(deal["mobileFriendlyCourses"]) + list(deal["fastMonetizationCourses"])
        )
        overlap = question_tokens & _token_set(haystack)
        if overlap:
            scored.append(
                (
                    len(overlap),
                    {
                        "dealId": str(deal["id"]),
                        "dealName": str(deal["name"]),
                        "reason": "Matches keywords: " + ", ".join(sorted(overlap)),
                    },
                )
            )
    scored.sort(key=lambda item: item[0], reverse=True)
    return [item[1] for item in scored[:limit]]


# ---------------------------------------------------------------------------
# Prompt building
# ---------------------------------------------------------------------------

def build_qa_prompt(
    question: str, context: str, web_results: list[dict[str, str]]
) -> tuple[str, str]:
    system = (
        "You are Fatima, the Smart Vision AI counselor. "
        "The user asks a question related to their career/idea situation. "
        "Answer in at most 2 short sentences (the user asked for a short answer). "
        "Ground the answer in the provided web search results and the user context. "
        "Then, recommend up to 3 Smart Learning deals that could help. "
        'Respond with valid JSON only: {"answer": "...", "deals": [{"dealId": "...", "reason": "..."}]}'
    )
    user_parts = [f"User question: {question}"]
    if context:
        user_parts.append(f"User counseling context:\n{context}")
    if web_results:
        user_parts.append("Web search results:")
        for index, result in enumerate(web_results, start=1):
            user_parts.append(f"{index}. {result['title']} - {result['url']}")
            if result["snippet"]:
                user_parts.append(f"   snippet: {result['snippet']}")
    user_prompt = "\n".join(user_parts)
    return system, user_prompt


def build_qa_heuristic(
    question: str, context: str, web_results: list[dict[str, str]]
) -> dict[str, Any]:
    answer = ""
    if web_results:
        answer = (
            "Based on available sources: "
            + "; ".join(result["snippet"] or result["title"] for result in web_results[:3])
            + "."
        )
    else:
        answer = "No web results were found for this question."
    deals = recommend_deals_for_question(question)
    return {"answer": answer, "deals": deals}


# ---------------------------------------------------------------------------
# Main entry
# ---------------------------------------------------------------------------

def _context_from_session(session: dict[str, Any]) -> str:
    parts: list[str] = []
    if session:
        name = session.get("user_name") or session.get("user_ref")
        city = session.get("city")
        if name:
            parts.append(f"User: {name}")
        if city:
            parts.append(f"City: {city}")
        answers = session.get("answers") or {}
        if answers:
            compact = {}
            for key, value in answers.items():
                if isinstance(value, dict):
                    text = value.get("selectedOption") or value.get("textResponse") or value.get("answer") or ""
                else:
                    text = str(value)
                compact[str(key)] = str(text)
            if compact:
                parts.append("Counseling answers: " + "; ".join(f"{k}={v}" for k, v in compact.items()))
    return "\n".join(parts)


async def answer_question(
    question: str,
    *,
    session: dict[str, Any] | None = None,
    use_llm: bool = True,
) -> dict[str, Any]:
    context = _context_from_session(session)
    web_results = await search_web(question)
    settings = get_settings()
    data: dict[str, Any] | None = None
    provider: str | None = None
    if use_llm and settings.has_any_llm:
        system, user_prompt = build_qa_prompt(question, context, web_results)
        try:
            data, provider = await llm.call_json(system, user_prompt, temperature=0.2)
        except Exception:
            data = None
    if not isinstance(data, dict):
        data = build_qa_heuristic(question, context, web_results)
    answer = str(data.get("answer") or data.get("answerText") or "")
    deals_payload = data.get("deals") if isinstance(data.get("deals"), list) else []
    deals: list[dict[str, str]] = []
    if deals_payload:
        by_id = {str(deal["id"]): deal for deal in DEALS}
        for item in deals_payload[:3]:
            if isinstance(item, dict) and item.get("dealId") in by_id:
                deal = by_id[item["dealId"]]
                deals.append(
                    {
                        "dealId": str(deal["id"]),
                        "dealName": str(deal["name"]),
                        "reason": str(item.get("reason") or "Recommended for this question"),
                    }
                )
    else:
        deals = recommend_deals_for_question(question)
    return {
        "ok": True,
        "question": question,
        "answer": answer,
        "deals": deals,
        "search_results": web_results,
        "ai": data is not None and bool(provider),
        "provider": provider,
        "context_included": bool(context),
    }
