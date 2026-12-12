from __future__ import annotations

import re
from typing import Any

_QUESTION_ID_RE = re.compile(r"^Q(\d{1,2})$")
_OPTION_PREFIX_RE = re.compile(r"^\s*(?:\(([A-E])\)|([A-E]))\s*[\).:\-—]?\s+")
_OPTION_LETTER_RE = re.compile(r"^\s*([A-E])\b")

_TEXT_KEYS = (
    "textResponse",
    "text_response",
    "text",
    "response",
    "answer",
    "custom",
    "customText",
    "otherText",
)
_SELECTED_KEYS = (
    "selectedOption",
    "selected_option",
    "selectedKey",
    "selected_key",
    "option",
    "key",
)
_TIME_KEYS = (
    "responseTimeSeconds",
    "response_time_seconds",
    "responseTime",
    "timeSeconds",
    "time",
    "seconds",
)


def _as_text(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, str):
        return value.strip()
    if isinstance(value, (int, float)):
        return str(value)
    if isinstance(value, dict):
        for key in ("label", "roman", "en", "value"):
            if key in value:
                return _as_text(value[key])
    return ""


def _option(value: Any) -> str | None:
    text = _as_text(value)
    if not text:
        return None
    upper = text.upper()
    if upper.startswith("OTHER"):
        return "OTHER"
    match = _OPTION_PREFIX_RE.match(text) or _OPTION_LETTER_RE.match(text)
    if match:
        letter = match.group(1) or (match.group(2) if match.lastindex and match.lastindex > 1 else None)
        return letter.upper() if letter else None
    if upper in {"A", "B", "C", "D", "E", "OTHER"}:
        return upper
    return None


def _number(value: Any) -> float:
    try:
        number = float(value)
    except (TypeError, ValueError):
        return 0.0
    return max(0.0, number)


def normalize_answer(value: Any) -> dict[str, Any]:
    """Normalise the many frontend answer shapes into one dict."""
    if isinstance(value, dict):
        selected = None
        for key in _SELECTED_KEYS:
            if value.get(key) not in (None, ""):
                selected = _option(value.get(key))
                if selected:
                    break
        text = ""
        for key in _TEXT_KEYS:
            candidate = value.get(key)
            if isinstance(candidate, str) and candidate.strip():
                text = candidate.strip()
                break
        if not selected:
            for key in ("answer", "value", "textResponse", "text"):
                candidate = value.get(key)
                if isinstance(candidate, str):
                    selected = _option(candidate)
                    if selected:
                        break
        time = 0.0
        for key in _TIME_KEYS:
            if value.get(key) not in (None, ""):
                time = _number(value.get(key))
                break
        return {
            "selectedOption": selected,
            "textResponse": text,
            "responseTimeSeconds": time,
        }

    if isinstance(value, str):
        return {
            "selectedOption": _option(value),
            "textResponse": value.strip(),
            "responseTimeSeconds": 0.0,
        }

    if isinstance(value, (int, float)):
        return {
            "selectedOption": None,
            "textResponse": str(value),
            "responseTimeSeconds": 0.0,
        }

    return {"selectedOption": None, "textResponse": "", "responseTimeSeconds": 0.0}


def _question_id(value: Any) -> str | None:
    text = _as_text(value).upper()
    match = _QUESTION_ID_RE.match(text)
    if not match:
        return None
    return f"Q{int(match.group(1)):02d}"


def normalize_question_id(value: Any) -> str | None:
    return _question_id(value)


def normalize_assessment(payload: dict[str, Any]) -> dict[str, Any]:
    """Accept an assessment object, a flat request, or a list of answers."""
    source = payload.get("assessment")
    if not isinstance(source, dict):
        source = payload

    answers_raw = source.get("answers")
    if answers_raw is None:
        answers_raw = payload.get("answers")
    answers: dict[str, dict[str, Any]] = {}

    if isinstance(answers_raw, dict):
        for key, value in answers_raw.items():
            qid = _question_id(key)
            if qid:
                answers[qid] = normalize_answer(value)
    elif isinstance(answers_raw, list):
        for item in answers_raw:
            if not isinstance(item, dict):
                continue
            qid = _question_id(
                item.get("questionId")
                or item.get("question_id")
                or item.get("id")
                or item.get("key")
            )
            if qid:
                answers[qid] = normalize_answer(item)

    for key, value in source.items():
        qid = _question_id(key)
        if qid and qid not in answers:
            answers[qid] = normalize_answer(value)

    session_id = (
        source.get("sessionId")
        or source.get("session_id")
        or payload.get("sessionId")
        or payload.get("session_id")
        or ""
    )
    user_name = (
        source.get("userName")
        or source.get("user_name")
        or source.get("name")
        or payload.get("userName")
        or payload.get("user_name")
        or payload.get("name")
        or ""
    )
    city = source.get("city") or payload.get("city") or ""
    preferred = (
        source.get("preferredLanguage")
        or source.get("preferred_language")
        or source.get("language")
        or payload.get("preferredLanguage")
        or payload.get("preferred_language")
        or payload.get("language")
        or "roman_urdu"
    )
    preferred = str(preferred).strip().lower()
    if preferred not in {"roman_urdu", "urdu_script", "english"}:
        preferred = "roman_urdu"

    return {
        "sessionId": str(session_id),
        "userName": str(user_name).strip(),
        "city": str(city).strip(),
        "preferredLanguage": preferred,
        "answers": answers,
    }


def career_questions(bank: dict[str, Any]) -> list[dict[str, Any]]:
    questions = bank.get("questions")
    if isinstance(questions, list):
        return [item for item in questions if isinstance(item, dict)]
    flattened: list[dict[str, Any]] = []
    for submit in bank.get("submits", []):
        if isinstance(submit, dict):
            for question in submit.get("questions", []):
                if isinstance(question, dict):
                    flattened.append(question)
    return flattened


def question_index(bank: dict[str, Any]) -> dict[str, dict[str, Any]]:
    index: dict[str, dict[str, Any]] = {}
    for question in career_questions(bank):
        qid = question.get("questionId") or question.get("question_id") or question.get("id")
        if isinstance(qid, str):
            index[qid.upper()] = question
    return index


def question_text(question: dict[str, Any] | None) -> str:
    if not question:
        return ""
    label = question.get("promptText") or question.get("prompt_text") or question.get("prompt")
    if isinstance(label, dict):
        return str(label.get("roman") or label.get("en") or "")
    if isinstance(label, str):
        return label
    return ""


def question_options(question: dict[str, Any] | None) -> list[dict[str, Any]]:
    if not question:
        return []
    options = question.get("options")
    if isinstance(options, list):
        return [item for item in options if isinstance(item, dict)]
    return []


def option_label(question: dict[str, Any] | None, key: str | None) -> str:
    if not key:
        return ""
    for option in question_options(question):
        option_key = str(option.get("key") or option.get("value") or "").upper()
        if option_key == key.upper():
            return str(option.get("label") or option.get("text") or "")
    return ""


def selected_option(answers: dict[str, Any], qid: str) -> str | None:
    item = answers.get(qid)
    if isinstance(item, dict):
        return item.get("selectedOption") or item.get("selected_option")
    return None


def text_response(answers: dict[str, Any], qid: str) -> str:
    item = answers.get(qid)
    if isinstance(item, dict):
        return str(item.get("textResponse") or item.get("text_response") or "").strip()
    return ""


def response_time(answers: dict[str, Any], qid: str) -> float:
    item = answers.get(qid)
    if isinstance(item, dict):
        return _number(item.get("responseTimeSeconds") or item.get("response_time_seconds"))
    return 0.0


def format_transcript(assessment: dict[str, Any], bank: dict[str, Any]) -> str:
    index = question_index(bank)
    answers = assessment.get("answers", {})
    lines = [
        "SMART VISION CAREER AGENT — FULL 27-QUESTION ASSESSMENT TRANSCRIPT",
        f"Session: {assessment.get('sessionId') or 'N/A'} | User: {assessment.get('userName') or 'N/A'} | City: {assessment.get('city') or 'N/A'}",
        f"Language: {assessment.get('preferredLanguage') or 'roman_urdu'}",
        "",
    ]
    for qid in [f"Q{number:02d}" for number in range(1, 28)]:
        question = index.get(qid)
        if not question:
            continue
        key = selected_option(answers, qid)
        label = option_label(question, key) if key and key != "OTHER" else ""
        text = text_response(answers, qid)
        time = response_time(answers, qid)
        tag = question.get("diagnosticTag") or question.get("diagnostic_tag") or ""
        lines.append(f"▶ {qid} [{tag}]")
        lines.append(f"   Q: {question_text(question)}")
        lines.append(f"   Selected: {key or 'UNANSWERED'} — {label or 'No option label'}")
        if text:
            lines.append(f"   Response: {text}")
        lines.append(f"   Time: {time:g}s")
        lines.append("")
    return "\n".join(lines)
