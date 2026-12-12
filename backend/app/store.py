from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any

import httpx

from .config import get_settings

_sessions: dict[str, dict[str, Any]] = {}
TABLE = "idea_agent_sessions"


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _headers() -> dict[str, str]:
    settings = get_settings()
    return {
        "apikey": settings.supabase_key,
        "Authorization": f"Bearer {settings.supabase_key}",
        "Content-Type": "application/json",
        "Prefer": "return=minimal",
    }


def _url(path: str = "") -> str:
    settings = get_settings()
    return f"{settings.supabase_url}/rest/v1/{TABLE}{path}"


async def _sb_insert(session: dict[str, Any]) -> None:
    settings = get_settings()
    if not settings.has_supabase:
        return
    try:
        async with httpx.AsyncClient(timeout=settings.request_timeout_seconds) as client:
            await client.post(_url(), headers=_headers(), json=session)
    except Exception:
        return


async def _sb_patch(session: dict[str, Any]) -> None:
    settings = get_settings()
    if not settings.has_supabase:
        return
    body = {
        "status": session.get("status"),
        "answers": session.get("answers", {}),
        "verdict": session.get("verdict"),
        "engine": session.get("engine"),
        "provider": session.get("provider"),
        "qa_transcript": session.get("qa_transcript", []),
        "updated_at": session.get("updated_at"),
    }
    try:
        async with httpx.AsyncClient(timeout=settings.request_timeout_seconds) as client:
            await client.patch(
                _url(f"?id=eq.{session['id']}"),
                headers=_headers(),
                json=body,
            )
    except Exception:
        return


async def _sb_get(session_id: str) -> dict[str, Any] | None:
    settings = get_settings()
    if not settings.has_supabase:
        return None
    try:
        async with httpx.AsyncClient(timeout=settings.request_timeout_seconds) as client:
            response = await client.get(
                _url(f"?id=eq.{session_id}&select=*&limit=1"),
                headers=_headers(),
            )
        if response.status_code != 200:
            return None
        rows = response.json()
        if isinstance(rows, list) and rows:
            return rows[0]
    except Exception:
        return None
    return None


async def create_session(user_ref: str | None = None) -> dict[str, Any]:
    session = {
        "id": str(uuid.uuid4()),
        "user_ref": user_ref,
        "status": "in_progress",
        "answers": {},
        "verdict": None,
        "engine": None,
        "provider": None,
        "created_at": _now(),
        "updated_at": _now(),
    }
    _sessions[session["id"]] = session
    await _sb_insert(session)
    return session


async def get_session(session_id: str) -> dict[str, Any] | None:
    session = _sessions.get(session_id)
    if session:
        return session
    fetched = await _sb_get(session_id)
    if fetched:
        _sessions[session_id] = fetched
        return fetched
    return None


async def save_answer(
    session_id: str,
    question_id: str,
    answer: Any,
    selected_key: str | None,
    response_time_seconds: float | None,
) -> dict[str, Any] | None:
    session = await get_session(session_id)
    if not session:
        return None
    answers = session.setdefault("answers", {})
    answers[question_id] = {
        "answer": answer,
        "selected_key": selected_key,
        "response_time_seconds": response_time_seconds,
        "answered_at": _now(),
    }
    session["updated_at"] = _now()
    session["status"] = "in_progress"
    await _sb_patch(session)
    return session


async def save_verdict(session_id: str, verdict: dict[str, Any]) -> dict[str, Any] | None:
    session = await get_session(session_id)
    if not session:
        return None
    session["status"] = "completed"
    session["verdict"] = verdict
    session["engine"] = verdict.get("engine")
    session["provider"] = verdict.get("provider")
    session["updated_at"] = _now()
    await _sb_patch(session)
    return session


async def save_qa(session_id: str, entry: dict[str, Any]) -> dict[str, Any] | None:
    session = await get_session(session_id)
    if not session:
        return None
    transcript = session.setdefault("qa_transcript", [])
    transcript.append(entry)
    session["updated_at"] = _now()
    await _sb_patch(session)
    return session
