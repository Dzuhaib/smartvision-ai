from __future__ import annotations

import json
from datetime import datetime, timezone
from typing import Any

from .banks import idea_questions, question_text
from .config import get_settings
from .heuristics import build_heuristic_verdict
from .llm import NoLLMConfigured, call_json

STATUSES = {"HIGH POTENTIAL", "NEEDS RE-ENGINEERING", "CRITICAL LOSS ALERT"}
DIMENSION_KEYS = (
    "founder_evidence",
    "customer_proof",
    "market_position",
    "capital_runway",
    "execution_risk",
)

SYSTEM_PROMPT = """You are the Smart Vision AI Idea Validation Agent.
You receive a founder's actual answers to a 25-question business validation interview.
Your job is to produce an evidence-grounded verdict, not encouragement.

Hard rules:
- Every claim must be traceable to the founder's answers. Quote short phrases.
- Never invent customer names, competitor data, revenue, prices, or survey results.
- If evidence is missing, say it is missing and mark it as a Gap.
- Be blunt, specific, and practical. No generic motivation.
- Return valid JSON only, matching the schema exactly. No markdown fences.

Schema:
{
  "score": 0-100,
  "status": "HIGH POTENTIAL" | "NEEDS RE-ENGINEERING" | "CRITICAL LOSS ALERT",
  "idea_title": "short venture title",
  "verdict_headline": {"en": "...", "roman": "..."},
  "verdict_lines": {"en": ["...", "...", "..."], "roman": ["...", "...", "..."]},
  "dimensions": {
    "founder_evidence": {"score": 0-100, "label": {"en","roman"}, "note": {"en","roman"}},
    "customer_proof": {...},
    "market_position": {...},
    "capital_runway": {...},
    "execution_risk": {...}
  },
  "evidence_rows": [
    {"claim": {"en","roman"}, "observed_behavior": {"en","roman"}, "status": "Aligned"|"Caution"|"Gap"}
  ],
  "green_flags": [{"en","roman"}],
  "red_flags": [
    {"title": {"en","roman"}, "source_evidence": {"en","roman"}, "day45_damage": {"en","roman"}, "severity": "Critical"|"High"}
  ],
  "reality_checks": [
    {"day_range": "Day 1-14", "action": {"en","roman"}, "pass_signal": {"en","roman"}}
  ],
  "roadmap": [
    {"phase_label": {"en","roman"}, "focus": {"en","roman"}, "tasks": {"en": [...], "roman": [...]}}
  ],
  "stop_loss": {"red_flags": {"en": [...], "roman": [...]}, "trigger_rule": {"en","roman"}},
  "assumptions_to_test": {"en": [...], "roman": [...]},
  "test_budget_pkr": 5000,
  "next_probe": {"dimension": "...", "question": {"en","roman"}, "why": {"en","roman"}}
}
"""


def _is_bi(value: Any) -> bool:
    return (
        isinstance(value, dict)
        and isinstance(value.get("en"), str)
        and isinstance(value.get("roman"), str)
    )


def _bi_or(value: Any, fallback: dict[str, str]) -> dict[str, str]:
    return value if _is_bi(value) else fallback


def _bi_lines(value: Any, fallback: dict[str, list[str]]) -> dict[str, list[str]]:
    if (
        isinstance(value, dict)
        and isinstance(value.get("en"), list)
        and isinstance(value.get("roman"), list)
        and value["en"]
        and value["roman"]
    ):
        return {
            "en": [str(item) for item in value["en"]],
            "roman": [str(item) for item in value["roman"]],
        }
    return fallback


def _answers_payload(answers: dict[str, Any], bank: dict[str, Any]) -> list[dict]:
    payload: list[dict] = []
    for question in idea_questions(bank):
        qid = question.get("id") or question.get("questionId")
        if not isinstance(qid, str):
            continue
        value = answers.get(qid)
        if value is None:
            details = answers.get("ideaDetails")
            if isinstance(details, dict):
                value = details.get(qid)
        if isinstance(value, dict):
            value = value.get("answerValue") or value.get("answer") or value.get("text")
        if value in (None, "", [], {}):
            continue
        payload.append(
            {
                "question_id": qid,
                "question": question_text(question),
                "answer": value,
            }
        )
    return payload


def _merge_llm(heuristic: dict, data: dict, provider: str) -> dict:
    score = data.get("score")
    status = data.get("status")
    if not isinstance(score, (int, float)) or not isinstance(status, str):
        raise ValueError("LLM verdict missing score/status")
    score = int(max(0, min(100, round(score))))
    if status not in STATUSES:
        raise ValueError(f"LLM verdict has invalid status: {status}")

    merged = dict(heuristic)
    merged["engine"] = "llm"
    merged["provider"] = provider
    merged["score"] = score
    merged["status"] = status
    if isinstance(data.get("idea_title"), str) and data["idea_title"].strip():
        merged["idea_title"] = data["idea_title"].strip()[:120]
    merged["verdict_headline"] = _bi_or(
        data.get("verdict_headline"), heuristic["verdict_headline"]
    )
    merged["verdict_lines"] = _bi_lines(
        data.get("verdict_lines"), heuristic["verdict_lines"]
    )

    dims = data.get("dimensions")
    if isinstance(dims, dict):
        merged_dims = dict(heuristic["dimensions"])
        for key in DIMENSION_KEYS:
            item = dims.get(key)
            if isinstance(item, dict) and isinstance(item.get("score"), (int, float)):
                base = dict(merged_dims.get(key, {}))
                base["score"] = int(max(0, min(100, round(item["score"]))))
                if _is_bi(item.get("label")):
                    base["label"] = item["label"]
                if _is_bi(item.get("note")):
                    base["note"] = item["note"]
                merged_dims[key] = base
        merged["dimensions"] = merged_dims

    evidence = data.get("evidence_rows")
    if isinstance(evidence, list) and evidence:
        rows = []
        for item in evidence[:6]:
            if not isinstance(item, dict):
                continue
            rows.append(
                {
                    "claim": _bi_or(item.get("claim"), heuristic["evidence_rows"][0]["claim"]),
                    "observed_behavior": _bi_or(
                        item.get("observed_behavior"),
                        heuristic["evidence_rows"][0]["observed_behavior"],
                    ),
                    "status": item.get("status")
                    if item.get("status") in {"Aligned", "Caution", "Gap"}
                    else "Caution",
                }
            )
        if rows:
            merged["evidence_rows"] = rows

    for key in ("green_flags",):
        value = data.get(key)
        if isinstance(value, list) and value:
            items = [item for item in value if _is_bi(item)]
            if items:
                merged[key] = items

    red_flags = data.get("red_flags")
    if isinstance(red_flags, list) and red_flags:
        flags = []
        for item in red_flags[:5]:
            if not isinstance(item, dict):
                continue
            if not _is_bi(item.get("title")):
                continue
            flags.append(
                {
                    "title": item["title"],
                    "source_evidence": _bi_or(
                        item.get("source_evidence"), item["title"]
                    ),
                    "day45_damage": _bi_or(item.get("day45_damage"), item["title"]),
                    "severity": item.get("severity")
                    if item.get("severity") in {"Critical", "High"}
                    else "High",
                }
            )
        if flags:
            merged["red_flags"] = flags

    checks = data.get("reality_checks")
    if isinstance(checks, list) and checks:
        items = []
        for item in checks[:4]:
            if not isinstance(item, dict) or not _is_bi(item.get("action")):
                continue
            items.append(
                {
                    "day_range": str(item.get("day_range") or ""),
                    "action": item["action"],
                    "pass_signal": _bi_or(item.get("pass_signal"), item["action"]),
                }
            )
        if items:
            merged["reality_checks"] = items

    roadmap = data.get("roadmap")
    if isinstance(roadmap, list) and roadmap:
        items = []
        for item in roadmap[:4]:
            if not isinstance(item, dict) or not _is_bi(item.get("phase_label")):
                continue
            tasks = item.get("tasks")
            if not (
                isinstance(tasks, dict)
                and isinstance(tasks.get("en"), list)
                and isinstance(tasks.get("roman"), list)
            ):
                continue
            items.append(
                {
                    "phase_label": item["phase_label"],
                    "focus": _bi_or(item.get("focus"), item["phase_label"]),
                    "tasks": {
                        "en": [str(task) for task in tasks["en"]],
                        "roman": [str(task) for task in tasks["roman"]],
                    },
                }
            )
        if items:
            merged["roadmap"] = items

    stop_loss = data.get("stop_loss")
    if isinstance(stop_loss, dict) and _is_bi(stop_loss.get("trigger_rule")):
        red = stop_loss.get("red_flags")
        if (
            isinstance(red, dict)
            and isinstance(red.get("en"), list)
            and isinstance(red.get("roman"), list)
        ):
            merged["stop_loss"] = {
                "red_flags": {
                    "en": [str(item) for item in red["en"]],
                    "roman": [str(item) for item in red["roman"]],
                },
                "trigger_rule": stop_loss["trigger_rule"],
            }

    assumptions = data.get("assumptions_to_test")
    if (
        isinstance(assumptions, dict)
        and isinstance(assumptions.get("en"), list)
        and isinstance(assumptions.get("roman"), list)
    ):
        merged["assumptions_to_test"] = {
            "en": [str(item) for item in assumptions["en"]],
            "roman": [str(item) for item in assumptions["roman"]],
        }

    if isinstance(data.get("test_budget_pkr"), (int, float)):
        merged["test_budget_pkr"] = int(max(0, data["test_budget_pkr"]))

    probe = data.get("next_probe")
    if isinstance(probe, dict) and _is_bi(probe.get("question")):
        merged["next_probe"] = {
            "dimension": str(probe.get("dimension") or ""),
            "question": probe["question"],
            "why": _bi_or(probe.get("why"), probe["question"]),
        }

    generated = data.get("generated_at")
    merged["generated_at"] = (
        generated if isinstance(generated, str) else datetime.now(timezone.utc).isoformat()
    )
    return merged


async def validate_idea(
    answers: dict[str, Any], bank: dict[str, Any], *, use_llm: bool = True
) -> dict:
    heuristic = build_heuristic_verdict(answers, bank)
    settings = get_settings()
    if not use_llm or not settings.has_any_llm:
        return heuristic

    payload = _answers_payload(answers, bank)
    user_prompt = (
        "Founder answers (JSON):\n"
        + json.dumps(payload, ensure_ascii=False, indent=2)
        + "\n\nReturn the verdict JSON now."
    )
    try:
        data, provider = await call_json(SYSTEM_PROMPT, user_prompt, temperature=0.25)
        return _merge_llm(heuristic, data, provider)
    except NoLLMConfigured:
        return heuristic
    except Exception as exc:
        fallback = dict(heuristic)
        fallback["llm_error"] = str(exc)[:300]
        return fallback


def next_question(answers: dict[str, Any], bank: dict[str, Any]) -> dict:
    questions = idea_questions(bank)
    answered: set[str] = set()
    for question in questions:
        qid = question.get("id") or question.get("questionId")
        if not isinstance(qid, str):
            continue
        value = answers.get(qid)
        if value is None:
            details = answers.get("ideaDetails")
            if isinstance(details, dict):
                value = details.get(qid)
        if isinstance(value, dict):
            value = value.get("answerValue") or value.get("answer") or value.get("text")
        if value not in (None, "", [], {}):
            answered.add(qid)

    next_item = None
    for question in questions:
        qid = question.get("id") or question.get("questionId")
        if isinstance(qid, str) and qid not in answered:
            next_item = question
            break

    heuristic = build_heuristic_verdict(answers, bank)
    return {
        "next_question": next_item,
        "probe": heuristic["next_probe"],
        "progress": {
            "answered": len(answered),
            "total": len(questions),
            "complete": next_item is None,
        },
    }
