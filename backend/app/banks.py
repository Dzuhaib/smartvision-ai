from __future__ import annotations

import json
import time
from pathlib import Path
from typing import Any

import httpx

from .config import ROOT_DIR, get_settings

_TRACK_FILES = {
    "career_ui": "career.27.submits.json",
    "career_agent": "career.agent.27.json",
    "idea": "idea.25.questions.json",
}

_cache: dict[str, tuple[float, dict[str, Any], str]] = {}


def _questions_dir() -> Path:
    return ROOT_DIR / "questions"


def _load_local(track: str) -> dict[str, Any]:
    filename = _TRACK_FILES.get(track)
    if not filename:
        raise KeyError(f"Unknown question bank track: {track}")
    path = _questions_dir() / filename
    if not path.exists():
        raise FileNotFoundError(f"Question bank not found: {path}")
    return json.loads(path.read_text(encoding="utf-8"))


async def _load_from_supabase(track: str) -> dict[str, Any] | None:
    settings = get_settings()
    if not settings.has_supabase:
        return None
    url = f"{settings.supabase_url}/rest/v1/{settings.bank_table}"
    params = {
        "track": f"eq.{track}",
        "is_active": "eq.true",
        "select": "payload,version",
        "limit": "1",
    }
    headers = {
        "apikey": settings.supabase_key,
        "Authorization": f"Bearer {settings.supabase_key}",
    }
    try:
        async with httpx.AsyncClient(timeout=settings.request_timeout_seconds) as client:
            response = await client.get(url, params=params, headers=headers)
        if response.status_code != 200:
            return None
        rows = response.json()
        if not isinstance(rows, list) or not rows:
            return None
        payload = rows[0].get("payload")
        if isinstance(payload, dict) and payload:
            return payload
    except Exception:
        return None
    return None


async def load_bank(track: str, *, force: bool = False) -> tuple[dict[str, Any], str]:
    """Return (bank, source). Supabase first, local JSON fallback, cached briefly."""
    settings = get_settings()
    now = time.time()
    cached = _cache.get(track)
    if not force and cached and (now - cached[0]) < settings.bank_cache_seconds:
        return cached[1], cached[2]

    remote = await _load_from_supabase(track)
    if remote is not None:
        _cache[track] = (now, remote, "supabase")
        return remote, "supabase"

    local = _load_local(track)
    _cache[track] = (now, local, "local")
    return local, "local"


def idea_questions(bank: dict[str, Any]) -> list[dict[str, Any]]:
    questions = bank.get("questions")
    if isinstance(questions, list):
        return questions
    flattened: list[dict[str, Any]] = []
    for submit in bank.get("submits", []):
        if isinstance(submit, dict):
            for question in submit.get("questions", []):
                if isinstance(question, dict):
                    flattened.append(question)
    return flattened


def question_index(bank: dict[str, Any]) -> dict[str, dict[str, Any]]:
    index: dict[str, dict[str, Any]] = {}
    for question in idea_questions(bank):
        qid = question.get("id") or question.get("questionId")
        if isinstance(qid, str):
            index[qid] = question
    return index


def question_text(question: dict[str, Any] | None) -> str:
    if not question:
        return ""
    label = question.get("label") or question.get("prompt") or {}
    if isinstance(label, dict):
        return str(label.get("roman") or label.get("en") or "")
    if isinstance(label, str):
        return label
    return ""


def bank_meta(bank: dict[str, Any], source: str) -> dict[str, Any]:
    return {
        "version": bank.get("version", 1),
        "track": bank.get("track", "idea"),
        "source": source,
        "question_count": len(idea_questions(bank)),
        "openings": bank.get("openings", {}),
    }
