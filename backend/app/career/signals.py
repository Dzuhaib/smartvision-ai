from __future__ import annotations

import json
import re
from functools import lru_cache
from pathlib import Path
from typing import Any

from ..config import ROOT_DIR
from .catalog import PERSONA_TONE_MAPPINGS, select_best_deals
from .questions import (
    option_label,
    question_index,
    response_time,
    selected_option,
    text_response,
)

ALL_QUESTIONS = [f"Q{number:02d}" for number in range(1, 28)]
OPEN_ENDED = ["Q08", "Q16", "Q20", "Q25", "Q26", "Q27"]
HESITATION_CRITICAL = ["Q04", "Q21", "Q25", "Q27"]
URDU_SCRIPT_RE = re.compile(r"[\u0600-\u06FF]")

FEAR_KEYWORDS = ("dar", "fear", "scared", "afraid", "worried", "pareshan", "ghabrahat", "anxiety")
PASSIVE_KEYWORDS = ("passive", "wait", "intezar", "depend", "mujhe nahi pata", "kuch nahi", "nothing", "shayad")

POSITIVE_DISCIPLINE = (
    re.compile(r"(?:^|\s)complete[sd]?(?:\s|$)"),
    re.compile(r"(?:^|\s)finish(?:ed|es|ing)?(?:\s|$)"),
    re.compile(r"(?:^|\s)consistent(?:ly)?(?:\s|$)"),
    re.compile(r"(?:^|\s)daily(?:\s|$)"),
    re.compile(r"(?:^|\s)routine(?:\s|$)"),
    re.compile(r"(?:^|\s)habit(?:\s|$)"),
    re.compile(r"(?:^|\s)disciplin(?:e|ed)(?:\s|$)"),
    re.compile(r"(?:^|\s)commit(?:ted|ment)?(?:\s|$)"),
    re.compile(r"(?:^|\s)follow.?through(?:\s|$)"),
    re.compile(r"(?:^|\s)stick.?to(?:\s|$)"),
)
NEGATIVE_DISCIPLINE = (
    re.compile(r"never\s+(?:complete|finish|consistent)"),
    re.compile(r"not\s+(?:complete|finish|consistent)"),
    re.compile(r"didn'?t\s+(?:complete|finish)"),
    re.compile(r"couldn'?t\s+(?:complete|finish)"),
    re.compile(r"failed\s+to\s+(?:complete|finish)"),
    re.compile(r"quit|give.?up|abandon"),
    re.compile(r"procrastinat"),
    re.compile(r"inconsistent"),
    re.compile(r"no\s+(?:routine|habit|discipline)"),
)

IKIGAI_MAP = {
    "I": "Paid Application of Your Analytical Skills (Monetize Your Curiosity)",
    "A": "Structured Creative Income (Art + Business Systems)",
    "S": "Scalable Helping (Coaching/Consulting/Teaching Products)",
    "E": "Owned Revenue Channels (Products/Services You Control)",
    "C": "Systematized Expertise (Frameworks/Templates/Processes)",
}

KOLB_MAP = {
    "Visual": "Risk: Over-planning, under-doing. Fix: Ship one visual artifact daily (post, design, diagram).",
    "Auditory_Verbal": "Risk: Endless talking/research, no execution. Fix: Record one 2-min action video daily.",
    "Kinesthetic_Practical": "Risk: Perfectionist practice, no launch. Fix: Launch ugly v1 in 48h, iterate live.",
}


@lru_cache(maxsize=1)
def load_signal_matrix() -> dict[str, Any]:
    path = ROOT_DIR / "questions" / "career.signal-matrix.json"
    return json.loads(Path(path).read_text(encoding="utf-8"))


def _selected(answers: dict[str, Any], qid: str) -> str | None:
    return selected_option(answers, qid)


def _text(answers: dict[str, Any], qid: str) -> str:
    return text_response(answers, qid)


def _time(answers: dict[str, Any], qid: str) -> float:
    return response_time(answers, qid)


def _clamp(value: float, low: int = 0, high: int = 100) -> int:
    return int(max(low, min(high, round(value))))


def detect_language(assessment: dict[str, Any]) -> str:
    preferred = str(assessment.get("preferredLanguage") or "").strip().lower()
    if preferred in {"roman_urdu", "urdu_script", "english"}:
        return preferred
    for qid in OPEN_ENDED:
        if URDU_SCRIPT_RE.search(_text(assessment.get("answers", {}), qid)):
            return "urdu_script"
    return "roman_urdu"


def average_response_seconds(assessment: dict[str, Any]) -> float:
    answers = assessment.get("answers", {})
    times = [t for t in (_time(answers, qid) for qid in ALL_QUESTIONS) if t > 0]
    return sum(times) / len(times) if times else 15.0


def hesitation_spikes(assessment: dict[str, Any], average: float) -> list[dict[str, Any]]:
    answers = assessment.get("answers", {})
    threshold = max(20.0, average * 1.75)
    spikes: list[dict[str, Any]] = []
    for qid in ALL_QUESTIONS:
        seconds = _time(answers, qid)
        if seconds < threshold:
            continue
        if qid in {"Q04", "Q27"}:
            trigger = "Family & Social Pressure"
        elif qid == "Q21":
            trigger = "Financial Survival Anxiety"
        elif qid == "Q25":
            trigger = "Core Fear / Self-Doubt"
        elif qid == "Q16":
            trigger = "Past Failure / Trauma Recall"
        else:
            trigger = "General hesitation"
        spikes.append(
            {
                "questionId": qid,
                "seconds": seconds,
                "ratioToAverage": round(seconds / average, 2),
                "psychologicalTrigger": trigger,
            }
        )
    return spikes


def passive_or_fear_markers(assessment: dict[str, Any]) -> list[str]:
    answers = assessment.get("answers", {})
    body = " ".join(_text(answers, qid).lower() for qid in ("Q25", "Q27", "Q16"))
    markers: list[str] = []
    for keyword in FEAR_KEYWORDS:
        if keyword in body:
            markers.append(f'Fear signal detected: "{keyword}"')
            break
    for keyword in PASSIVE_KEYWORDS:
        if keyword in body:
            markers.append(f'Passive language detected: "{keyword}"')
            break
    return markers


def compute_meta_programs(assessment: dict[str, Any]) -> dict[str, str]:
    answers = assessment.get("answers", {})
    q03 = _text(answers, "Q03").lower()
    q04 = _selected(answers, "Q04")
    q05 = _selected(answers, "Q05")
    q07 = _selected(answers, "Q07")
    q13 = _selected(answers, "Q13")
    q15 = _selected(answers, "Q15")
    q17 = _selected(answers, "Q17")
    q21 = _selected(answers, "Q21")
    q25 = _text(answers, "Q25").lower()

    if any(token in q03 for token in ("vision", "dream", "khwab", "future", "build", "grow")):
        motivation = "Towards_Vision"
    elif q21 == "A" or any(token in q25 for token in ("dar", "fear", "worried", "pareshan")):
        motivation = "Away_From_Urgency"
    else:
        motivation = "Balanced"

    if q04 == "A" or q15 == "A":
        reference = "Internal_Self_Driven"
    elif q04 in {"B", "C"} or q15 in {"B", "C"}:
        reference = "External_Validation_Needed"
    else:
        reference = "Balanced"

    if q05 in {"A", "D"} or q17 == "A":
        chunk = "Big_Picture_Global"
    elif q05 in {"B", "C"} or q17 in {"B", "C"}:
        chunk = "Detail_Analytical"
    else:
        chunk = "Balanced"

    if q07 in {"B", "C"} or q13 == "B":
        decision = "Options_Explorer"
    elif q07 == "A" or q13 in {"A", "D"}:
        decision = "Procedures_Follower"
    else:
        decision = "Balanced"

    return {
        "motivationDirection": motivation,
        "referenceFrame": reference,
        "chunkSize": chunk,
        "decisionStyle": decision,
    }


def compute_vak(assessment: dict[str, Any], matrix: dict[str, Any]) -> dict[str, Any]:
    answers = assessment.get("answers", {})
    scores = {"visual": 0, "auditoryVerbal": 0, "kinestheticPractical": 0}
    for qid, options in (matrix.get("vak_weights") or {}).items():
        option = _selected(answers, qid)
        weights = options.get(option or "") if isinstance(options, dict) else None
        if isinstance(weights, dict):
            for key in scores:
                scores[key] += int(weights.get(key) or 0)

    primary = "Visual"
    if scores["auditoryVerbal"] > scores["visual"] and scores["auditoryVerbal"] > scores["kinestheticPractical"]:
        primary = "Auditory_Verbal"
    elif scores["kinestheticPractical"] > scores["visual"] and scores["kinestheticPractical"] > scores["auditoryVerbal"]:
        primary = "Kinesthetic_Practical"
    return {"primary": primary, "scores": scores}


def compute_riasec(assessment: dict[str, Any], matrix: dict[str, Any]) -> dict[str, Any]:
    answers = assessment.get("answers", {})
    raw = {"Investigative": 0, "Artistic": 0, "Social": 0, "Enterprising": 0, "Conventional": 0}
    for qid, options in (matrix.get("riasec_weights") or {}).items():
        option = _selected(answers, qid)
        weights = options.get(option or "") if isinstance(options, dict) else None
        if isinstance(weights, dict):
            for key in raw:
                raw[key] += int(weights.get(key) or 0)

    maximum = max(max(raw.values()), 1)
    scores = {key: _clamp(value / maximum * 100) for key, value in raw.items()}
    ordered = sorted(scores.items(), key=lambda item: item[1], reverse=True)
    top_two = "".join(key[0] for key, _ in ordered[:2])
    archetypes = (matrix.get("archetype_map") or {}).get(top_two) or [
        "Multi-Potentialite",
        "Generalist",
        "Explorer",
    ]
    return {"scores": scores, "topTwoCode": top_two, "mappedArchetypes": list(archetypes)}


def _level(score: float, rules: dict[str, Any]) -> str:
    levels = rules.get("levels") or {}
    high = float(levels.get("High", 70))
    moderate = float(levels.get("Moderate", 40))
    if score >= high:
        return "High"
    if score >= moderate:
        return "Moderate"
    return "Low"


def compute_big_five(assessment: dict[str, Any], matrix: dict[str, Any]) -> dict[str, Any]:
    answers = assessment.get("answers", {})
    rules = matrix.get("big_five_rules") or {}
    scores: dict[str, int] = {
        "openness": 0,
        "conscientiousness": 0,
        "extraversion": 0,
        "emotional_stability": 0,
        "grit_and_recovery": 0,
    }

    for trait in scores:
        for rule in rules.get(trait, []) if isinstance(rules.get(trait), list) else []:
            if _selected(answers, str(rule.get("question"))) == rule.get("option"):
                scores[trait] += int(rule.get("points") or 0)

    text_rules = rules.get("text_rules") or {}
    for trait, rule in text_rules.items():
        if trait not in scores or not isinstance(rule, dict):
            continue
        questions = rule.get("questions") or []
        body = " ".join(_text(answers, qid).lower() for qid in questions)
        if len(body) < int(rule.get("min_length") or 0):
            continue
        excluded = [str(word).lower() for word in rule.get("exclude_keywords") or []]
        if any(word in body for word in excluded):
            continue
        include_any = [str(word).lower() for word in rule.get("include_any") or []]
        if include_any and not any(word in body for word in include_any):
            continue
        scores[trait] += int(rule.get("points") or 0)

    levels = {trait: _level(score, rules) for trait, score in scores.items()}
    needs_micro_wins = levels["grit_and_recovery"] == "Low" or levels["emotional_stability"] == "Low"
    return {
        "openness": levels["openness"],
        "conscientiousness": levels["conscientiousness"],
        "extraversion": levels["extraversion"],
        "emotionalStability": levels["emotional_stability"],
        "gritAndRecovery": levels["grit_and_recovery"],
        "needsFourteenDayMicroWins": needs_micro_wins,
    }


def compute_consistency_audit(assessment: dict[str, Any]) -> dict[str, Any]:
    answers = assessment.get("answers", {})
    flags: list[dict[str, str]] = []

    if _selected(answers, "Q13") == "A":
        evidence = " | ".join(
            part for part in (_text(answers, qid) for qid in ("Q08", "Q16", "Q20")) if part
        )
        body = evidence.lower()
        positive = any(pattern.search(body) for pattern in POSITIVE_DISCIPLINE)
        negative = any(pattern.search(body) for pattern in NEGATIVE_DISCIPLINE)
        if not (len(evidence) > 50 and positive and not negative):
            flags.append(
                {
                    "rule": "Discipline Consistency Check",
                    "mcqClaim": "Q13=A claims High Discipline / Follows Procedures",
                    "openEndedEvidence": evidence or "No concrete examples provided in Q08, Q16, Q20",
                    "coachingDirective": (
                        "Discipline is built through small daily wins, not declarations. "
                        "Start with 14-day micro-commitments."
                    ),
                }
            )

    if _selected(answers, "Q14") == "A":
        evidence = " | ".join(
            part for part in (_text(answers, qid) for qid in ("Q16", "Q25")) if part
        )
        body = evidence.lower()
        panic = any(word in body for word in ("panic", "freeze", "blank", "ghabrahat"))
        if panic or len(evidence) < 30:
            flags.append(
                {
                    "rule": "Emotional Stability Consistency Check",
                    "mcqClaim": "Q14=A claims Calm Under Pressure",
                    "openEndedEvidence": evidence or "No pressure-handling examples in Q16, Q25",
                    "coachingDirective": (
                        "True calm under pressure shows in how you describe past crises. "
                        "Reflect on one real example."
                    ),
                }
            )

    return {"contradictionsFound": bool(flags), "flags": flags}


def _reframe(raw: str) -> str:
    body = (raw or "").lower()
    if "fail" in body or "not good enough" in body:
        return "Failure is data, not identity. Each attempt teaches the next move."
    if any(word in body for word in ("money", "financial", "paisa", "kamai")):
        return "Money follows value creation. Focus on one skill that solves a paid problem today."
    if any(word in body for word in ("family", "parents", "spouse", "ghar")):
        return "Family respects results. Show them a 30-day win, not a 3-year plan."
    if any(word in body for word in ("age", "late", "old")):
        return "People start at 40, 50, 60. The best time was yesterday. Second best is now."
    return "Name the fear. Shrink it to a 48-hour micro-step. Action dissolves anxiety."


def _answer_status(answer: dict[str, Any] | None) -> str:
    if not isinstance(answer, dict):
        return "missing"
    has = bool(str(answer.get("selectedOption") or "").strip() or str(answer.get("answerText") or "").strip() or str(answer.get("textResponse") or "").strip())
    return "answered" if has else "missing"

def compute_resource_profile(assessment: dict[str, Any]) -> dict[str, Any]:
    answers = assessment.get("answers") or {}
    q24 = _selected(answers, "Q24")
    q24_text = _text(answers, "Q24").lower()
    q23 = _selected(answers, "Q23")
    q8 = _text(answers, "Q08").lower()
    q16 = _text(answers, "Q16").lower()
    combined = f"{q24_text} {q8} {q16}"
    has_mobile = any(w in combined for w in ["mobile", "phone", "smartphone", "android", "iphone"])
    has_laptop = any(w in combined for w in ["laptop", "pc", "computer", "desktop"])
    shared = any(w in combined for w in ["shared", "family laptop", "borrow", "brother", "sister", "kabhi", "share"])
    own = any(w in combined for w in ["own", "mera laptop", "meri laptop", "my laptop", "my pc", "personal laptop"])
    internet = True if any(w in combined for w in ["internet", "wifi", "wi-fi", "data", "4g", "5g"]) else None
    primary = "unknown"
    laptop_access = None
    device_ownership = "unknown"
    laptop_access_type = "unknown"
    if q24 in {"B","C"}:
        primary = "smartphone"
        laptop_access = True if has_laptop else False
        device_ownership = "shared" if shared else "unknown"
        laptop_access_type = "shared" if shared and has_laptop else ("none" if not has_laptop else "unknown")
    elif q24 == "A":
        primary = "laptop_or_pc" if (has_laptop or not has_mobile) else "mixed"
        laptop_access = True
        device_ownership = "personal" if own else ("shared" if shared else "unknown")
        laptop_access_type = "personal" if own else ("shared" if shared else "unknown")
    elif q24 == "D":
        primary = "mixed" if (has_mobile and has_laptop) else ("smartphone" if has_mobile else ("laptop_or_pc" if has_laptop else "unknown"))
        laptop_access = True if has_laptop else (None if not has_laptop else None)
    if has_mobile and primary == "unknown":
        primary = "smartphone"
    return {
        "device_ownership": device_ownership,
        "primary_device": primary,
        "laptop_access": laptop_access,
        "laptop_access_type": laptop_access_type,
        "daily_laptop_access_hours": None,
        "internet_available": internet,
        "daily_available_hours": {"A": 1.5, "B": 4.0, "C": 6.0}.get(q23),
        "budget": None,
        "evidence_questions": [q for q in ["Q24","Q08","Q16"] if _answer_status(answers.get(q))=="answered"],
        "missing_questions": [q for q in ["Q24"] if _answer_status(answers.get(q))!="answered"],
        "confidence": "medium" if q24 else "low",
        "notes": ["Fields are unknown when not explicitly evidenced; no device facts were invented."],
    }

def compute_hard_constraints(
    assessment: dict[str, Any], bank: dict[str, Any]
) -> dict[str, Any]:
    answers = assessment.get("answers", {})
    index = question_index(bank)
    rp = compute_resource_profile(assessment)
    rule_a = _selected(answers, "Q13") in {"B", "C"}
    rule_b = _selected(answers, "Q21") == "A"
    # Mobile-only only when primary is smartphone AND laptop access is explicitly false.
    rule_c = rp.get("primary_device") == "smartphone" and rp.get("laptop_access") is False

    sources: list[str] = []
    raw_parts: list[str] = []
    q25_key = _selected(answers, "Q25")
    q25_label = option_label(index.get("Q25"), q25_key)
    q25_text = _text(answers, "Q25")
    if q25_label:
        sources.append("Q25")
        raw_parts.append(f"Q25: {q25_label}")
    if q25_text:
        if "Q25" not in sources:
            sources.append("Q25")
        raw_parts.append(q25_text)
    q27_text = _text(answers, "Q27")
    if len(q27_text) > 10:
        sources.append("Q27")
        raw_parts.append(f"Q27: {q27_text}")

    raw_fear = " ".join(raw_parts).strip() or "No explicit fear signal in Q25/Q27"
    blocked: list[str] = []
    if rule_a:
        blocked.extend(
            [
                "Solo Unstructured Freelancing",
                "Self-Directed Research",
                "Independent Content Creation without Deadlines",
            ]
        )
    if rule_b:
        blocked.extend(
            [
                "Long Academic Degrees (2+ years)",
                "Unpaid Internships",
                "Speculative Startups without Revenue Model",
            ]
        )
    if rule_c:
        blocked.extend(
            [
                "Heavy PC Software Development",
                "3D Modeling/Animation",
                "Video Editing (Premiere/After Effects)",
                "Data Science (Heavy Compute)",
                "Game Development (Unity/Unreal)",
            ]
        )

    return {
        "ruleA_lowDiscipline": rule_a,
        "ruleB_urgentCashTwoPhaseRequired": rule_b,
        "ruleC_mobileOnlyFilter": rule_c,
        "ruleD_corePsychologicalBlock": {
            "sourceQuestions": sources,
            "rawFearSignal": raw_fear,
            "requiredReframeAngle": _reframe(raw_fear),
        },
        "blockedCareerCategories": blocked,
        "resourceProfile": rp,
    }

def compute_persona(assessment: dict[str, Any], dossier: dict[str, Any]) -> dict[str, Any]:
    answers = assessment.get("answers", {})
    q21 = _selected(answers, "Q21")
    q24 = _selected(answers, "Q24")
    q26 = _text(answers, "Q26").strip()
    q27 = _text(answers, "Q27").lower()
    q20 = _text(answers, "Q20").lower()
    body = f"{q27} {q20}"

    persona = "Unemployed_Confused_Youth"
    evidence = [q for q in ["Q21", "Q24", "Q27", "Q20"] if _answer_status(answers.get(q)) == "answered"]
    confidence = "medium"
    limitations: list[str] = []
    if q21 == "A" or any(word in body for word in ("earn", "kamai", "paisa", "support", "expense")):
        persona = "Financially_Pressured_Breadwinner"
    elif q24 in {"B", "C"}:
        # Q24 is environment/device context in this instrument; do NOT infer mobility/family restriction.
        persona = "Home_Based_Learner"
        limitations.append("Home/mobile context observed from Q24; mobility/family restriction was NOT inferred.")
    elif q26 and any(word in q26.lower() for word in ("mobility restricted", "can't travel", "cannot travel", "wheelchair", "ghar se bahar nahi")):
        persona = "Mobility_Restricted_Home_Based"
        evidence = ["Q26"]
    elif any(word in body for word in ("build", "scale", "business", "karobar", "entrepreneur", "agency")):
        persona = "Ambitious_Builder"
    else:
        confidence = "low"
    if not q26:
        limitations.append("Q26 missing/unanswered: no mobility or family restriction inferred.")

    mapping = PERSONA_TONE_MAPPINGS.get(persona) or PERSONA_TONE_MAPPINGS.get("Home_Based_Learner") or PERSONA_TONE_MAPPINGS["Unemployed_Confused_Youth"]
    return {
        "category": "Structural" if persona in {"Home_Based_Learner","Mobility_Restricted_Home_Based"} else ("Urgent" if persona=="Financially_Pressured_Breadwinner" else "Exploratory"),
        "personaSegment": persona,
        "tone": mapping.get("toneDirective", ""),
        "welcomeLine": "",
        "conversionTrigger": mapping.get("conversionTrigger", ""),
        "evidenceQuestions": evidence,
        "confidence": confidence,
        "limitations": limitations,
    }

def compute_prematch(assessment: dict[str, Any], dossier: dict[str, Any]) -> dict[str, Any]:
    q23 = _selected(assessment.get("answers", {}), "Q23")
    recommendation = "Full_Deal" if q23 in {"B", "C"} else "Single_Individual_Course"
    best = select_best_deals(dossier)
    primary = best["primary"]
    secondary = best["secondary"]
    top_code = (dossier.get("riasecProfile") or {}).get("topTwoCode", "")[:1]
    vak_primary = (dossier.get("vakSensoryChannel") or {}).get("primary", "Visual")
    return {
        "recommendationType": recommendation,
        "primaryDealId": primary["dealId"],
        "primaryDealName": primary["dealName"],
        "recommendedCourses": primary["recommendedCourses"],
        "secondaryDealName": secondary["dealName"] if secondary else "None",
        "ikigaiMissingPiece": IKIGAI_MAP.get(top_code, "Integration of Passion, Skill, Market Need & Income"),
        "kolbDropOffRiskAndFix": KOLB_MAP.get(vak_primary, KOLB_MAP["Visual"]),
    }


def analyze_assessment(assessment: dict[str, Any], bank: dict[str, Any]) -> dict[str, Any]:
    matrix = load_signal_matrix()
    answers = assessment.get("answers", {})

    average = average_response_seconds(assessment)
    telemetry = {
        "averageResponseSeconds": round(average, 1),
        "hesitationSpikes": hesitation_spikes(assessment, average),
        "passiveOrFearMarkersDetected": passive_or_fear_markers(assessment),
    }

    meta = compute_meta_programs(assessment)
    vak = compute_vak(assessment, matrix)
    riasec = compute_riasec(assessment, matrix)
    big_five = compute_big_five(assessment, matrix)
    consistency = compute_consistency_audit(assessment)
    constraints = compute_hard_constraints(assessment, bank)

    partial = {
        "riasecProfile": riasec,
        "vakSensoryChannel": vak,
        "hardConflictConstraints": constraints,
        "bigFiveAndGrit": big_five,
    }
    tone = compute_persona(assessment, partial)
    dossier: dict[str, Any] = {
        "metaPrograms": meta,
        "vakSensoryChannel": vak,
        "riasecProfile": riasec,
        "bigFiveAndGrit": big_five,
        "behavioralTelemetry": telemetry,
        "consistencyAudit": consistency,
        "hardConflictConstraints": constraints,
        "resourceProfile": constraints.get("resourceProfile"),
        "pakistaniToneAndConversion": tone,
        "smartLearningPreMatch": {},
        "answerStatus": {
            str(qid): {
                "answer_status": _answer_status(ans),
                "usable_for_analysis": _answer_status(ans) == "answered",
                "inference_allowed": _answer_status(ans) == "answered",
            }
            for qid, ans in answers.items()
        },
    }
    if "Q26" not in dossier["answerStatus"]:
        dossier["answerStatus"]["Q26"] = {
            "answer_status": "missing",
            "usable_for_analysis": False,
            "inference_allowed": False,
        }
    dossier["smartLearningPreMatch"] = compute_prematch(assessment, dossier)
    dossier["detectedLanguage"] = detect_language(assessment)

    open_answers = {
        qid: _text(answers, qid) for qid in OPEN_ENDED if _text(answers, qid)
    }
    dossier["openEndedAnswers"] = open_answers
    return dossier
