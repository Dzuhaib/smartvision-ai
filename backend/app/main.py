from __future__ import annotations

from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from . import __version__
from .banks import bank_meta, idea_questions, load_bank
from .career import CareerReportError, analyze_career
from .career.full_report import build_full_report
from .career.policy import apply_career_guardrails, apply_idea_guardrails
from .career.models import (
    CareerAnalyzeRequest,
    CareerAnswerRequest,
    CareerSessionAnalyzeRequest,
    CareerSessionCreateRequest,
)
from .career.questions import (
    career_questions,
    normalize_assessment,
    normalize_question_id,
)
from .career.store import (
    create_session as create_career_session,
    get_session as get_career_session,
    save_analysis as save_career_analysis,
    save_answer as save_career_answer,
    save_qa as save_career_qa,
)
from .config import ROOT_DIR, get_settings
from .engine import next_question, validate_idea
from .idea_modules import build_idea_modules
from .llm import NoLLMConfigured
from .models import (
    NextQuestionRequest,
    QaRequest,
    SessionAnswerRequest,
    SessionCreateRequest,
    ValidateRequest,
)
from .qa import answer_question
from .store import create_session, get_session, save_answer, save_qa as save_idea_qa, save_verdict

settings = get_settings()
_DIST = ROOT_DIR / "dist"

app = FastAPI(
    title="Smart Vision AI Agents",
    version=__version__,
    description=(
        "Python backend for idea validation and career diagnostics. "
        "Loads question banks from Supabase (or local JSON). Idea validation has a heuristic "
        "fallback; career reports require a live LLM agent."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.allowed_origins),
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root() -> Any:
    if (_DIST / "index.html").exists():
        return FileResponse(_DIST / "index.html")
    return {
        "ok": True,
        "service": "smartvision-idea-agent",
        "version": __version__,
        "status": settings.public_status(),
        "endpoints": [
            "GET /health",
            "GET /api/idea/bank",
            "POST /api/idea/validate",
            "POST /api/idea/next-question",
            "POST /api/idea/sessions",
            "GET /api/idea/sessions/{id}",
            "POST /api/idea/sessions/{id}/answers",
            "POST /api/idea/sessions/{id}/validate",
            "GET /api/career/bank",
            "POST /api/career/analyze",
            "POST /api/career/sessions",
            "GET /api/career/sessions/{id}",
            "POST /api/career/sessions/{id}/answers",
            "POST /api/career/sessions/{id}/analyze",
            "POST /api/career/qa",
            "POST /api/idea/qa",
        ],
    }


@app.get("/health")
async def health() -> dict[str, Any]:
    return {"ok": True, "service": "smartvision-idea-agent", **settings.public_status()}


@app.get("/api/idea/bank")
async def get_bank() -> dict[str, Any]:
    bank, source = await load_bank("idea")
    return {
        "ok": True,
        "meta": bank_meta(bank, source),
        "questions": idea_questions(bank),
        "openings": bank.get("openings", {}),
    }


@app.post("/api/idea/validate")
async def validate(req: ValidateRequest) -> dict[str, Any]:
    bank, source = await load_bank("idea")
    verdict = await validate_idea(req.answers, bank, use_llm=req.use_llm)
    modules = build_idea_modules(req.answers, bank)
    response = {
        "ok": True,
        "verdict": verdict,
        "ideaReport": modules,
        "intelligenceReport": _intelligence_envelope(
            "idea",
            generated_at=verdict.get("generated_at"),
            model=verdict.get("model") or verdict.get("provider"),
            ai_generated=verdict.get("engine") == "llm-agent",
            payload={"ideaReport": modules},
        ),
        "question_bank_source": source,
    }
    return apply_idea_guardrails(response)


@app.post("/api/idea/next-question")
async def next_question_route(req: NextQuestionRequest) -> dict[str, Any]:
    bank, source = await load_bank("idea")
    result = next_question(req.answers, bank)
    return {"ok": True, "question_bank_source": source, **result}


@app.post("/api/idea/sessions")
async def create_session_route(req: SessionCreateRequest) -> dict[str, Any]:
    session = await create_session(req.user_ref)
    return {"ok": True, "session": session}


@app.get("/api/idea/sessions/{session_id}")
async def get_session_route(session_id: str) -> dict[str, Any]:
    session = await get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"ok": True, "session": session}


@app.post("/api/idea/sessions/{session_id}/answers")
async def answer_route(session_id: str, req: SessionAnswerRequest) -> dict[str, Any]:
    session = await save_answer(
        session_id,
        req.question_id,
        req.answer,
        req.selected_key,
        req.response_time_seconds,
    )
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    bank, source = await load_bank("idea")
    result = next_question(session.get("answers", {}), bank)
    return {
        "ok": True,
        "session_id": session_id,
        "question_bank_source": source,
        **result,
    }


@app.post("/api/idea/sessions/{session_id}/validate")
async def validate_session_route(session_id: str) -> dict[str, Any]:
    session = await get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    bank, source = await load_bank("idea")
    verdict = await validate_idea(session.get("answers", {}), bank, use_llm=True)
    await save_verdict(session_id, verdict)
    modules = build_idea_modules(session.get("answers", {}), bank)
    response = {
        "ok": True,
        "verdict": verdict,
        "ideaReport": modules,
        "intelligenceReport": _intelligence_envelope(
            "idea",
            generated_at=verdict.get("generated_at"),
            model=verdict.get("model") or verdict.get("provider"),
            ai_generated=verdict.get("engine") == "llm-agent",
            payload={"ideaReport": modules},
        ),
        "question_bank_source": source,
    }
    return apply_idea_guardrails(response)


def _career_bank_meta(bank: dict[str, Any], source: str) -> dict[str, Any]:
    questions = career_questions(bank)
    return {
        "version": bank.get("version", 1),
        "track": bank.get("track", "career_agent"),
        "source": source,
        "question_count": len(questions),
        "submit_count": len(bank.get("submits") or []),
    }


def _career_progress(bank: dict[str, Any], session: dict[str, Any]) -> dict[str, Any]:
    questions = career_questions(bank)
    answers = {
        qid: value
        for key, value in (session.get("answers") or {}).items()
        if (qid := normalize_question_id(key))
    }
    answered = 0
    next_question_id = None
    for question in questions:
        qid = normalize_question_id(
            question.get("questionId") or question.get("question_id") or question.get("id")
        )
        if not qid:
            continue
        item = answers.get(qid)
        if isinstance(item, dict):
            complete = bool(item.get("selectedOption") or item.get("textResponse"))
        else:
            complete = bool(str(item or "").strip())
        if complete:
            answered += 1
        elif next_question_id is None:
            next_question_id = qid
    total = len(questions)
    return {
        "answered": answered,
        "total": total,
        "complete": total > 0 and answered >= total,
        "next_question_id": next_question_id,
    }


def _intelligence_envelope(
    mode: str,
    *,
    generated_at: Any,
    model: Any,
    ai_generated: bool,
    payload: dict[str, Any],
) -> dict[str, Any]:
    return {
        "mode": mode,
        "generatedAt": generated_at,
        "model": model,
        "aiGenerated": ai_generated,
        **payload,
    }


def _augment_career_result(
    result: dict[str, Any], assessment: dict[str, Any]
) -> dict[str, Any]:
    dossier = result.get("dossier") or {}
    # preserve LLM-personalized fullReport when present (keeps counseling narrative)
    if isinstance(result.get("fullReportEnglish"), dict) and isinstance(result.get("fullReportRomanUrdu"), dict):
        english = result["fullReportEnglish"]
        roman = result["fullReportRomanUrdu"]
    else:
        merged = result.get("report") or {}
        english = build_full_report(assessment, dossier, "en", report=(merged.get("english") or {}))
        roman = build_full_report(assessment, dossier, "roman", report=(merged.get("romanUrdu") or {}))
        result["fullReportEnglish"] = english
        result["fullReportRomanUrdu"] = roman
    preferred = str(assessment.get("preferredLanguage") or "roman_urdu")
    result["fullReport"] = english if preferred in ("english", "en") else roman
    result["intelligenceReport"] = _intelligence_envelope(
        "career",
        generated_at=result.get("generatedAt"),
        model=result.get("llmModel") or result.get("provider"),
        ai_generated=result.get("engine") == "llm-agent",
        payload={"careerReport": result.get("report") or {}},
    )
    return apply_career_guardrails(result)


@app.get("/api/career/bank")
async def career_bank() -> dict[str, Any]:
    bank, source = await load_bank("career_agent")
    return {
        "ok": True,
        "meta": _career_bank_meta(bank, source),
        "questions": career_questions(bank),
    }


@app.post("/api/career/analyze")
async def career_analyze(req: CareerAnalyzeRequest) -> dict[str, Any]:
    bank, source = await load_bank("career_agent")
    assessment = normalize_assessment(req.model_dump())
    try:
        result = await analyze_career(assessment, bank, use_llm=req.wants_llm())
    except NoLLMConfigured as exc:
        raise HTTPException(
            status_code=503,
            detail={
                "code": "career_llm_required",
                "message": str(exc),
            },
        ) from exc
    except CareerReportError as exc:
        raise HTTPException(
            status_code=502,
            detail={
                "code": "career_llm_failed",
                "message": str(exc),
            },
        ) from exc
    _augment_career_result(result, assessment)
    session_id = assessment.get("sessionId")
    if session_id and await get_career_session(session_id):
        await save_career_analysis(session_id, result)
    return {"ok": True, **result, "question_bank_source": source}


@app.post("/api/career/sessions")
async def career_create_session(req: CareerSessionCreateRequest) -> dict[str, Any]:
    session = await create_career_session(
        req.user_ref,
        req.userName or req.user_name,
        req.city,
        req.preferredLanguage,
    )
    return {"ok": True, "session": session}


@app.get("/api/career/sessions/{session_id}")
async def career_get_session(session_id: str) -> dict[str, Any]:
    session = await get_career_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    bank, _ = await load_bank("career_agent")
    return {"ok": True, "session": session, "progress": _career_progress(bank, session)}


@app.post("/api/career/sessions/{session_id}/answers")
async def career_answer(session_id: str, req: CareerAnswerRequest) -> dict[str, Any]:
    question_id = normalize_question_id(req.question_id)
    if not question_id:
        raise HTTPException(status_code=400, detail="Invalid question id")
    session = await save_career_answer(
        session_id,
        question_id,
        req.selected_option,
        req.text_response,
        req.response_time_seconds,
    )
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    bank, source = await load_bank("career_agent")
    return {
        "ok": True,
        "session_id": session_id,
        "question_bank_source": source,
        "progress": _career_progress(bank, session),
    }


@app.post("/api/career/sessions/{session_id}/analyze")
async def career_session_analyze(
    session_id: str, req: CareerSessionAnalyzeRequest
) -> dict[str, Any]:
    session = await get_career_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    bank, source = await load_bank("career_agent")
    assessment = normalize_assessment(
        {
            "sessionId": session_id,
            "userName": session.get("user_name"),
            "city": session.get("city"),
            "preferredLanguage": session.get("preferred_language"),
            "answers": session.get("answers") or {},
        }
    )
    try:
        result = await analyze_career(assessment, bank, use_llm=req.wants_llm())
    except NoLLMConfigured as exc:
        raise HTTPException(
            status_code=503,
            detail={
                "code": "career_llm_required",
                "message": str(exc),
            },
        ) from exc
    except CareerReportError as exc:
        raise HTTPException(
            status_code=502,
            detail={
                "code": "career_llm_failed",
                "message": str(exc),
            },
        ) from exc
    _augment_career_result(result, assessment)
    await save_career_analysis(session_id, result)
    return {
        "ok": True,
        "session_id": session_id,
        **result,
        "question_bank_source": source,
    }


# --- Free-form Q&A endpoint (web search + AI model + deal promotion) -------

def _now_iso() -> str:
    from datetime import datetime, timezone

    return datetime.now(timezone.utc).isoformat()


@app.post("/api/career/qa")
async def career_qa(req: QaRequest) -> dict[str, Any]:
    session = await get_career_session(req.session_id) if req.session_id else None
    result = await answer_question(req.question, session=session, use_llm=req.use_llm)
    if req.session_id and session is not None:
        await save_career_qa(
            req.session_id,
            {
                "question": req.question,
                "answer": result.get("answer"),
                "asked_at": _now_iso(),
            },
        )
    return result


@app.post("/api/idea/qa")
async def idea_qa(req: QaRequest) -> dict[str, Any]:
    session = await get_session(req.session_id) if req.session_id else None
    result = await answer_question(req.question, session=session, use_llm=req.use_llm)
    if req.session_id and session is not None:
        await save_idea_qa(
            req.session_id,
            {
                "question": req.question,
                "answer": result.get("answer"),
                "asked_at": _now_iso(),
            },
        )
    return result


# --- Optional: serve the built React SPA (npm run build) from this backend -----
if (_DIST / "index.html").exists():
    if (_DIST / "assets").is_dir():
        app.mount("/assets", StaticFiles(directory=_DIST / "assets"), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def spa_fallback(full_path: str) -> FileResponse:
        if full_path.startswith(("api/", "health", "docs", "openapi")):
            raise HTTPException(status_code=404, detail="Not found")
        candidate = _DIST / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(_DIST / "index.html")
