from __future__ import annotations

import re
from typing import Any

from .hygiene import truncate
from .questions import selected_option, text_response
from .signals import load_signal_matrix
from . import content

_CATEGORY_KEYS = (
    "CATEGORY_1_BEGINNER",
    "CATEGORY_2_STUCK_HUSTLER",
    "CATEGORY_3_BUSINESS_OWNER_PIVOT",
)

CATEGORY_LABELS = {
    key: str(content.category(key).get("label") or key) for key in _CATEGORY_KEYS
}

CATEGORY_CTAS = {
    key: str(content.category(key).get("cta") or "") for key in _CATEGORY_KEYS
}


def _body(answers: dict[str, Any]) -> str:
    return " ".join(
        text_response(answers, qid).lower()
        for qid in ("Q01", "Q03", "Q08", "Q20", "Q27")
    )


def _matches(body: str, markers: list[str]) -> list[str]:
    found: list[str] = []
    for marker in markers:
        token = marker.strip().lower()
        if not token:
            continue
        suffix = r"\w*" if len(token) >= 6 else ""
        if re.search(rf"(?<!\w){re.escape(token)}{suffix}(?!\w)", body):
            found.append(token)
    return sorted(set(found))


def route_category(assessment: dict[str, Any]) -> dict[str, Any]:
    matrix = load_signal_matrix()
    rules = matrix.get("category_rules") or {}
    answers = assessment.get("answers", {})
    body = _body(answers)

    business_hits = _matches(body, list(rules.get("business_owner_markers") or []))
    stuck_hits = _matches(body, list(rules.get("stuck_hustler_markers") or []))
    beginner_hits = _matches(body, list(rules.get("beginner_markers") or []))

    q21 = selected_option(answers, "Q21")
    q22 = selected_option(answers, "Q22")
    q24 = selected_option(answers, "Q24")

    business_score = min(len(business_hits) * 2, 8)
    stuck_score = min(len(stuck_hits) * 2, 8)
    beginner_score = min(len(beginner_hits) * 2, 8)

    if q21 == "C":
        business_score += 1
    if q22 == "C":
        business_score += 1
        stuck_score += 1
    if q22 == "B":
        stuck_score += 1
    if q24 in {"B", "C"}:
        beginner_score += 1
    if any(word in body for word in ("team", "employee", "staff", "agency", "company", "shop", "dukan")):
        business_score += 2
    if any(word in body for word in ("fiverr", "upwork", "freelanc")):
        stuck_score += 2
    if any(word in body for word in ("no experience", "zero", "beginner", "student", "fresh")):
        beginner_score += 2

    if business_score >= 4:
        category = "CATEGORY_3_BUSINESS_OWNER_PIVOT"
    elif stuck_score >= 4:
        category = "CATEGORY_2_STUCK_HUSTLER"
    elif beginner_score >= 2:
        category = "CATEGORY_1_BEGINNER"
    elif business_score > max(stuck_score, beginner_score):
        category = "CATEGORY_3_BUSINESS_OWNER_PIVOT"
    elif stuck_score > beginner_score:
        category = "CATEGORY_2_STUCK_HUSTLER"
    else:
        category = "CATEGORY_1_BEGINNER"

    evidence_parts: list[str] = []
    if category == "CATEGORY_3_BUSINESS_OWNER_PIVOT":
        evidence_parts.append("The answers describe an already-running operation or team")
        if business_hits:
            evidence_parts.append("signals: " + ", ".join(business_hits[:4]))
    elif category == "CATEGORY_2_STUCK_HUSTLER":
        evidence_parts.append("The answers show prior skill or attempts without steady income")
        if stuck_hits:
            evidence_parts.append("signals: " + ", ".join(stuck_hits[:4]))
    else:
        evidence_parts.append("The answers show a fresh start with no active paying stream yet")
        if beginner_hits:
            evidence_parts.append("signals: " + ", ".join(beginner_hits[:4]))

    quote = text_response(answers, "Q27") or text_response(answers, "Q20")
    if quote:
        evidence_parts.append(f'Your own words: "{quote[:140].strip()}"')

    top = max(business_score, stuck_score, beginner_score)
    second = sorted([business_score, stuck_score, beginner_score], reverse=True)[1]
    confidence = round(min(0.95, 0.55 + (top - second) * 0.05 + top * 0.02), 2)

    return {
        "category": category,
        "label": CATEGORY_LABELS[category],
        "evidence": ". ".join(part for part in evidence_parts if part) + ".",
        "confidence": confidence,
        "scores": {
            "business": business_score,
            "stuck": stuck_score,
            "beginner": beginner_score,
        },
        "cta": CATEGORY_CTAS[category],
    }


def degree_abroad_signals(assessment: dict[str, Any]) -> dict[str, Any]:
    matrix = load_signal_matrix()
    rules = matrix.get("degree_abroad") or {}
    answers = assessment.get("answers", {})
    body = _body(answers)

    degree_hits = _matches(body, list(rules.get("degree_keywords") or []))
    abroad_hits = _matches(body, list(rules.get("abroad_keywords") or []))

    dedicated = ""
    for word in content.dedicated_professions():
        if word in degree_hits:
            dedicated = word
            break

    if degree_hits and abroad_hits:
        script = (rules.get("upgrade_rules") or {}).get("both")
    elif degree_hits:
        script = (rules.get("upgrade_rules") or {}).get("degree")
    elif abroad_hits:
        script = (rules.get("upgrade_rules") or {}).get("abroad")
    else:
        script = ""

    return {
        "degree": bool(degree_hits),
        "abroad": bool(abroad_hits),
        "degreeKeywords": degree_hits,
        "abroadKeywords": abroad_hits,
        "dedicatedProfession": dedicated,
        "upgradeScript": script or "",
    }


def hard_lock_summary(dossier: dict[str, Any]) -> list[str]:
    locks = dossier.get("hardConflictConstraints") or {}
    summary: list[str] = []
    if locks.get("ruleA_lowDiscipline"):
        summary.append("Low routine: structured mentorship only, no open-ended solo path.")
    if locks.get("ruleB_urgentCashTwoPhaseRequired"):
        summary.append("Urgent cash: fast monetisation first, deeper skill second.")
    if locks.get("ruleC_mobileOnlyFilter"):
        summary.append("Mobile only: every recommendation must work on a phone.")
    fear = (locks.get("ruleD_corePsychologicalBlock") or {}).get("rawFearSignal")
    if fear and "No explicit fear" not in str(fear):
        summary.append(f"Core block to avoid triggering: {truncate(fear, 160)}")
    return summary


def anti_fit(category: str, dossier: dict[str, Any], degree_abroad: dict[str, Any]) -> list[str]:
    locks = dossier.get("hardConflictConstraints") or {}
    avoid: list[str] = []
    avoid.extend(
        str(item) for item in (content.category(category).get("anti_fit") or [])
    )
    if locks.get("ruleC_mobileOnlyFilter"):
        avoid.append("Heavy PC-only fields such as 3D animation or Unity game development")
    if locks.get("ruleB_urgentCashTwoPhaseRequired"):
        avoid.append("Long unpaid study paths with no early income milestone")
    if degree_abroad.get("degree") or degree_abroad.get("abroad"):
        avoid.append("Dropping the degree or abroad goal instead of building a bridge to it")
    return avoid


def feasibility_note(assessment: dict[str, Any], category: str) -> str:
    answers = assessment.get("answers", {})
    hours = selected_option(answers, "Q23")
    device = selected_option(answers, "Q24")
    urgency = selected_option(answers, "Q21")
    parts: list[str] = []
    if hours == "A":
        parts.append("1-2 focused hours daily")
    elif hours == "B":
        parts.append("3-5 focused hours daily")
    elif hours == "C":
        parts.append("6+ focused hours daily")
    if device in {"B", "C"}:
        parts.append("phone-first setup")
    elif device == "A":
        parts.append("laptop/PC setup")
    if urgency == "A":
        parts.append("first income needed in 1-3 months")
    elif urgency == "B":
        parts.append("6-12 month runway")
    if category == "CATEGORY_1_BEGINNER":
        parts.append("foundation before scale")
    elif category == "CATEGORY_2_STUCK_HUSTLER":
        parts.append("positioning and closing before new skills")
    else:
        parts.append("model audit before a pivot")
    extra = str(content.category(category).get("feasibility_extra") or "")
    if extra and extra not in parts:
        parts.append(extra)
    return "; ".join(parts)
