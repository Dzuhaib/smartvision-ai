"""Deterministic FullCareerDiagnosticReport builder.

Mirrors the TypeScript `buildDiagnosticReportVariant` in
`src/career-agent/websiteCareerRunner.ts` so the Python backend emits the exact
`MasterCareerReportJSON` (careerSchema.ts) + `master_revelation_five_parts`
(careerAgentTypes.ts) shapes consumed by the frontend PDF / dashboard.
"""

from __future__ import annotations

import hashlib
import re
from typing import Any

from .catalog import INSTITUTE_METADATA, select_best_deals
from . import content
from .questions import selected_option, text_response

_MOTIVATIONAL_BANNER = content.motivational_banner_roman()
SEVEN_EARNING_CHANNELS = tuple(content.seven_earning_channels())
_ALL_QUESTION_IDS = tuple(f"Q{number:02d}" for number in range(1, 28))


def _pick(lang: str, en: str, roman: str) -> str:
    return en if lang == "en" else roman


def _raw_answer_hash(selected: str | None, text: str | None) -> str:
    """Deterministic content hash for an evidence audit record.

    The hash is computed from the raw answer content so a status counter alone
    can never be presented as proof that an answer was supplied.
    """
    payload = f"selected={selected or ''}\ntext={text or ''}".encode("utf-8")
    return "sha256:" + hashlib.sha256(payload).hexdigest()


def _raw_answer_audit(assessment: dict[str, Any], dossier: dict[str, Any]) -> dict[str, Any]:
    """Check Q01-Q27 against the raw record instead of the completion counter."""
    answers = assessment.get("answers") or {}
    available = bool(answers)
    found = [
        qid for qid in _ALL_QUESTION_IDS
        if selected_option(answers, qid) or text_response(answers, qid)
    ]
    status = dossier.get("answerStatus") or {}
    status_answered = [
        qid for qid in _ALL_QUESTION_IDS
        if isinstance(status.get(qid), dict)
        and status[qid].get("answer_status") == "answered"
    ]
    q26_text = text_response(answers, "Q26")
    q26_selected = selected_option(answers, "Q26")
    q26_status = str((status.get("Q26") or {}).get("answer_status") or "not recorded")
    q26_present = bool(q26_text or q26_selected)
    q26_audit = {
        "question_id": "Q26",
        "answer_status": q26_status,
        "raw_answer_present": q26_present,
        "answer_hash": _raw_answer_hash(q26_selected, q26_text) if q26_present else "",
        "used_in_analysis": q26_present,
        "verification_status": "verified_from_raw_record" if q26_present else "unresolved",
    }
    if available:
        mismatch = sorted(
            set(status_answered) ^ set(found),
            key=lambda qid: int(qid[1:]),
        )
        return {
            "available": True,
            "found": len(found),
            "missing": [qid for qid in _ALL_QUESTION_IDS if qid not in found],
            "q26_present": q26_present,
            "q26_status": q26_status,
            "q26_raw_excerpt": q26_text[:160],
            "q26_selected_option": q26_selected or "",
            "q26_audit": q26_audit,
            "status_mismatch": mismatch,
            "counter_matches_raw": len(found) == len(status_answered) and not mismatch,
            "method": "Each Q01-Q27 raw selected option or text response was checked; Q26 has a content hash; the completion counter alone is not trusted.",
        }
    return {
        "available": False,
        "found": 0,
        "missing": [],
        "status_recorded": len(status_answered),
        "q26_present": q26_present,
        "q26_status": q26_status,
        "q26_raw_excerpt": "",
        "q26_selected_option": "",
        "q26_audit": {
            **q26_audit,
            "verification_status": "raw_record_not_stored_in_export",
            "answer_status": q26_status,
        },
        "status_mismatch": [],
        "counter_matches_raw": None,
        "method": "Raw answers are not stored in this export; the count comes from the status record and is not treated as proof that Q26 was supplied.",
    }


def _device_tag(title: str, task: str, lang: str = "en") -> str:
    """Label a task with the minimum device it realistically needs."""
    low_title = title.lower()
    low_task = task.lower()
    laptop_field = any(
        key in low_title
        for key in ("automation", "ai ", "lead-system", "implementer", "video", "3d", "game", "e-commerce", "wordpress")
    )
    laptop_task = any(
        key in low_task
        for key in ("automation", "dashboard", "workflow", "edit", "video", "reel", "upload", "store", "tracking sheet", "ad campaign")
    )
    analytics_task = any(key in low_task for key in ("analytics", "tracking", "report", "audit", "sheet"))
    if laptop_task and (laptop_field or "automation" in low_task or "dashboard" in low_task):
        level = "Laptop required"
    elif laptop_task or (analytics_task and laptop_field):
        level = "Laptop recommended"
    elif analytics_task:
        level = "Laptop recommended"
    else:
        level = "Phone OK"
    return f"[{level}] {task}"


def _career_device_feasibility(
    title: str, milestones: list[str], rp: dict[str, Any]
) -> dict[str, str]:
    """Preliminary, task-based current-device feasibility for one career.

    This separates "suitable direction to explore" from "immediately feasible
    with the student's current device". It is not a verified tool guarantee.
    """
    low = title.lower()
    laptop_confirmed = rp.get("laptop_access") is True
    milestone_text = " ".join(milestones).lower()
    needs_laptop_task = "[laptop required]" in milestone_text or "[laptop recommended]" in milestone_text

    if any(k in low for k in ("automation", "ai ", "lead-system", "implementer")):
        if laptop_confirmed:
            status_en = "Laptop/PC available; some milestones still need desktop-class tools"
            status_roman = "Laptop/PC maujood; kuch milestones ke liye phir bhi desktop-class tools chahiye"
        else:
            status_en = "Laptop access required for key milestones"
            status_roman = "Key milestones ke liye laptop access zaroori"
    elif any(k in low for k in ("freelanc", "service specialist", "solo")):
        status_en = "Potentially feasible on phone (depending on chosen service)"
        status_roman = "Phone par mumkin ho sakta hai (chuni hui service par depend)"
    elif any(k in low for k in ("seo", "content writing", "copywriting", "writer")):
        status_en = "Mostly phone-compatible; confirm keyword-tool access"
        status_roman = "Zyadatar phone-compatible; keyword tool ka access confirm karein"
    elif any(k in low for k in ("performance", "paid ads")):
        status_en = "Laptop/PC recommended for ad dashboards and tracking"
        status_roman = "Ad dashboards aur tracking ke liye laptop/PC recommended"
    elif any(k in low for k in ("brand", "positioning", "funnel")):
        status_en = "Mostly phone-compatible; confirm any design tool"
        status_roman = "Zyadatar phone-compatible; kisi design tool ki tasdeeq karein"
    elif any(k in low for k in ("closing", "sales", "outreach", "acquisition")):
        status_en = "Phone-compatible"
        status_roman = "Phone-compatible"
    elif any(k in low for k in ("audience", "content", "social", "digital marketing", "monetization")):
        status_en = "Potentially feasible on phone"
        status_roman = "Phone par mumkin ho sakta hai"
    elif needs_laptop_task:
        status_en = "Laptop access recommended for key milestones" if laptop_confirmed else "Laptop access required for key milestones"
        status_roman = "Key milestones ke liye laptop recommended" if laptop_confirmed else "Key milestones ke liye laptop zaroori"
    else:
        status_en = "Device requirements not verified; confirm before starting"
        status_roman = "Device requirements tasdeeq shuda nahi; shuru karne se pehle confirm karein"
    return {
        "status_en": status_en,
        "status_roman": status_roman,
        "note_en": "Preliminary task-based assessment, not a verified guarantee of tool compatibility.",
        "note_roman": "Yeh task-based andaza hai, tool compatibility ki verified guarantee nahi.",
    }


def _plain_meta(value: Any) -> str:
    text = str(value or "").replace("_", " ").strip()
    mapping = {
        "Big Picture Global": "Whole-picture first",
        "Options Explorer": "Compares options before deciding",
        "Internal Self Driven": "Own judgment first",
        "Balanced": "Balanced",
        "Procedures": "Step-by-step",
        "People": "People-oriented",
        "Details": "Detail-first",
    }
    return f"{mapping.get(text, text or 'Not captured')} (self-described, not scored)"


def _clamp(value: float, low: int = 0, high: int = 100) -> int:
    return int(max(low, min(high, round(value))))


def _norm_title(value: str) -> str:
    return "".join(ch for ch in str(value or "").lower() if ch.isalnum())


def _title_tokens(value: str) -> set[str]:
    stop = {"with", "without", "and", "or", "the", "a", "an", "no", "on", "for", "of", "to"}
    return {
        token
        for token in "".join(ch if ch.isalnum() else " " for ch in str(value or "").lower()).split()
        if token not in stop
    }


def _near_duplicate_title(value: str, seen: list[set[str]]) -> bool:
    tokens = _title_tokens(value)
    if not tokens:
        return True
    for previous in seen:
        overlap = len(tokens & previous) / max(1, len(tokens | previous))
        if overlap >= 0.5:
            return True
    seen.append(tokens)
    return False


def _get_excerpt(assessment: dict[str, Any], qid: str, fallback: str) -> str:
    answers = assessment.get("answers") or {}
    text = text_response(answers, qid)
    if text:
        return text if len(text) <= 160 else text[:157] + "..."
    option = selected_option(answers, qid)
    if option:
        return f"Option {option}"
    return fallback


def _daily_hours_label(assessment: dict[str, Any], lang: str) -> str:
    answers = assessment.get("answers") or {}
    text = text_response(answers, "Q23")
    if text:
        return text
    option = selected_option(answers, "Q23")
    if option == "C":
        return _pick(lang, "6+ focused hours daily", "Rozana 6+ ghantay")
    if option == "B":
        return _pick(lang, "3-5 focused hours daily", "Rozana 3 se 5 ghantay")
    return _pick(lang, "1-2 focused hours daily", "Rozana 1 se 2 ghantay")


def _device_label(assessment: dict[str, Any], dossier: dict[str, Any], lang: str) -> str:
    # Centralized, evidence-based resource label (no invented device facts).
    return _resource_label(assessment, dossier, lang)


def _resource_label(assessment: dict[str, Any], dossier: dict[str, Any], lang: str) -> str:
    rp = (dossier.get("hardConflictConstraints") or {}).get("resourceProfile") or dossier.get("resourceProfile") or {}
    primary = str(rp.get("primary_device") or "unknown")
    laptop = rp.get("laptop_access")
    ltype = str(rp.get("laptop_access_type") or "unknown")
    internet = rp.get("internet_available")
    if primary == "smartphone" and laptop is False:
        base_en, base_ur = "Smartphone only (no confirmed laptop/PC access)", "Sirf smartphone (laptop/PC access tasdeeq shuda nahi)"
    elif primary == "smartphone" and laptop is True:
        base_en = f"Smartphone primary; laptop/PC access available ({ltype})" if ltype!="unknown" else "Smartphone primary; laptop/PC access reported"
        base_ur = f"Smartphone bunyadi; laptop/PC access maujood ({ltype})" if ltype!="unknown" else "Smartphone bunyadi; laptop/PC access bataya gaya"
    elif primary in {"laptop_or_pc","mixed"}:
        base_en, base_ur = "Laptop/PC access reported (details not fully confirmed)", "Laptop/PC access bataya gaya (tafseel mukammal tasdeeq shuda nahi)"
    else:
        base_en, base_ur = "Resource access not confirmed (missing/unclear answer)", "Wasail ki tasdeeq nahi (jawab missing/ghair wazeh)"
    if internet is False:
        base_en += "; internet not confirmed"
        base_ur += "; internet tasdeeq shuda nahi"
    return _pick(lang, base_en, base_ur)


def _resource_profile_payload(assessment: dict[str, Any], dossier: dict[str, Any]) -> dict[str, Any]:
    rp = (dossier.get("hardConflictConstraints") or {}).get("resourceProfile") or dossier.get("resourceProfile") or {}
    primary = str(rp.get("primary_device") or "unknown")
    laptop = rp.get("laptop_access")
    internet = rp.get("internet_available")
    hours = rp.get("daily_available_hours")
    missing = [str(qid) for qid in list(rp.get("missing_questions") or [])]
    if primary == "unknown" and "Q24" not in missing:
        missing.append("Q24")
    unknown_fields: list[str] = []
    if primary == "unknown":
        unknown_fields.append("primary_device")
    if internet is None:
        unknown_fields.append("internet_available")
    if laptop is None:
        unknown_fields.append("laptop_access")
    known_fields: list[str] = []
    if primary != "unknown":
        known_fields.append("primary_device")
    if laptop is not None:
        known_fields.append("laptop_access")
    if internet is not None:
        known_fields.append("internet_available")
    if hours is not None:
        known_fields.append("daily_available_hours")
    return {
        "primary_device": primary,
        "device_ownership": str(rp.get("device_ownership") or "unknown"),
        "laptop_access": laptop,
        "laptop_access_type": str(rp.get("laptop_access_type") or "unknown"),
        "internet_available": internet,
        "daily_available_hours": hours,
        "budget": rp.get("budget"),
        "evidence_questions": list(rp.get("evidence_questions") or []),
        "missing_questions": missing,
        "unknown_fields": unknown_fields,
        "known_fields": known_fields,
        "completeness": "complete" if not unknown_fields else "partial",
        "confidence": str(rp.get("confidence") or "low"),
        "label_en": _resource_label(assessment, dossier, "en"),
        "label_roman": _resource_label(assessment, dossier, "roman"),
        "notes": [
            "Unknown fields are not treated as proof of limited access.",
            "Device and internet facts come only from explicit answers; nothing is invented.",
        ],
    }




def _deal_careers(mobile_only: bool) -> dict[str, list[dict[str, str]]]:
    return content.deal_careers(mobile_only)
def _deal_score_pct(dossier: dict[str, Any], deal_id: str) -> int:
    riasec = (dossier.get("riasecProfile") or {}).get("scores") or {}
    def s(k: str) -> float: return float(riasec.get(k, 40) or 40)
    # transparent weighted blend (0-100): two relevant RIASEC dimensions per path
    weights = {
        "DIGITAL_INCOME": (0.55*s("Investigative") + 0.45*s("Conventional")),
        "FREELANCING_LAUNCH": (0.55*s("Enterprising") + 0.45*s("Social")),
        "AI_AUTOMATION": (0.60*s("Investigative") + 0.40*s("Conventional")),
        "SALES_NLP": (0.55*s("Enterprising") + 0.45*s("Social")),
        "WEB_ECOMMERCE": (0.50*s("Investigative") + 0.50*s("Conventional")),
        "CREATIVE_STUDIO": (0.60*s("Artistic") + 0.40*s("Enterprising")),
        "DIGITAL_GROWTH": (0.55*s("Enterprising") + 0.45*s("Social")),
        "PERSONAL_BRAND": (0.50*s("Social") + 0.50*s("Artistic")),
    }
    base = float(weights.get(deal_id, 50))
    # small evidence/fit adjustments from dossier constraints
    locks = dossier.get("hardConflictConstraints") or {}
    if locks.get("mobileOnlyAccess") and deal_id == "DIGITAL_INCOME":
        base -= 4
    return max(35, min(96, int(round(base))))


_CAREER_DIMENSION_HINTS: tuple[tuple[tuple[str, ...], str], ...] = (
    (("performance", "paid ads", "closing", "sales", "client acquisition", "outreach",
      "brand positioning", "funnel", "growth", "entrepreneur", "authority", "marketing"), "Enterprising"),
    (("seo", "data", "automation", "ai ", "analyst", "research", "analytics", "systems",
      "digital", "architect", "conversion"), "Investigative"),
    (("design", "video", "creative", "content", "brand", "social media", "reels", "visual"), "Artistic"),
    (("account manager", "coordinator", "operations", "e-commerce", "wordpress", "project", "implementer"), "Conventional"),
    (("support", "teaching", "counsel", "community", "communication", "audience"), "Social"),
)

_PC_HEAVY_MARKERS = (
    "video", "design", "development", "developer", "3d", "game", "automation",
    "paid ads", "e-commerce", "wordpress", "production",
)

_CAREER_EVIDENCE_BY_DIMENSION: dict[str, tuple[str, ...]] = {
    "Enterprising": ("Q02", "Q09", "Q11", "Q18", "Q19"),
    "Investigative": ("Q02", "Q05", "Q06", "Q17"),
    "Artistic": ("Q05", "Q09", "Q11", "Q12"),
    "Conventional": ("Q07", "Q10", "Q17", "Q19"),
    "Social": ("Q06", "Q10", "Q12", "Q18"),
}

_CAREER_EVIDENCE_BY_MARKER: tuple[tuple[tuple[str, ...], tuple[str, ...]], ...] = (
    (("seo", "data", "analytics"), ("Q02", "Q06", "Q17")),
    (("closing", "high-ticket", "business communication"), ("Q18", "Q19", "Q02")),
    (("sales", "outreach", "acquisition"), ("Q18", "Q02", "Q13")),
    (("paid ads", "performance"), ("Q02", "Q06", "Q18")),
    (("freelanc", "solo"), ("Q07", "Q13", "Q22", "Q20")),
    (("ai ", "automation", "lead-system", "systems"), ("Q05", "Q06", "Q17")),
    (("audience", "monetization", "content", "social media"), ("Q09", "Q12", "Q19")),
    (("brand", "funnel", "positioning"), ("Q09", "Q11", "Q18")),
    (("design", "video", "creative"), ("Q05", "Q09", "Q12")),
    (("e-commerce", "wordpress", "operations", "account", "coordinator"), ("Q07", "Q10", "Q17")),
    (("teaching", "support", "community", "counsel"), ("Q10", "Q12", "Q18")),
)

_QUESTION_TOPICS: dict[str, str] = {
    "Q01": "identity and pride",
    "Q02": "flow-state work",
    "Q03": "5-year vision",
    "Q04": "locus of control",
    "Q05": "learning/processing style",
    "Q06": "root aptitude",
    "Q07": "options vs procedures",
    "Q08": "self-taught proof",
    "Q09": "expression medium",
    "Q10": "people vs systems",
    "Q11": "work archetype",
    "Q12": "energy and joy",
    "Q13": "self-discipline and routine",
    "Q14": "crisis response",
    "Q15": "criticism resilience",
    "Q16": "grit story",
    "Q17": "execution style",
    "Q18": "conflict and people handling",
    "Q19": "practical core strength",
    "Q20": "real-world execution",
    "Q21": "financial urgency",
    "Q22": "risk vs stability",
    "Q23": "daily time",
    "Q24": "device and environment",
    "Q25": "limiting belief",
    "Q26": "non-negotiable boundary",
    "Q27": "unspoken ground reality",
}


def _q_topic(qid: str) -> str:
    return _QUESTION_TOPICS.get(qid, "answer")


def _evidence_notes(
    supporting: list[str],
    contradictory: list[str],
    missing: list[str],
    lang: str,
) -> list[dict[str, str]]:
    """Question-level explanations, not bare IDs.

    Q13 is deliberately allowed to be both support and constraint; the note
    explains the two roles so the report does not contradict itself.
    """
    notes: list[dict[str, str]] = []

    def add(qid: str, role: str, evidence: str, impact: str) -> None:
        notes.append({
            "question_id": qid,
            "role": role,
            "evidence": evidence,
            "impact": impact,
            "confidence": "medium" if role != "unknown" else "low",
        })

    for qid in supporting[:5]:
        dual = qid in contradictory
        if qid == "Q13":
            add(
                qid,
                "support + constraint" if dual else "support",
                _pick(
                    lang,
                    "Q13 asks how your routine holds up after two weeks. It supports this path only in that you can describe your own working pattern; it does not confirm a ready routine for self-managed work.",
                    "Q13 poochta hai ke do hafton baad aap ka routine kaisa rehta hai. Yeh path is maani mein support karta hai ke aap apna tareeqa bata sakti/sakta hain; self-managed kaam ke liye tayyar routine ki tasdeeq nahi karta.",
                ),
                _pick(
                    lang,
                    "Use a weekly routine and mentor check-ins; do not rely on willpower alone.",
                    "Weekly routine aur mentor check-in rakhein; sirf willpower par nahi chalein.",
                ),
            )
        elif dual:
            add(
                qid,
                "support + constraint",
                _pick(
                    lang,
                    f"{qid} ({_q_topic(qid)}) is answered but carries both a positive and a limiting signal for this path.",
                    f"{qid} ({_q_topic(qid)}) ka jawab mila hai lekin is path ke liye positive aur limiting dono ishare rakhta hai.",
                ),
                _pick(
                    lang,
                    "Confirm the limiting part with one real task before committing.",
                    "Commit karne se pehle limiting hissa ek real task se confirm karein.",
                ),
            )
        else:
            add(
                qid,
                "support",
                _pick(
                    lang,
                    f"{qid} ({_q_topic(qid)}) is answered and points toward this career's interest area; treat it as a hypothesis, not proof of skill.",
                    f"{qid} ({_q_topic(qid)}) ka jawab mila hai aur is career ke interest area ki taraf ishara karta hai; isay hypothesis samjhein, skill ka proof nahi.",
                ),
                _pick(
                    lang,
                    "Test it with one small practical task before committing.",
                    "Commit karne se pehle ek chhota practical task karke test karein.",
                ),
            )
    for qid in contradictory[:3]:
        if qid in supporting:
            continue
        add(
            qid,
            "constraint",
            _pick(
                lang,
                f"{qid} ({_q_topic(qid)}) is answered but adds a condition or limit for this career.",
                f"{qid} ({_q_topic(qid)}) ka jawab mila hai lekin is career ke liye ek shart ya hadd add karta hai.",
            ),
            _pick(
                lang,
                "Plan around this constraint instead of ignoring it.",
                "Is constraint ko nazarandaz karne ke bajaye plan mein shamil karein.",
            ),
        )
    for qid in missing[:4]:
        add(
            qid,
            "unknown",
            _pick(
                lang,
                f"{qid} ({_q_topic(qid)}) is missing or unclear, so it is treated as unknown, never as negative evidence.",
                f"{qid} ({_q_topic(qid)}) missing ya ghair wazeh hai, is liye unknown maana gaya hai, negative evidence nahi.",
            ),
            _pick(
                lang,
                "Answer it in a follow-up session for a sharper read.",
                "Behtar read ke liye follow-up session mein jawab dein.",
            ),
        )
    return notes[:8]


_SERVICE_PLANS: dict[str, dict[str, Any]] = {
    "seo_content": {
        "label": "SEO content writing",
        "focus": {
            "en": "Start with SEO content writing only: one niche, search-intent research, and three written samples before offering anything else.",
            "roman": "Sirf SEO content writing se shuru karein: ek niche, search-intent research, aur offer karne se pehle teen likhe samples.",
        },
        "skills": [
            "Search-intent research",
            "Keyword research",
            "Search-focused content structure",
            "Writing and editing",
            "Basic on-page SEO",
        ],
        "assignments": [
            "Research search intent for one target query",
            "Draft a keyword-mapped article outline",
            "Write and self-edit one 600-word article",
            "Apply basic on-page SEO to one page",
            "Publish one portfolio article",
        ],
        "portfolio": [
            "One published portfolio article",
            "One keyword and outline brief",
            "One before/after edited draft",
        ],
        "milestones": {
            "en": ["Write three SEO content samples", "Publish a one-service writing offer", "Complete one paid or trial article with written feedback"],
            "roman": ["Teen SEO content samples likhein", "Ek service writing offer publish karein", "Ek paid ya trial article likha feedback ke saath mukammal karein"],
        },
    },
    "social_media": {
        "label": "social media management",
        "focus": {
            "en": "Start with social media management only: one niche, a content plan, and three scheduled samples before offering anything else.",
            "roman": "Sirf social media management se shuru karein: ek niche, content plan, aur offer karne se pehle teen scheduled samples.",
        },
        "skills": [
            "Content planning",
            "Platform-specific formats",
            "Caption writing",
            "Scheduling",
            "Basic analytics",
        ],
        "assignments": [
            "Build a one-week content plan for one niche",
            "Create three platform-specific post formats",
            "Write captions and schedule one week of posts",
            "Record basic reach and engagement metrics",
            "Publish one portfolio campaign summary",
        ],
        "portfolio": [
            "One portfolio campaign",
            "One content calendar",
            "One analytics summary",
        ],
        "milestones": {
            "en": ["Run one two-week content campaign", "Publish a one-service management offer", "Complete one paid or trial week with written feedback"],
            "roman": ["Do haftay ka ek content campaign chalayein", "Ek service management offer publish karein", "Ek paid ya trial hafta likha feedback ke saath mukammal karein"],
        },
    },
}


def _infer_initial_service(
    assessment: dict[str, Any] | None, title: str
) -> tuple[str, str, str]:
    """Pick one initial service from the title or the student's own wording.

    Returns (service_key, basis_en, basis_roman). The default is a temporary,
    clearly disclosed choice the student can confirm or change.
    """
    low = title.lower()
    if any(k in low for k in ("social", "audience", "monetization")):
        return "social_media", "selected from the career title", "career title se muntakhib"
    if any(k in low for k in ("seo", "content writing", "writing")):
        return "seo_content", "selected from the career title", "career title se muntakhib"

    answers = (assessment or {}).get("answers") or {}
    evidence_text = " ".join(
        str(text_response(answers, qid) or "")
        for qid in ("Q01", "Q02", "Q07", "Q08", "Q12", "Q20", "Q27")
    ).lower()
    seo_hits = sum(
        token in evidence_text
        for token in ("seo", "keyword", "article", "blog", "writing", "content writing")
    )
    social_hits = sum(
        token in evidence_text
        for token in ("social media", "instagram", "facebook", "posting", "reels", "caption", "audience")
    )
    if social_hits > seo_hits:
        return (
            "social_media",
            "inferred from wording in your answers; confirm or change it",
            "aap ke jawabon ki wording se andaza; confirm ya badal sakte hain",
        )
    if seo_hits > 0:
        return (
            "seo_content",
            "inferred from wording in your answers; confirm or change it",
            "aap ke jawabon ki wording se andaza; confirm ya badal sakte hain",
        )
    return (
        "seo_content",
        "temporary default because no service was stated; confirm or change it",
        "waqti default kyunke koi service bayan nahi hui; confirm ya badal sakte hain",
    )


def _career_service_profile(
    title: str, lang: str, assessment: dict[str, Any] | None = None
) -> dict[str, Any]:
    """Career-specific service focus, milestones, platform limits, readiness."""
    low = title.lower()
    selected_service = ""
    selected_basis = ""
    if any(k in low for k in ("freelanc", "solo", "fiverr", "upwork", "service specialist")):
        service_key, basis_en, basis_roman = _infer_initial_service(assessment, title)
        plan = _SERVICE_PLANS[service_key]
        service = _pick(lang, plan["focus"]["en"], plan["focus"]["roman"])
        milestones = _pick(lang, plan["milestones"]["en"], plan["milestones"]["roman"])
        return {
            "service_focus": service,
            "service_selected": plan["label"],
            "service_selection_basis": _pick(lang, basis_en, basis_roman),
            "milestones": [_device_tag(title, str(item), lang) for item in milestones],
            "platform_note": _pick(
                lang,
                "Fiverr/Upwork provide a marketplace profile and buyer messaging. They do not guarantee mentorship, accountability, clients, or international earnings.",
                "Fiverr/Upwork sirf marketplace profile aur buyer messaging dete hain. Woh mentorship, accountability, clients ya international earning guarantee nahi karte.",
            ),
        }
    elif any(k in low for k in ("automation", "ai ", "lead-system", "systems", "implementer")):
        service = _pick(
            lang,
            "Build one small automation service: capture a lead, trigger a follow-up, and record the result in a simple dashboard.",
            "Ek chhoti automation service banayein: lead capture, follow-up trigger, aur result ek simple dashboard mein record karein.",
        )
        milestones = _pick(
            lang,
            ["Build a simple lead-capture form", "Connect one follow-up automation demo", "Record a short walkthrough of the workflow"],
            ["Ek simple lead-capture form banayein", "Ek follow-up automation demo connect karein", "Workflow ka chhota walkthrough record karein"],
        )
        platform = _pick(
            lang,
            "Tool access and pricing change by vendor; confirm current plans before promising a client workflow.",
            "Tools ka access aur pricing vendor ke hisaab se badalte hain; client ko workflow promise karne se pehle current plan confirm karein.",
        )
    elif any(k in low for k in ("seo", "content writing", "copywriting", "writer")):
        plan = _SERVICE_PLANS["seo_content"]
        service = _pick(lang, plan["focus"]["en"], plan["focus"]["roman"])
        milestones = _pick(lang, plan["milestones"]["en"], plan["milestones"]["roman"])
        platform = _pick(
            lang,
            "Search and content tools change; confirm current access and fees before promising a client workflow.",
            "Search aur content tools badalte rehte hain; client ko workflow promise karne se pehle current access aur fees confirm karein.",
        )
        selected_service = plan["label"]
        selected_basis = _pick(lang, "selected from the career title", "career title se muntakhib")
    elif any(k in low for k in ("audience", "monetization", "content", "social media", "digital marketing")):
        plan = _SERVICE_PLANS["social_media"]
        service = _pick(lang, plan["focus"]["en"], plan["focus"]["roman"])
        milestones = _pick(lang, plan["milestones"]["en"], plan["milestones"]["roman"])
        platform = _pick(
            lang,
            "Platform reach and monetisation rules change; no audience growth or payout is guaranteed.",
            "Platform reach aur monetisation rules badalte hain; audience growth ya payout guarantee nahi.",
        )
        selected_service = plan["label"]
        selected_basis = _pick(lang, "selected from the career title", "career title se muntakhib")
    elif any(k in low for k in ("video", "reel", "short-form", "short form")):
        service = "Offer one short-form video service: video scripts and content hooks, a publishing calendar, and audience engagement review for one niche."
        milestones = _pick(
            lang,
            ["Write three video scripts or content hooks", "Create a publishing calendar for one niche", "Review audience engagement and revise one sample"],
            ["Teen video scripts ya content hooks likhein", "Ek niche ke liye publishing calendar banayein", "Audience engagement review kar ke ek sample revise karein"],
        )
        platform = _pick(
            lang,
            "Video tools change often; confirm current access and cost before promising output.",
            "Video tools badalte rehte hain; output promise karne se pehle current access aur cost confirm karein.",
        )
        selected_service = "short-form video content planning"
        selected_basis = _pick(lang, "selected from the career title", "career title se muntakhib")
    elif any(k in low for k in ("brand", "positioning", "funnel")):
        service = _pick(
            lang,
            "Offer a positioning and journey audit: one clear statement, one customer journey map, and one before/after example.",
            "Positioning aur journey audit offer karein: ek wazeh statement, ek customer journey map, aur ek before/after example.",
        )
        milestones = _pick(
            lang,
            ["Draft a sample positioning statement", "Map a simple customer journey", "Produce a before/after brand or funnel audit"],
            ["Sample positioning statement likhein", "Simple customer journey map banayein", "Before/after brand ya funnel audit banayein"],
        )
        platform = _pick(
            lang,
            "This is a consulting role description, not a verified employer or income promise.",
            "Yeh consulting role ki tafseel hai, kisi verified employer ya income promise ki nahi.",
        )
    elif any(k in low for k in ("closing", "sales", "outreach", "acquisition", "account")):
        service = _pick(
            lang,
            "Offer a discovery-and-follow-up service: one call script, one objection guide, and a logged follow-up sheet.",
            "Discovery-and-follow-up service offer karein: ek call script, ek objection guide, aur logged follow-up sheet.",
        )
        milestones = _pick(
            lang,
            ["Write a discovery-call script", "Complete an objection-handling role-play", "Log five mock follow-ups with outcomes"],
            ["Discovery-call script likhein", "Objection-handling role-play mukammal karein", "Paanch mock follow-ups outcomes ke saath log karein"],
        )
        platform = _pick(
            lang,
            "Commission or retainer depends on the client and offer; no earnings are guaranteed.",
            "Commission ya retainer client aur offer par depend karta hai; koi earning guarantee nahi.",
        )
    elif any(k in low for k in ("design", "video", "creative")):
        service = _pick(
            lang,
            "Offer one visual service: three samples in one style, one short reel or post set, and a simple revision process.",
            "Ek visual service offer karein: ek style mein teen samples, ek chhota reel ya post set, aur simple revision process.",
        )
        milestones = _pick(
            lang,
            ["Produce three samples in one visual style", "Complete one short reel or post set", "Run one revision round and save the before/after"],
            ["Ek visual style mein teen samples banayein", "Ek chhota reel ya post set mukammal karein", "Ek revision round karke before/after save karein"],
        )
        platform = _pick(
            lang,
            "Heavy editing software may need a laptop; confirm the tool runs on your current device.",
            "Bhari editing software ke liye laptop chahiye ho sakta hai; confirm karein ke tool aap ke mojooda device par chalta hai.",
        )
    elif any(k in low for k in ("e-commerce", "wordpress", "operations", "coordinator")):
        service = _pick(
            lang,
            "Offer one store-operations service: product uploads, a simple order tracker, and a weekly checklist.",
            "Ek store-operations service offer karein: product uploads, simple order tracker, aur weekly checklist.",
        )
        milestones = _pick(
            lang,
            ["Upload a sample product set to a demo store", "Build a simple order-tracking sheet", "Complete one week of checklist updates"],
            ["Demo store par sample product set upload karein", "Simple order-tracking sheet banayein", "Ek hafta checklist updates mukammal karein"],
        )
        platform = _pick(
            lang,
            "Store tools and payment rules vary by platform; confirm access and fees first.",
            "Store tools aur payment rules platform ke hisaab se badalte hain; pehle access aur fees confirm karein.",
        )
    elif any(k in low for k in ("teaching", "support", "community", "counsel")):
        service = _pick(
            lang,
            "Offer one guided-support service: a short session plan, one practice worksheet, and a feedback log.",
            "Ek guided-support service offer karein: chhota session plan, ek practice worksheet, aur feedback log.",
        )
        milestones = _pick(
            lang,
            ["Write one 30-minute session plan", "Create one practice worksheet", "Run one mock session and record feedback"],
            ["Ek 30-minute session plan likhein", "Ek practice worksheet banayein", "Ek mock session chala kar feedback record karein"],
        )
        platform = _pick(
            lang,
            "This is a service description, not a verified employer or income promise.",
            "Yeh service ki tafseel hai, kisi verified employer ya income promise ki nahi.",
        )
    else:
        service = _pick(
            lang,
            "Choose one narrow service inside this field and build three proof samples before offering it.",
            "Is field ke andar ek narrow service chunein aur offer karne se pehle teen proof samples banayein.",
        )
        milestones = _pick(
            lang,
            ["Choose one service and produce three samples", "Get written feedback on one sample", "Publish one improved sample as proof"],
            ["Ek service chunein aur teen samples banayein", "Ek sample par likha feedback lein", "Ek behtar sample proof ke tor par publish karein"],
        )
        platform = _pick(
            lang,
            "This is a role description, not a verified employer or income promise.",
            "Yeh role ki tafseel hai, kisi verified employer ya income promise ki nahi.",
        )
    return {
        "service_focus": service,
        "service_selected": selected_service,
        "service_selection_basis": selected_basis,
        "milestones": [_device_tag(title, str(item), lang) for item in milestones],
        "platform_note": platform,
    }


def _soften_claim(text: str) -> str:
    if not text:
        return text
    replacements = (
        (r"Provides clear milestones, mentorship accountability, and direct international earning\.?",
         "A marketplace profile can connect you with buyers; mentorship, accountability, and international earnings are not guaranteed."),
        (r"works seamlessly even on mobile", "can be done on a phone if the workflow is chosen for it"),
        (r"your strongest bridge for your wiring", "an interest-based direction to test"),
        (r"your natural EI wiring and conventional expectations", "a possible mismatch between your self-reported interests and the environment"),
        (r"\bwiring\b", "answer pattern (self-reported)"),
        (r"Aapki guftagu, insani samajh aur logon ka aetamad jeetne ki qudrat se 100% match karta hai\.?",
         "Aap ke jawabon mein logon ka share aur unka aetamad jeetne ka zikr hai; yeh interest-based alignment hai, koi guaranteed match ya probability nahi."),
        (r"Big-picture soch aur complete marketing funnel banane ki salahiyat ko ujaagar karta hai\.?",
         "Aap ke jawabon mein wider marketing funnel ko samajhne ki dilchaspi nazar aati hai; yeh capability ka saboot nahi, sirf interest ka ishara hai."),
        (r"Big-picture soch aur complete marketing funnel banane ki salahiyat ko ujaagar karte hain\.?",
         "Aap ke jawabon mein wider marketing funnel ko samajhne ki dilchaspi nazar aati hai; yeh capability ka saboot nahi, sirf interest ka ishara hai."),
        (r"Wazeh milestones, mentor ki nigrani aur direct international clients se kamai ka saaf raasta\.?",
         "Freelance marketplaces potential buyers tak access de sakte hain; mentorship, accountability, clients aur international earning guaranteed nahi. Woh alag arrangement aur asal service quality par depend karte hain."),
    )
    for pattern, replacement in replacements:
        text = re.sub(pattern, replacement, text, flags=re.IGNORECASE)
    return text


def _career_dimensions(item: dict[str, Any]) -> list[str]:
    def scan(text: str) -> list[str]:
        low = text.lower()
        found: list[str] = []
        for words, dim in _CAREER_DIMENSION_HINTS:
            if any(word in low for word in words) and dim not in found:
                found.append(dim)
        return found

    title_dims = scan(str(item.get("title") or ""))
    if len(title_dims) >= 2:
        return title_dims
    body = " ".join(
        str(item.get(key) or "")
        for key in ("whyFitsEn", "priceTagEn", "outperformEn")
    )
    body_dims = scan(body)
    merged = title_dims + [d for d in body_dims if d not in title_dims]
    return merged or ["Enterprising"]


_ACTIVITY_SIGNAL = re.compile(
    r"(banaya|banai|design|poster|calendar|campaign|project|client|deliver|created|built|managed|practice|tutorial|posts?|reel|event|society|shop)",
    re.IGNORECASE,
)

_SKILL_HINT_MAP: dict[str, list[str]] = {
    "content planning": ["content plan", "calendar", "planning", "campaign"],
    "platform-specific formats": ["instagram", "facebook", "post", "reel", "poster", "format", "platform"],
    "caption writing": ["caption", "copy", "likhna", "writing"],
    "scheduling": ["schedule", "posting"],
    "basic analytics": ["analytics", "engagement", "metric", "attendance"],
    "search-intent research": ["search intent", "search-intent", "intent", "keyword research"],
    "keyword research": ["keyword"],
    "search-focused content structure": ["outline", "structure", "article", "heading"],
    "writing and editing": ["write", "writing", "likh", "article", "edit"],
    "basic on-page seo": ["on-page", "seo", "meta"],
    "paid ads setup & tracking": ["ad", "campaign", "tracking", "pixel"],
    "landing page conversion basics": ["landing", "conversion", "page"],
    "analytics & attribution": ["analytics", "attribution", "report", "metric"],
    "visual/brand fundamentals": ["brand", "design", "canva", "visual"],
    "portfolio samples": ["poster", "sample", "portfolio", "post", "reel"],
    "client brief interpretation": ["client", "brief", "feedback"],
    "discovery call structure": ["call", "discovery", "script"],
    "offer/objection handling": ["objection", "offer", "pitch"],
    "crm & follow-up discipline": ["follow", "crm", "log", "lead"],
    "tool/workflow setup": ["tool", "workflow", "automation", "setup"],
    "basic troubleshooting": ["troubleshoot", "fix", "error"],
    "documented handover": ["document", "handover", "write"],
    "core service skill": ["project", "practice", "task", "work"],
    "client communication": ["client", "customer", "communicat", "feedback"],
    "portfolio proof": ["sample", "portfolio", "poster", "project", "created", "banaya"],
}


def _skill_hints(skill: str) -> list[str]:
    return _SKILL_HINT_MAP.get(skill.lower(), [w for w in re.findall(r"[a-z]+", skill.lower()) if len(w) > 3])


def _capability_score_from_evidence(assessment: dict[str, Any] | None) -> tuple[int, list[str]]:
    """Score the capability (S) from practical activity evidence only.

    Signals are project/task/delivery markers found in open-ended answers
    (Q02/Q08/Q12/Q16/Q20/Q22/Q27). If no such evidence exists, the capability
    score is 0 and the dimension is reported as unverified rather than being
    borrowed from the interest signals.
    """
    answers = (assessment or {}).get("answers") or {}
    signal = re.compile(
        r"(banaya|banai|design|poster|calendar|campaign|project|client|deliver|created|built|managed|practice|tutorial|posts?|reel|event|society|shop)",
        re.IGNORECASE,
    )
    hits: list[str] = []
    for qid in ("Q02", "Q08", "Q12", "Q16", "Q20", "Q22", "Q27"):
        text = text_response(answers, qid)
        if text and signal.search(text):
            hits.append(qid)
    if not hits:
        return 0, []
    if len(hits) >= 3:
        return 20, hits
    return {1: 8, 2: 14}[len(hits)], hits


def _career_fit_breakdown(
    dossier: dict[str, Any],
    deal_id: str,
    item: dict[str, Any],
    lang: str = "en",
    assessment: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Independent, explainable per-career score (not a shared deal score).

    Weights: interest 25, capability 20, constraints 20, skill access 15,
    future 10; the total is scaled to 100.

    Naming caveats required by the audit:
    - S is a capability proxy derived only from practical activity evidence
      (project / task / delivery signals), not from interest signals; it is
      NOT demonstrated ability or a skill test.
    - M is a *catalogue alignment* prior from the curated catalogue; it is
      displayed for context only and is NOT used in the ranking total.
    """
    riasec = (dossier.get("riasecProfile") or {}).get("scores") or {}
    def s(k: str) -> float:
        return float(riasec.get(k, 40) or 40)

    title = str(item.get("title") or "")
    low = title.lower()
    dims = _career_dimensions(item)
    dim = dims[0]
    second = dims[1] if len(dims) > 1 else None
    locks = dossier.get("hardConflictConstraints") or {}
    rp = locks.get("resourceProfile") or dossier.get("resourceProfile") or {}
    mobile_only = rp.get("primary_device") == "smartphone" and rp.get("laptop_access") is False
    pc_heavy = any(marker in low for marker in _PC_HEAVY_MARKERS)

    # Interest uses RIASEC signals only; secondary falls back to the same
    # primary signal (never to a deal score).
    secondary_score = s(second) if second else s(dim)
    interest_norm = 0.65 * s(dim) + 0.35 * secondary_score
    interest = max(0, min(25, round(25 * interest_norm / 100)))

    # Capability (S) is computed from practical activity evidence only
    # (project/task/delivery signals in the answers), so it does not double
    # count the interest signals.
    capability_alignment, capability_evidence = _capability_score_from_evidence(assessment)

    constraints = 18
    if mobile_only and pc_heavy:
        constraints -= 7
    if mobile_only:
        constraints -= 2
    if rp.get("daily_available_hours") is None:
        constraints -= 2
    if rp.get("internet_available") is False:
        constraints -= 3
    constraints = max(6, min(20, constraints))

    # Access is scored by the *task/device pair*: a phone-only profile doing a
    # PC-heavy career scores lowest (6), phone-only on a compatible career 11,
    # shared laptop (12), confirmed laptop/PC (14), and unknown 9 (unknown is
    # not "unavailable").
    if mobile_only and pc_heavy:
        skill_access = 6
    elif mobile_only:
        skill_access = 11
    elif rp.get("laptop_access") is True and str(rp.get("laptop_access_type") or "").lower() == "shared":
        skill_access = 12
    elif rp.get("laptop_access") is True:
        skill_access = 14
    else:
        skill_access = 9

    try:
        market_prior = int(str(item.get("match") or "0").replace("%", "").strip())
    except ValueError:
        market_prior = 0
    # Curated catalogue prior only (not live market data). Kept for display
    # context; it is NOT used in the ranking total.
    catalogue_alignment = max(2, min(10, round((market_prior or 80) / 10))) if market_prior else 8
    if "ai " in f"{low} " or low.startswith("ai"):
        future = 9
    elif any(k in low for k in ("video", "wordpress", "game", "3d")):
        future = 7
    else:
        future = 8
    # Ranked total uses interest + capability + constraints + access + future
    # (max 90), scaled to 100. The catalogue prior is excluded.
    raw_total = interest + capability_alignment + constraints + skill_access + future
    total = max(20, min(96, round(raw_total * 100 / 90)))

    topic_ids: list[str] = []
    for markers, ids in _CAREER_EVIDENCE_BY_MARKER:
        if any(marker in low for marker in markers):
            topic_ids.extend(ids)
    for dimension in dims:
        topic_ids.extend(_CAREER_EVIDENCE_BY_DIMENSION.get(dimension, ()))
    topic_ids = list(dict.fromkeys(topic_ids))

    answer_status = dossier.get("answerStatus") or {}

    def _status(qid: str) -> str:
        row = answer_status.get(qid) if isinstance(answer_status, dict) else None
        return str(row.get("answer_status") or "missing") if isinstance(row, dict) else "missing"

    supporting = [qid for qid in topic_ids if _status(qid) == "answered"]
    missing = [qid for qid in topic_ids if _status(qid) != "answered"]

    required_context: list[str] = []
    if pc_heavy:
        required_context.append("Q24")
    if any(marker in low for marker in ("freelanc", "solo", "entrepreneur", "independent")):
        required_context.extend(("Q13", "Q26"))
    for qid in required_context:
        if _status(qid) != "answered" and qid not in missing:
            missing.append(qid)

    contradictory: list[str] = []
    if mobile_only and pc_heavy and _status("Q24") == "answered":
        contradictory.append("Q24")
    if (
        locks.get("ruleA_lowDiscipline")
        and any(marker in low for marker in ("freelanc", "solo", "entrepreneur", "outreach", "independent"))
        and _status("Q13") == "answered"
    ):
        contradictory.append("Q13")
    if rp.get("internet_available") is False and _status("Q24") == "answered" and "Q24" not in contradictory:
        contradictory.append("Q24")

    confidence = "low" if not supporting else "medium"
    return {
        "total": total,
        "breakdown": {
            "interest": interest,
            "strengths": capability_alignment,
            "constraints": constraints,
            "skill_access": skill_access,
            "market": catalogue_alignment,
            "future": future,
        },
        "evidence_ids": supporting[:5],
        "evidence_supporting": supporting[:5],
        "evidence_contradictory": contradictory[:3],
        "evidence_missing": missing[:4],
        "evidence_notes": _evidence_notes(supporting[:5], contradictory[:3], missing[:4], lang),
        "confidence": confidence,
        "dimension": f"{dim}{(' + ' + second) if second else ''} interest; capability from practical activity evidence",
        "capability_evidence": capability_evidence,
        "basis": (
            f"{dim}{(' + ' + second) if second else ''} interest blended with secondary RIASEC signals; "
            f"resource fit and constraints applied; capability (S) is computed from practical activity evidence "
            f"(not a skill test); the catalogue prior ({market_prior or 'n/a'}%) is shown for context only "
            "and is not used in ranking."
        ),
    }


def _top_careers_for_dossier(
    dossier: dict[str, Any],
    lang: str,
    assessment: dict[str, Any] | None = None,
) -> list[dict[str, Any]]:
    best = select_best_deals(dossier)
    primary = best.get("primary") or {}
    secondary = best.get("secondary")
    locks = dossier.get("hardConflictConstraints") or {}
    mobile_only = bool(locks.get("ruleC_mobileOnlyFilter"))
    table = _deal_careers(mobile_only)

    primary_id = str(primary.get("dealId") or "FREELANCING_LAUNCH")
    secondary_id = str((secondary or {}).get("dealId") or "DIGITAL_GROWTH")

    # Score every career independently, grouped by career family.
    by_family: dict[str, list[dict[str, Any]]] = {}
    seen: set[str] = set()
    for deal_id, items in table.items():
        family_items: list[dict[str, Any]] = []
        for raw in items:
            item = dict(raw)
            title = str(item.get("title") or "").strip()
            if not title or title.lower() in seen:
                continue
            seen.add(title.lower())
            fit = _career_fit_breakdown(dossier, deal_id, item, lang, assessment)
            item["match"] = f"{fit['total']}%"
            item["score_breakdown"] = fit["breakdown"]
            item["evidence_ids"] = fit["evidence_ids"]
            item["evidence_supporting"] = fit["evidence_supporting"]
            item["evidence_contradictory"] = fit["evidence_contradictory"]
            item["evidence_missing"] = fit["evidence_missing"]
            item["evidence_notes"] = fit["evidence_notes"]
            item["confidence"] = fit["confidence"]
            item["score_basis"] = fit["basis"]
            item["market_note"] = "Catalogue-alignment prior only; not live or dated market opportunity data."
            item["service_profile"] = _career_service_profile(title, lang)
            item["_score"] = fit["total"]
            item["_deal"] = deal_id
            family_items.append(item)
        family_items.sort(key=lambda x: (-int(x.get("_score") or 0), str(x.get("title") or "")))
        if family_items:
            by_family[deal_id] = family_items

    if not by_family:
        return []

    # Career-family diversity: ordered families by their best career score,
    # then round-robin so the top 5 are not all near-duplicates from one
    # growth/sales cluster.
    family_order = sorted(
        by_family.keys(),
        key=lambda d: -max(int(x.get("_score") or 0) for x in by_family[d]),
    )

    combined: list[dict[str, Any]] = []
    while len(combined) < 5:
        progressed = False
        for did in family_order:
            bucket = by_family.get(did) or []
            if not bucket:
                continue
            combined.append(bucket.pop(0))
            progressed = True
            if len(combined) >= 5:
                break
        if not progressed:
            break

    combined.sort(key=lambda x: (-int(x.get("_score") or 0), str(x.get("title") or "")))
    for item in combined:
        item.pop("_score", None)
        item.pop("_deal", None)
    return combined[:5]


def _caution_reason(title: str, lang: str, mobile_only: bool) -> tuple[str, str]:
    low = title.lower()
    if any(k in low for k in ("solo", "freelanc")):
        return (
            _pick(lang,
                "Q13/Q07: you reported that momentum can fade without deadlines or supervision, and unstructured solo work has no external routine.",
                "Q13/Q07: aap ne bataya ke deadline ya nigrani ke baghair momentum gir sakta hai, aur bina structure wale solo kaam mein koi bahari routine nahi hoti."),
            _pick(lang,
                "Less suitable now; test it only with a weekly routine, mentor check-ins, and one defined offer.",
                "Abhi kam munasib; sirf weekly routine, mentor check-in aur ek wazeh offer ke saath test karein."),
        )
    if "content" in low or "independent content" in low:
        if mobile_only:
            return (
                _pick(lang,
                    "Mobile-compatible content workflows exist, so the phone is not the blocker. The current caution is an unconfirmed publishing routine and monetisation route.",
                    "Mobile-compatible content workflows maujood hain, is liye phone rukawat nahi. Asal caution publishing routine aur monetisation route ka confirm na hona hai."),
                _pick(lang,
                    "Less suitable right now; viable with a fixed weekly publishing schedule and one chosen monetisation route.",
                    "Abhi kam munasib; fixed weekly publishing schedule aur ek chuni hui monetisation route ke saath mumkin."),
            )
        return (
            _pick(lang,
                "Open-ended creative work can sprawl without a set publishing cadence and a clear buyer.",
                "Bina fixed publishing cadence aur wazeh buyer ke open-ended creative kaam bikharta hai."),
            _pick(lang,
                "Viable after a fixed schedule and one clear audience offer are working.",
                "Fixed schedule aur ek wazeh audience offer chalne ke baad mumkin."),
        )
    if any(k in low for k in ("research", "academic")):
        return (
            _pick(lang,
                "Self-directed research can be a valid field, but unstructured research delays paid feedback and needs external review; that timing is the issue for your current income timeline, not the profession itself.",
                "Self-directed research apni jagah theek field hai, magar unstructured research paid feedback der se deta hai aur external review maangta hai; masla is ki timing hai, profession khud nahi."),
            _pick(lang,
                "Viable when it has a defined brief, a weekly review, and a parallel paid skill while your income timeline is still tight.",
                "Jab defined brief, weekly review aur parallel paid skill ho to mumkin, khaas tor par jab income timeline tight ho."),
        )
    if any(k in low for k in ("degree", "theory")):
        return (
            _pick(lang,
                "Q21: a long theory-only degree has a high time/money cost and a delayed payoff while income is needed sooner.",
                "Q21: lambi theory-only degree ka waqt/paisa zyada aur faida der se, jabke income jaldi chahiye."),
            _pick(lang,
                "Less suitable now; choose it only for genuine interest with a parallel practical skill and clear finances.",
                "Abhi kam munasib; sirf asli dilchaspi, saath practical skill aur wazeh finances ke saath chunein."),
        )
    if any(k in low for k in ("software", "pc", "3d", "game", "animation", "dev")):
        if mobile_only:
            return (
                _pick(lang,
                    "Q24: you reported smartphone-only access and no confirmed laptop/PC, while these tools often need a desktop-class machine.",
                    "Q24: aap ne smartphone-only access bataya aur laptop/PC confirm nahi, jabke yeh tools aksar desktop-class machine maangte hain."),
                _pick(lang,
                    "Less suitable until reliable laptop/PC access and practice time are confirmed.",
                    "Jab tak reliable laptop/PC access aur practice time confirm na ho, kam munasib."),
            )
        return (
            _pick(lang,
                "This route needs sustained tool practice and proof samples before it pays.",
                "Is route mein paid hone se pehle musalsal tool practice aur proof samples chahiye."),
            _pick(lang,
                "Viable after a foundation in one smaller digital skill and confirmed tool access.",
                "Ek chhoti digital skill ki buniyad aur confirmed tool access ke baad mumkin."),
        )
    if any(k in low for k in ("startup", "speculative")):
        return (
            _pick(lang,
                "Q21/Q22: high uncertainty before a stable income base exists.",
                "Q21/Q22: stable income base se pehle zyada uncertainty."),
            _pick(lang,
                "Less suitable now; viable after a validated offer and some runway.",
                "Abhi kam munasib; validated offer aur kuch runway ke baad mumkin."),
        )
    if "internship" in low:
        return (
            _pick(lang,
                "Unpaid work does not solve the immediate income need shown in Q21.",
                "Unpaid kaam Q21 mein zahir fori income zaroorat hal nahi karta."),
            _pick(lang,
                "Less suitable unless it clearly builds a paid skill bridge.",
                "Kam munasib jab tak woh paid skill bridge wazeh tor par na banaye."),
        )
    if "copy-paste" in low or "low-margin" in low:
        return (
            _pick(lang,
                "High effort, low learning, and easy to replace; it does not build a durable skill asset.",
                "Zyada mehnat, kam seekh, aur asaani se replace; durable skill asset nahi banti."),
            _pick(lang,
                "Less suitable as a strategy; only a short stopgap while a real skill is built.",
                "Strategy ke tor par kam munasib; sirf chhota stopgap jab tak asli skill bane."),
        )
    return (
        _pick(lang,
            "This conflicts with a stated constraint (device, time, energy, or boundary) and would drain consistency before results appear.",
            "Yeh batayi gayi constraint (device, waqt, energy, ya hadd) se takrata hai aur natija aane se pehle consistency khatam karega."),
        _pick(lang,
            "Less suitable under current conditions; revisit when the required tool, time, and support are confirmed.",
            "Mojooda halaat mein kam munasib; jab zaroori tool, waqt aur support confirm hon to dobara dekhain."),
    )


def _caution_careers_for_dossier(dossier: dict[str, Any], lang: str) -> list[dict[str, str]]:
    locks = dossier.get("hardConflictConstraints") or {}
    mobile_only = bool(locks.get("ruleC_mobileOnlyFilter"))
    avoid = list(locks.get("blockedCareerCategories") or [])
    items: list[dict[str, str]] = []
    seen_titles: set[str] = set()
    seen_token_sets: list[set[str]] = []
    # from blocked categories
    for a in avoid[:3]:
        key = _norm_title(a)
        if key in seen_titles or _near_duplicate_title(a, seen_token_sets):
            continue
        seen_titles.add(key)
        why, when = _caution_reason(str(a), lang, mobile_only)
        items.append({
            "career_title": str(a),
            "why_not_now": why,
            "when_viable": when,
        })
    # specific defaults to reach 5
    defaults = [
        ("Unstructured solo freelancing with no routine", "solo"),
        ("Long theory-only degree chosen under pressure", "degree"),
        ("Random course-hopping without a single offer", "course"),
        ("PC-heavy 3D/game/advanced dev track on mobile-only setup", "pc"),
        ("Low-margin copy-paste gig work", "copy-paste"),
    ]
    if lang != "en":
        defaults = [
            ("Bina routine ke solo freelancing", "solo"),
            ("Sirf dabao mein li gayi theory degree", "degree"),
            ("Bina offer ke random course-hopping", "course"),
            ("Mobile-only setup par PC-heavy 3D/game/dev track", "pc"),
            ("Low-margin copy-paste gigs", "copy-paste"),
        ]
    for t, kind in defaults:
        if len(items) >= 5:
            break
        key = _norm_title(t)
        if key in seen_titles or _near_duplicate_title(t, seen_token_sets):
            continue
        if kind == "solo" and any(
            ("freelanc" in str(x.get("career_title", "")).lower())
            or ("solo" in str(x.get("career_title", "")).lower())
            for x in items
        ):
            continue
        seen_titles.add(key)
        probe = t if kind != "course" else "random course-hopping without a single offer"
        why, when = _caution_reason(probe, lang, mobile_only)
        if kind == "course":
            why = _pick(lang,
                "Collecting courses without shipping one proof keeps confidence low and income at zero.",
                "Bina ek proof ship kiye courses jama karne se confidence kam aur income zero rehti hai.")
            when = _pick(lang,
                "Less suitable as a strategy; pick one track, complete one proof, then add skills.",
                "Strategy ke tor par kam munasib; ek track chunein, ek proof mukammal karein, phir skills barhayein.")
        items.append({"career_title": t, "why_not_now": why, "when_viable": when})
    return items[:5]


def _skill_gap_profile(
    assessment: dict[str, Any], dossier: dict[str, Any], career_title: str, lang: str
) -> dict[str, Any]:
    """Practical skill-gap model: required vs demonstrated vs self-reported vs unverified."""
    low = career_title.lower()
    service_key, service_basis_en, service_basis_roman = _infer_initial_service(
        assessment, career_title
    )
    service_plan = _SERVICE_PLANS[service_key]
    service_selected = ""
    service_selection_basis = ""
    use_service_plan = False

    def _select_service() -> None:
        nonlocal service_selected, service_selection_basis, use_service_plan
        use_service_plan = True
        service_selected = service_plan["label"]
        service_selection_basis = _pick(lang, service_basis_en, service_basis_roman)

    if any(k in low for k in ("performance", "paid ads")):
        required = ["Paid ads setup & tracking", "Landing page conversion basics", "Analytics & attribution"]
    elif any(k in low for k in ("social", "audience", "monetization", "digital marketing", "seo", "content")):
        _select_service()
        required = list(service_plan["skills"])
    elif any(k in low for k in ("brand", "design", "video", "creative")):
        required = ["Visual/brand fundamentals", "Portfolio samples", "Client brief interpretation"]
    elif any(k in low for k in ("closing", "sales", "account", "outreach", "acquisition")):
        required = ["Discovery call structure", "Offer/objection handling", "CRM & follow-up discipline"]
    elif any(k in low for k in ("automation", "ai ", "systems", "wordpress", "e-commerce")):
        required = ["Tool/workflow setup", "Basic troubleshooting", "Documented handover"]
    elif any(k in low for k in ("freelanc", "solo", "service specialist")):
        _select_service()
        required = list(service_plan["skills"])
    else:
        required = ["Core service skill", "Client communication", "Portfolio proof"]

    answers = assessment.get("answers") or {}
    background_info = text_response(answers, "Q01") or ""
    # Open-ended answer texts used for evidence classification (Q01 is
    # background information and is kept out of skill evidence).
    evidence_texts: dict[str, str] = {}
    for qid in ("Q02", "Q07", "Q08", "Q09", "Q12", "Q16", "Q17", "Q20", "Q22", "Q27"):
        text = text_response(answers, qid)
        if text:
            evidence_texts[qid] = text
    # QIDs whose answers describe concrete activity/project signals.
    activity_qids = {"Q08", "Q16", "Q20"}
    demonstrated: list[str] = []
    for qid in sorted(activity_qids):
        text = evidence_texts.get(qid, "")
        if text and _ACTIVITY_SIGNAL.search(text):
            demonstrated.append(f"{qid}: {text[:110]}")
    self_reported = text_response(answers, "Q07") or text_response(answers, "Q12") or ""
    # Classify every required skill against the evidence.
    skill_classification: list[dict[str, str]] = []
    unverified: list[str] = []
    for skill in required:
        status = "unverified"
        source = ""
        excerpt = ""
        for qid in sorted(activity_qids):
            text = evidence_texts.get(qid, "")
            if text and any(h in text.lower() for h in _skill_hints(skill)):
                status = "self-reported" if qid == "Q08" else "demonstrated (self-reported activity)"
                source = qid
                excerpt = text[:110]
                break
        if status == "unverified":
            for qid in sorted(evidence_texts):
                if qid in activity_qids:
                    continue
                if any(h in evidence_texts[qid].lower() for h in _skill_hints(skill)):
                    status = "self-reported"
                    source = qid
                    excerpt = evidence_texts[qid][:110]
                    break
        if status == "unverified":
            unverified.append(skill)
        skill_classification.append({
            "skill": skill,
            "status": status,
            "evidence_id": source,
            "evidence_excerpt": excerpt,
        })

    if any(k in low for k in ("performance", "paid ads")):
        assignments = [
            "Set up one mock ad campaign with a simple tracking sheet",
            "Write three ad variants for one offer",
            "Build a one-page results report from sample data",
        ]
    elif use_service_plan:
        assignments = list(service_plan["assignments"])
    elif any(k in low for k in ("brand", "design", "video", "creative")):
        assignments = [
            "Create one brand or style board",
            "Produce one short sample (post, reel, or 30s video)",
            "Redesign one existing post and note the changes",
        ]
    elif any(k in low for k in ("closing", "sales", "account", "outreach", "acquisition")):
        assignments = [
            "Write a short discovery-call script",
            "Role-play three common objections",
            "Follow up five mock leads and log the outcome",
        ]
    elif any(k in low for k in ("automation", "ai ", "systems", "wordpress", "e-commerce")):
        assignments = [
            "Automate one small repetitive task",
            "Document the workflow step by step",
            "Test one failure case and record the fix",
        ]
    else:
        assignments = [
            "Complete one guided practice task",
            "Ask a mentor for written feedback",
            "Publish the improved result as proof",
        ]

    portfolio_deliverables = (
        list(service_plan["portfolio"])
        if use_service_plan
        else [
            "Three sample outputs for this career",
            "One before/after case study with a short explanation",
            "One client-ready file with a clear file name and summary",
        ]
    )

    return {
        "service_selected": service_selected,
        "service_selection_basis": service_selection_basis,
        "required_skills": required,
        "demonstrated_skills": demonstrated,
        "self_reported_skills": self_reported,
        "background_info": ([f"Q01: {background_info[:110]}"] if background_info else []),
        "skill_classification": skill_classification,
        "unverified_skills": [f"{skill} — no practical proof captured yet" for skill in unverified],
        "priority_gaps": [f"{skill} (no direct proof captured)" for skill in unverified],
        "practice_assignments": [_device_tag(career_title, str(task), lang) for task in assignments],
        "portfolio_deliverables": portfolio_deliverables,
        "skill_gaps": [
            f"Build one portfolio-style proof for: {required[0]}",
            f"Practise a real client/task scenario for: {required[1] if len(required) > 1 else required[0]}",
            f"Track and review results for: {required[2] if len(required) > 2 else required[0]}",
        ],
        "priority_actions": _pick(
            lang,
            [
                "Week 1: finish one guided practice task and save the output as proof.",
                "Week 2: do one mock client conversation and ask for feedback.",
                "Week 3-4: publish/perform one small real task and record the result.",
            ],
            [
                "Hafta 1: ek guided practice task mukammal karke output ko proof bana kar save karein.",
                "Hafta 2: ek mock client conversation karein aur feedback lein.",
                "Hafta 3-4: ek chhota real task perform/publish karke result record karein.",
            ],
        ),
        "evidence_ids": [qid for qid in ("Q01", "Q07", "Q08", "Q12", "Q20")
                         if text_response(answers, qid)],
        "confidence": "medium" if demonstrated else "low",
        "note": "Skills are inferred only from your answers; practical proof is still required.",
    }


def build_full_report(
    assessment: dict[str, Any],
    dossier: dict[str, Any],
    lang: str,
    report: dict[str, Any] | None = None,
    deterministic: dict[str, Any] | None = None,
    personalize: bool = False,
) -> dict[str, Any]:
    """Build a FullCareerDiagnosticReport for one language ("en" / "roman")."""
    rep = report or {}

    meta = dossier.get("metaPrograms") or {}
    vak = dossier.get("vakSensoryChannel") or {}
    riasec = dossier.get("riasecProfile") or {}
    big = dossier.get("bigFiveAndGrit") or {}
    telemetry = dossier.get("behavioralTelemetry") or {}
    consistency = dossier.get("consistencyAudit") or {}
    locks = dossier.get("hardConflictConstraints") or {}
    tone = dossier.get("pakistaniToneAndConversion") or {}
    prematch = dossier.get("smartLearningPreMatch") or {}

    pre_lock = locks.get("ruleD_corePsychologicalBlock") or {}
    riasec_scores = riasec.get("scores") or {}
    top_code = str(riasec.get("topTwoCode") or "IA")
    secondary_pattern = "practical problem-solving"

    user_name = str(assessment.get("userName") or "Student").strip() or "Student"
    city = str(assessment.get("city") or "Pakistan").strip() or "Pakistan"
    first_name = user_name.split()[0] if user_name.split() else user_name

    daily_hours = _daily_hours_label(assessment, lang)
    device_label = str(assessment.get("device") or "").strip() or _device_label(assessment, dossier, lang)
    r1 = (rep.get("module1") or {}) if isinstance(rep, dict) else {}
    r2 = (rep.get("module2") or {}) if isinstance(rep, dict) else {}
    r3 = (rep.get("module3") or {}) if isinstance(rep, dict) else {}
    r4 = (rep.get("module4") or {}) if isinstance(rep, dict) else {}
    r5 = (rep.get("module5") or {}) if isinstance(rep, dict) else {}
    r6 = (rep.get("module6") or {}) if isinstance(rep, dict) else {}
    r7 = (rep.get("module7") or {}) if isinstance(rep, dict) else {}
    r8 = (rep.get("module8") or {}) if isinstance(rep, dict) else {}
    def _r(v, fallback):
        return str(v).strip() if isinstance(v, str) and str(v).strip() else fallback

    q01 = _get_excerpt(assessment, "Q01", _pick(lang, "your proudest personal milestone", "aapka woh lamha jis par aapko fakhr hua"))
    q03 = _get_excerpt(assessment, "Q03", _pick(lang, "your 5-year unconstrained vision", "aapka 5 saal ka khwab"))
    q08 = _get_excerpt(assessment, "Q08", _pick(lang, "learning a skill independently", "khud se koi hunar seekhna"))
    q12 = _get_excerpt(assessment, "Q12", _pick(lang, "work that energizes you naturally", "woh kaam jo baghair thakawat khushi deta hai"))
    q16 = _get_excerpt(assessment, "Q16", _pick(lang, "standing firm under pressure", "sakht dabao mein datay rehna"))
    q20 = _get_excerpt(assessment, "Q20", _pick(lang, "practical real-world execution", "aapka amli tajurba"))
    q25 = _get_excerpt(assessment, "Q25", str(pre_lock.get("rawFearSignal") or ""))
    q26 = _get_excerpt(assessment, "Q26", _pick(lang, "dignified halal growth", "izzat-dar aur mustahkam kamai"))
    q27 = _get_excerpt(assessment, "Q27", _pick(lang, "your real-life ground reality", "aapki zindagi ki asal haqeeqat"))

    top_careers = _top_careers_for_dossier(dossier, lang, assessment)
    caution_careers = _caution_careers_for_dossier(dossier, lang)

    def _career_row(index: int, c: dict[str, Any]) -> dict[str, Any]:
        title = str(c.get("title") or "")
        sp = _career_service_profile(title, lang, assessment)
        rp = locks.get("resourceProfile") or dossier.get("resourceProfile") or {}
        feasibility = _career_device_feasibility(title, list(sp["milestones"]), rp)
        why = _soften_claim(_pick(lang, c.get("whyFitsEn") or "", c.get("whyFitsRoman") or ""))
        ids = ", ".join((c.get("evidence_supporting") or [])[:3]) or "your answers"
        if not why or re.search(r"marketplace profile|not guaranteed|works seamlessly", why, re.IGNORECASE):
            why = _pick(
                lang,
                f"Interest fit only: your answers ({ids}) point toward this direction; skill readiness is not yet proven.",
                f"Sirf interest fit: aap ke jawab ({ids}) is direction ki taraf ishara karte hain; skill readiness abhi sabit nahi.",
            )
        return {
            "rank": index + 1,
            "career_title": title,
            "match_percentage": c.get("match") or "—",
            "alignment_score_label": "Career Direction Alignment (not a probability of success)",
            "why_it_fits_your_soul": why,
            "service_focus": sp["service_focus"],
            "service_selected": sp.get("service_selected") or "",
            "service_selection_basis": sp.get("service_selection_basis") or "",
            "platform_note": sp["platform_note"],
            "device_feasibility": _pick(lang, feasibility["status_en"], feasibility["status_roman"]),
            "device_feasibility_note": _pick(lang, feasibility["note_en"], feasibility["note_roman"]),
            "readiness": {
                "interest_fit": f"{c.get('match') or '—'} on page 3 (interest + context)",
                "skill_readiness": "not yet verified: no portfolio proof captured",
                "practical_feasibility": _pick(lang, feasibility["status_en"], feasibility["status_roman"]),
                "growth_potential": "developable with guided practice; not a guarantee",
            },
            "earning_timeline": _pick(
                lang,
                "Milestones only: portfolio proof, outreach conversations, a paid trial. "
                "Timing depends on effort and market response; no income is guaranteed.",
                "Sirf milestones: portfolio proof, outreach baat-cheet, paid trial. Waqt mehnat "
                "aur market response par depend karta hai; koi income guarantee nahi.",
            ),
            "earning_milestones": sp["milestones"],
            "pakistani_market_scope": _pick(lang, c.get("scopeEn") or "", c.get("scopeRoman") or ""),
            "market_note": "Catalogue-alignment prior only; not live or dated market opportunity data.",
            "score_breakdown": c.get("score_breakdown") or {},
            "evidence_ids": c.get("evidence_ids") or [],
            "evidence_supporting": c.get("evidence_supporting") or [],
            "evidence_contradictory": c.get("evidence_contradictory") or [],
            "evidence_missing": c.get("evidence_missing") or [],
            "evidence_notes": c.get("evidence_notes") or [],
            "confidence": c.get("confidence") or "medium",
            "score_basis": c.get("score_basis") or "",
        }

    career_rows = [_career_row(index, c) for index, c in enumerate(top_careers[:5])]

    recommended_courses = list(prematch.get("recommendedCourses") or [])
    rec_type = (
        "Full Deal"
        if prematch.get("recommendationType") == "Full_Deal"
        else "Single Individual Course"
    )
    primary_deal_name = str(prematch.get("primaryDealName") or "Smart Learning Track")

    enterprising = float(riasec_scores.get("Enterprising") or 0)
    social = float(riasec_scores.get("Social") or 0)
    core_drivers = [
        "Autonomy" if enterprising >= 60 else "Mastery",
        "Impact_Helping"
        if social >= 60
        else "Financial_Security"
        if locks.get("ruleB_urgentCashTwoPhaseRequired")
        else "Status_Recognition",
    ]

    conscientiousness = str(big.get("conscientiousness") or "Moderate")
    if locks.get("ruleA_lowDiscipline"):
        industriousness = _pick(
            lang,
            f"High creative/goal drive (Industriousness) when interested, paired with low "
            f"tolerance for rigid repetitive routines (Orderliness: {conscientiousness}). "
            "You don't lack work ethic — you shut down under boring, unmonitored repetition.",
            f"Aap mein kaam ka jazba (Industriousness) maujood hai jab maqsad wazeh ho, lekin "
            f"sakht aur boring routine (Orderliness: {conscientiousness}) se aapka dil jaldi "
            "uchat ho jata hai. Aap sust nahi hain — aapko sirf nigrani aur clear milestones "
            "wale system ki zaroorat hai.",
        )
    else:
        industriousness = _pick(
            lang,
            f"Balanced Industriousness and Orderliness ({conscientiousness} Conscientiousness). "
            "Once you understand the rules and expected outcome, you execute steadily without "
            "needing constant external nagging.",
            f"Aapki Industriousness aur Orderliness ({conscientiousness}) mein acha tawazun hai. "
            "Jab aapke saamne saaf plan aur usool hon to aap musalsal mehnat se kaam mukammal "
            "kar lete hain.",
        )

    vak_primary = str(vak.get("primary") or "Visual")
    energy_audit = _pick(
        lang,
        f"Recharges you: {vak_primary.replace('_', ' ')} creation, solving meaningful problems "
        f"({q12}), and visible progress. Drains you: passive memorization, unclear expectations, "
        "and environment friction.",
        f"Energy badhata hai: {vak_primary.replace('_', ' ')} andaaz mein kaam, apni pasand ke "
        f"masail hal karna ({q12}), aur nazar aanay wale results. Energy khatam karta hai: "
        "be-maqsad ratta, uljha hua mahaul, aur bina nateeja kaam.",
    )

    spikes = telemetry.get("hesitationSpikes") or []
    top_hesitation = spikes[0] if spikes else None
    avg_seconds = telemetry.get("averageResponseSeconds") or 15
    if top_hesitation:
        hesitation_en = (
            f"Detected a {top_hesitation.get('seconds')}s pause "
            f"({top_hesitation.get('ratioToAverage')}x your {avg_seconds}s baseline) on "
            f"{top_hesitation.get('questionId')} ({top_hesitation.get('psychologicalTrigger')})."
        )
        hesitation_roman = (
            f"{top_hesitation.get('questionId')} par aap ne {top_hesitation.get('seconds')}s ka "
            f"waqfa liya (aapki {avg_seconds}s aam raftar se "
            f"{top_hesitation.get('ratioToAverage')}x zyada) — jo "
            f"\"{top_hesitation.get('psychologicalTrigger')}\" ki nishandahi karta hai."
        )
    else:
        hesitation_en = (
            f"Your response cadence averaged {avg_seconds}s with steady emotional clarity "
            "across Q01-Q27."
        )
        hesitation_roman = (
            f"Q01 se Q27 tak aapki ausat jawab dene ki raftar {avg_seconds}s rahi jo mutawazan "
            "zehni tawajjo dikhati hai."
        )
    hesitation = _pick(lang, hesitation_en, hesitation_roman)

    flags = consistency.get("flags") or []
    if consistency.get("contradictionsFound") and flags:
        flag = flags[0]
        consistency_note = _pick(
            lang,
            f"Audit Flag ({flag.get('rule')}): {flag.get('coachingDirective')}",
            f"Consistency Note ({flag.get('rule')}): Aapke MCQ aur khulay jawabat mein ek farq "
            f"samne aaya — {flag.get('coachingDirective')}",
        )
    else:
        consistency_note = _pick(
            lang,
            "Your MCQ selections and open-ended life stories align cleanly without major "
            "self-perception contradictions.",
            "Aapke MCQs aur zindagi ke asli waqiyat mein gehri hum-aahangi (alignment) payi gayi.",
        )

    habit_note_en = (
        f"Your Q13 & Q07 answers show high curiosity at launch, but momentum drops once "
        f"novelty wears off without external deadlines. {consistency_note if lang == 'en' else ''}"
    )
    habit_note_roman = (
        f"Q13 aur Q07 ke mutabiq shuru mein josh tez hota hai lekin agar fori nateeja ya "
        f"nigrani na mile to dil uchat ho jata hai. {consistency_note if lang != 'en' else ''}"
    )
    part3_items = [
        {
            "trap_title": _pick(
                lang,
                "Trap 1: The Novelty-Fade & Accountability Drop-Off"
                if locks.get("ruleA_lowDiscipline")
                else "Trap 1: Over-Researching Before Shipping",
                "Trap 1: Shuruati Josh ke Baad Consistency Tootna"
                if locks.get("ruleA_lowDiscipline")
                else "Trap 1: Zyada Soch-Bichar Mein Action Delay Karna",
            ),
            "honest_diagnosis": _pick(
                lang,
                habit_note_en
                if locks.get("ruleA_lowDiscipline")
                else "Your analytical/reflective nature can trap you in endless preparation mode "
                "instead of putting real work in front of clients.",
                habit_note_roman
                if locks.get("ruleA_lowDiscipline")
                else "Aapki barik-beeni kabhi kabhi aapko zyada tayyari mein uljha deti hai aur "
                "real market action peechay reh jata hai.",
            ),
            "how_to_break_it": _pick(
                lang,
                "Use 14-day micro-commitments with an external mentor/peer check-in every 72 hours.",
                "14 din ke chhotay milestones banayein aur har 72 ghantay baad mentor ya peer ko "
                "apna kaam dikhayein.",
            ),
        },
        {
            "trap_title": _pick(
                lang,
                f"Trap 2: Hidden Friction Trigger ({top_hesitation.get('questionId')})"
                if top_hesitation
                else "Trap 2: Social Comparison & Second-Guessing",
                f"Trap 2: Posheeda Zehni Hichkichahat ({top_hesitation.get('questionId')})"
                if top_hesitation
                else "Trap 2: Logon ki Baaton aur Muqablay ka Dabao",
            ),
            "honest_diagnosis": _pick(
                lang,
                f"{hesitation} Under {pre_lock.get('rawFearSignal')}, you risk shrinking your "
                "goals before testing them.",
                f"{hesitation} \"{q25}\" jaisi soch aapke qadam shuru hone se pehle rok sakti hai.",
            ),
            "how_to_break_it": _pick(
                lang,
                str(pre_lock.get("requiredReframeAngle") or ""),
                "Dar ko khatam karne ka wahid ilaj 48 ghantay ka chhota practical qadam hai — "
                + str(pre_lock.get("requiredReframeAngle") or ""),
            ),
        },
        {
            "trap_title": _pick(
                lang,
                "Trap 3: "
                + str(prematch.get("kolbDropOffRiskAndFix") or "").split(".")[0],
                "Trap 3: Seekhne aur Kamanay ke Beech Pul Na Banana",
            ),
            "honest_diagnosis": _pick(
                lang,
                f"{prematch.get('kolbDropOffRiskAndFix')} Also watch your real-world constraint "
                f"({q27}) so it doesn't silently derail weekly consistency.",
                f"{prematch.get('kolbDropOffRiskAndFix')} Saath hi apni zindagi ki haqeeqat "
                f"(\"{q27}\") ko nazar-andaz na karein.",
            ),
            "how_to_break_it": _pick(
                lang,
                f"Block {daily_hours} at a fixed time slot using your {device_label}, and pair "
                "every learning hour with one portfolio output.",
                f"Apne {device_label} par rozana {daily_hours} ka waqt fix karein aur har seekhi "
                "hui cheez se ek chhota practical sample tayar karein.",
            ),
        },
    ]

    part4_items = [
        {
            "path_title": c["title"],
            "match_score": c["match"],
            "psychological_price_tag": _pick(lang, c["priceTagEn"], c["priceTagRoman"]),
            "why_you_will_outperform": _pick(lang, c["outperformEn"], c["outperformRoman"]),
        }
        for c in top_careers
    ]

    if locks.get("ruleB_urgentCashTwoPhaseRequired"):
        milestone = _pick(
            lang,
            "Target (not a guarantee): aim for a first small paid outcome in a measurable milestone window if you complete skill practice, outreach, and mentor-reviewed assignments consistently. No overnight promises — results depend on effort, market response, and consistency.",
            "Hadaf (guarantee nahi): agar aap skill practice, outreach aur mentor-reviewed assignments pabandi se karein to ek naapne layak milestone window mein pehle chhote paid nateeje ka hadaf ho sakta hai. Raaton-raat wada nahi — nateeja mehnat, market response aur consistency par munhasir hai.",
        )
    else:
        milestone = _pick(
            lang,
            "Target (not a guarantee): aim for a first paid client/earning step in a measurable milestone window after skill foundation, guided practice, and outreach. Timelines vary by effort, niche, and market response.",
            "Hadaf (guarantee nahi): skill bunyad, guided practice aur outreach ke baad ek naapne layak milestone window mein pehle paid client/earning qadam ka hadaf. Muddat mehnat, niche aur market response par badal sakti hai.",
        )

    blocked = list(locks.get("blockedCareerCategories") or [])
    avoid_jobs = blocked if blocked else _pick(
        lang,
        [
            "Rigid clerical data-entry without growth",
            "Purely unguided 4-year theory tracks",
            "Low-margin saturated copy-paste gigs",
        ],
        [
            "Bina taraqqi wali clerical data-entry jobs",
            "Sirf ratta aur theory par mabni 4-saala degrees",
            "Bina skill ke copy-paste freelance gigs",
        ],
    )

    preferred = str(assessment.get("preferredLanguage") or "roman_urdu")
    schema_language = "urdu_script" if preferred == "urdu_script" else "roman_urdu"
    institute_name = INSTITUTE_METADATA["name"]
    campus = INSTITUTE_METADATA["physicalCounselingCampus"]
    top_title = str((top_careers[0] or {}).get("title") or primary_deal_name) if top_careers else primary_deal_name
    skill_gap_profile = _skill_gap_profile(assessment, dossier, top_title, lang)
    _req = list(skill_gap_profile.get("required_skills") or []) or ["Core service skill"]
    course_map = [
        {
            "module": str(name),
            "gap": _req[index % len(_req)],
            "learning_outcome": "Not verified: confirm the module actually teaches this outcome.",
            "practical_assignment": "Ask the provider for the actual graded assignment.",
            "verification_status": "not_verified",
            "smartphone_note": "Practice can start on a phone; confirm any laptop-only tool before enrolling."
            if lang == "en"
            else "Practice phone par shuru ho sakti hai; enroll se pehle laptop-only tool confirm karein.",
        }
        for index, name in enumerate(recommended_courses[:3])
    ]
    roadmap_weeks = [
        {
            "window": _pick(lang, "Months 1-2", "Mah 1-2"),
            "tasks": _pick(lang,
                "Learn one service and complete initial practice: one guided task from the practice list; set a weekly routine and two fixed practice blocks.",
                "Ek service seekhein aur shuruaati practice mukammal karein: practice list se ek guided task; weekly routine aur do fixed practice blocks set karein."),
            "done_when": _pick(lang,
                "One saved output plus a written note on what was hard.",
                "Ek saved output aur ek likha note ke kya mushkil laga."),
        },
        {
            "window": _pick(lang, "Month 3", "Mah 3"),
            "tasks": _pick(lang,
                "Finish the portfolio and test service delivery: three samples, one mock client conversation, and one written feedback request.",
                "Portfolio mukammal karein aur service delivery test karein: teen samples, ek mock client baat-cheet, aur ek likha feedback request."),
            "done_when": _pick(lang,
                "Three samples saved and feedback recorded.",
                "Teen samples saved aur feedback record."),
        },
        {
            "window": _pick(lang, "Months 4-5", "Mah 4-5"),
            "tasks": _pick(lang,
                "Improve quality, gather feedback, and run structured outreach: start ten meaningful conversations (replies are not guaranteed), revise samples from feedback, and log each initiated conversation.",
                "Quality behtar karein, feedback lein, aur structured outreach karein: das meaningful baat-cheet shuru karein (reply ki guarantee nahi), feedback se samples revise karein, aur har shuru ki gayi baat-cheet log karein."),
            "done_when": _pick(lang,
                "Ten meaningful conversations initiated and one revised sample.",
                "Das meaningful baat-cheet shuru aur ek revised sample."),
        },
        {
            "window": _pick(lang, "Month 6", "Mah 6"),
            "tasks": _pick(lang,
                "Review results, improve the offer, and decide the next development path. Income remains optional, not guaranteed.",
                "Natije review karein, offer behtar karein, aur agla development path tay karein. Income optional hai, guarantee nahi."),
            "done_when": _pick(lang,
                "A written review of replies, one updated offer, and a next-step decision.",
                "Replies ka likha review, ek updated offer, aur next-step faisla."),
        },
    ]

    out = {
        "language": schema_language,
        "resource_profile": _resource_profile_payload(assessment, dossier),
        "page_1_personality_and_nlp": {
            "motivational_banner": _pick(
                lang,
                "Every human being is wired differently — once you understand your true "
                "personality, you can achieve extraordinary breakthroughs that seem impossible "
                "to others.",
                _MOTIVATIONAL_BANNER,
            ),
            "nlp_personality_type": f"Observed answer pattern: {top_code} interests · self-reported {vak_primary.replace('_', ' ')} preference",
            "evidence_note": (
                "This pattern comes from your self-reported answers, not a clinical or validated "
                "psychometric test. Treat it as a hypothesis to discuss, not a label or diagnosis."
            ),
            "archetype_three_line_summary": _pick(
                lang,
                f"{first_name}, your answers lean toward {top_code} interests with "
                f"{secondary_pattern} support. You described {_plain_meta(meta.get('motivationDirection'))} "
                f"motivation and {_plain_meta(meta.get('referenceFrame'))} decision-making. With your "
                f"{device_label}, practical execution with visible results is the "
                "most testable direction. These are self-report signals, not fixed traits.",
                f"{first_name}, aapke jawab {top_code} interests aur {secondary_pattern} support ki "
                f"taraf jhukte hain. Aap ne {_plain_meta(meta.get('motivationDirection'))} motivation "
                f"aur {_plain_meta(meta.get('referenceFrame'))} faisla saazi bayan ki. Apne "
                f"{device_label} ke saath amli aur visible results wala kaam sab se testable "
                "direction hai. Yeh self-report signals hain, pakki traits nahi.",
            ),
            "deep_temperament_analysis": _pick(
                lang,
                f"{industriousness} In Q16 you described how you handled pressure in your own words: "
                f"\"{q16}\". This is one self-reported story, not a measured resilience score. In Q01 "
                f"you shared pride in \"{q01}\", and in Q03 your unconstrained vision pointed toward "
                f"\"{q03}\". Use this as a conversation starter, not a verdict on your ability.",
                f"{industriousness} Q16 mein aapne dabao ke waqt apna tareeqa apne alfaaz mein "
                f"bayan kiya: \"{q16}\". Yeh ek khud-bataya waqia hai, measured resilience score "
                f"nahi. Q01 mein aapne \"{q01}\" par fakhr zahir kiya aur Q03 mein "
                f"\"{q03}\" ka khwab bayan kiya. Isay baat-cheet ka starting point samjhein, "
                "apni salahiyat ka final faisla nahi.",
            ),
            "meta_programs_breakdown": {
                "motivation": _plain_meta(meta.get("motivationDirection")),
                "reference": _plain_meta(meta.get("referenceFrame")),
                "focus": _plain_meta(meta.get("chunkSize")),
                "style": _plain_meta(meta.get("decisionStyle")),
            },
            "vak_sensory_profile": {
                "dominant_channel": f"{vak_primary.replace('_', ' ')} (self-reported preference)",
                "learning_and_work_implication": _pick(
                    lang,
                    f"Your self-reported learning preference is {vak_primary.replace('_', ' ')}. "
                    "Use live visual breakdowns, real demonstrations, and hands-on client "
                    "simulations rather than dry textbook theory.",
                    f"Aapka khud-bataya seekhne ka andaaz {vak_primary.replace('_', ' ')} hai "
                    "(self-reported, clinical diagnosis nahi). Sookhi kitabi theory ke bajaye live "
                    "practical demonstrations aur haath se kaam karke seekhein.",
                ),
            },
        },
        "page_2_positive_strengths_and_cognitive_dna": {
            "zero_negativity_framing_note": _pick(
                lang,
                f"Some past challenges may not reflect low capability. They can also come from "
                f"a mismatch between your self-reported {top_code} interests and the environment. "
                f"This is an observation from Q01, Q13, Q16 and Q20, not a verdict about your ability.",
                f"Maazi ki kuch rukawatein kamzori ka saboot nahi hotin. Woh aapke khud-bataye "
                f"{top_code} interests aur mahaul ke darmiyan mismatch ka nateeja bhi ho sakti hain. "
                "Yeh Q01, Q13, Q16 aur Q20 ka observation hai, aapki salahiyat ka faisla nahi.",
            ),
            "what_you_are_made_for": [
                {
                    "strength_title": _pick(
                        lang,
                        "1. Pattern-Based Problem Solving",
                        "1. Pattern Samajh Kar Hal Nikalna",
                    ),
                    "proof_from_answers": _pick(
                        lang,
                        f"Proven in your Q01 & Q12 reflections: \"{q01}\" and \"{q12}\".",
                        f"Q01 aur Q12 ke jawabat mein wazeh hai: \"{q01}\" aur \"{q12}\".",
                    ),
                },
                {
                    "strength_title": _pick(
                        lang,
                        "2. Self-Taught Resourcefulness",
                        "2. Khud-Aetamadi aur Seekhne ki Taqat",
                    ),
                    "proof_from_answers": _pick(
                        lang,
                        f"Demonstrated in Q08 when you figured things out on your own: \"{q08}\".",
                        f"Q08 ke waqia mein aapne khud raasta nikala: \"{q08}\".",
                    ),
                },
                {
                    "strength_title": _pick(
                        lang,
                        "3. Persistence Under Pressure (self-reported)",
                        "3. Dabao Mein Koshish Jari Rakhna (self-reported)",
                    ),
                    "proof_from_answers": _pick(
                        lang,
                        f"From your Q16 self-report: \"{q16}\".",
                        f"Q16 ke khud-bataye waqia se: \"{q16}\".",
                    ),
                },
                {
                    "strength_title": _pick(
                        lang,
                        "4. Real-World Execution Proof",
                        "4. Amli (Practical) Kaam Ka Tajurba",
                    ),
                    "proof_from_answers": _pick(
                        lang,
                        f"Reflected in Q20 practical experience: \"{q20}\".",
                        f"Q20 ke amli tajarbay se zahir hota hai: \"{q20}\".",
                    ),
                },
            ],
            "cognitive_dna": {
                "thinking_style": _pick(
                    lang,
                    f"You described starting with the whole picture, then testing options in "
                    f"practice ({vak_primary.replace('_', ' ')} preference, self-reported).",
                    f"Aap ne pehle poora manzar dekhne, phir amal mein options aazmane ka andaaz "
                    f"bayan kiya ({vak_primary.replace('_', ' ')} preference, self-reported).",
                ),
                "discipline_score_and_audit": _pick(
                    lang,
                    f"Conscientiousness: {conscientiousness}. {consistency_note}",
                    f"Discipline Level: {conscientiousness}. {consistency_note}",
                ),
                "emotional_resilience_and_grit": _pick(
                    lang,
                    f"In Q16 you described your own response to pressure: \"{q16}\". "
                    "This is a self-reported story, not a measured score. Use it as a prompt "
                    "for reflection, not a capability verdict. "
                    + (
                        "A 14-day micro-wins plan can help build evidence of follow-through."
                        if big.get("needsFourteenDayMicroWins")
                        else "A structured 30-day sprint can test follow-through in real conditions."
                    ),
                    f"Q16 mein aapne dabao ke waqt apna tareeqa bayan kiya: \"{q16}\". "
                    "Yeh ek khud-bataya waqia hai, measured score nahi. Isay reflection ke liye "
                    "use karein, salahiyat ka faisla nahi. "
                    + (
                        "14-day micro-wins plan follow-through ka saboot banane mein madad de sakta hai."
                        if big.get("needsFourteenDayMicroWins")
                        else "30-day structured sprint asal conditions mein follow-through test kar sakta hai."
                    ),
                ),
            },
        },
        "page_3_career_fit_vs_mismatch": {
            "top_3_careers": career_rows,
            "answer_audit": {
                "missing": [
                    qid for qid, row in (dossier.get("answerStatus") or {}).items()
                    if isinstance(row, dict) and row.get("answer_status") == "missing"
                ],
                "weak": [
                    qid for qid, row in (dossier.get("answerStatus") or {}).items()
                    if isinstance(row, dict) and row.get("answer_status") == "weak"
                ],
                "inference_rule": "Missing answers are unknown; they are never treated as negative evidence.",
                "raw_validation": _raw_answer_audit(assessment, dossier),
            },
            "careers_to_reconsider": caution_careers,
            "what_not_to_do": {
                "avoid_jobs_and_fields": avoid_jobs,
                "avoid_degrees_and_colleges": _pick(
                    lang,
                    "Avoid unaccredited generic theory-only diplomas or 4-year degrees chosen purely out of peer pressure without a parallel practical income skill. A degree is not 'useless' — but it should be chosen for fit, cost, and a parallel practical skill.",
                    "Sirf dabao mein aakar bina practical skill wali generic theory degrees ya be-maqsad diplomas mein saal zaya karne se bachein. Degree bekaar nahi — lekin fit, cost aur saath practical skill dekh kar chunni chahiye.",
                ),
                "why_they_drain_you": _pick(
                    lang,
                    (f"Your stated boundary (Q26: \"{q26}\") conflicts with slow, rigid, low-autonomy tracks. This is a stated-constraint signal, not a talent judgment.")
                    if str(q26).strip() not in ('', 'Option A', 'Option B', 'Option C', 'Option D')
                    else ("Some tracks can be a poor fit when they are rigid, low-autonomy, or require resources/time you cannot confirm. Q26 was missing/unanswered, so no mobility or family restriction was inferred."),
                    (f"Aap ki wazeh had (Q26: \"{q26}\") slow, rigid, low-autonomy tracks se takrati hai. Yeh talent ka masla nahi, batayi gayi constraint ka ishara hai.")
                    if str(q26).strip() not in ('', 'Option A', 'Option B', 'Option C', 'Option D')
                    else ("Kuch tracks us waqt kam fit hotay hain jab woh rigid, low-autonomy hon ya aise wasail/waqt maangen jo tasdeeq shuda na hon. Q26 missing/unanswered tha, is liye koi mobility ya family pabandi assume nahi ki gayi."),
                ),
            },
        },
        "page_4_six_month_roadmap_and_earning": {
            "ai_and_skill_reality_note": _pick(
                lang,
                "A degree alone does not guarantee income. Practical, verifiable skills can improve "
                "your options, but demand and earnings depend on the buyer, niche, and effort.",
                "Sirf degree income guarantee nahi karti. Practical, verifiable skills aap ke options "
                "behtar kar sakti hain, lekin demand aur earning buyer, niche aur mehnat par depend karte hain.",
            ),
            "ikigai_and_learning_strategy": {
                "missing_ikigai_piece": str(prematch.get("ikigaiMissingPiece") or skill_gap_profile["skill_gaps"][0]),
                "drop_off_risk_and_fix": str(prematch.get("kolbDropOffRiskAndFix") or ""),
                "skill_gap": skill_gap_profile,
            },
            "mental_block_breaker": {
                "identified_fear": q25,
                "nlp_reframe": str(pre_lock.get("requiredReframeAngle") or ""),
                "first_small_step_48h": _pick(
                    lang,
                    f"Within 48 hours: Write down your #1 chosen skill "
                    f"({(recommended_courses[0] if recommended_courses else primary_deal_name)}), "
                    f"block {daily_hours} on your calendar, and book your diagnostic briefing at "
                    f"{institute_name}.",
                    f"Agle 48 ghanton mein: Apni #1 skill "
                    f"({(recommended_courses[0] if recommended_courses else primary_deal_name)}) "
                    "par pehla 45-minute practical block lagayein aur Smart Learning Institute ke "
                    "counselor se apna personalized schedule confirm karein.",
                ),
            },
            "smart_learning_recommendation": {
                "recommendation_type": rec_type,
                "course_status": "provisional_verification_required",
                "provisional_label": _pick(
                    lang,
                    "Provisional learning option — verification required before paying or enrolling.",
                    "Provisional learning option — paise dene ya enrol karne se pehle tasdeeq zaroori.",
                ),
                "primary_deal": primary_deal_name,
                "specific_courses_to_focus": recommended_courses,
                "secondary_deal": str(prematch.get("secondaryDealName") or "None"),
                "why_this_matches_you": _pick(
                    lang,
                    f"Matched automatically to your {top_code} profile, "
                    f"{vak_primary.replace('_', ' ')} self-reported preference, and {device_label} availability.",
                    f"Yeh deal aapke {top_code} dimaghi naqshay, {vak_primary.replace('_', ' ')} "
                    f"seekhne ke andaaz aur {device_label} ke mutabiq muntakhib ki gayi hai.",
                ),
                "potential_challenges_and_fix": _pick(
                    lang,
                    f"{consistency_note} Keep weekly mentor check-ins so momentum never drops "
                    "after Week 2.",
                    f"{consistency_note} Hafta-war mentor check-in se Week 2 ke baad bhi raftar "
                    "barqarar rahegi.",
                ),
                "recommended_next_step": _pick(
                    lang,
                    f"Confirm the syllabus, cost, schedule, and phone compatibility with {institute_name} first. "
                    f"If it fits, start one module and complete one graded practice task. If it does not fit, use the practice assignments instead.",
                    f"Pehle {institute_name} se syllabus, cost, schedule aur phone compatibility confirm karein. "
                    f"Agar fit ho to ek module shuru karke ek graded practice task mukammal karein. Agar fit na ho to practice assignments istemal karein.",
                ),
                "course_skill_map": course_map,
                "course_mapping_status": "not_verified",
                "verification_required": _pick(
                    lang,
                    ["Current syllabus and module contents", "Total cost and payment terms", "Batch schedule and duration", "Smartphone compatibility of each tool"],
                    ["Mojooda syllabus aur modules", "Total cost aur payment terms", "Batch schedule aur duration", "Har tool ki smartphone compatibility"],
                ),
                "affiliation_disclosure": _pick(
                    lang,
                    f"{institute_name} is the training provider associated with this report. Course details are not independently verified; confirm them directly.",
                    f"{institute_name} is report se wabasta training provider hai. Course details independently verified nahi; unhein khud confirm karein.",
                ),
                "alternatives": _pick(
                    lang,
                    ["Use free practice briefs and one paid trial task", "Take one short module instead of a full bundle", "Ask for a sample class before paying"],
                    ["Free practice briefs aur ek paid trial task", "Pooray bundle ke bajaye ek chhota module", "Paise dene se pehle sample class maangein"],
                ),
                "no_course_option": _pick(
                    lang,
                    "If cost, schedule, or syllabus do not fit, do not enrol. Start with the skill-gap practice assignments on page 5.",
                    "Agar cost, schedule ya syllabus fit na ho to enroll na karein. Page 5 ke skill-gap practice assignments se shuru karein.",
                ),
            },
            "six_month_action_plan": {
                "months_1_to_2_learning": _pick(
                    lang,
                    f"Months 1-2 (Practical Training at {institute_name}): Master core execution "
                    f"in {', '.join(recommended_courses[:4])} dedicating {daily_hours} on your "
                    f"{device_label}. Build 3 real portfolio deliverables.",
                    f"Months 1-2 ({institute_name} mein Practical Training): Rozana {daily_hours} "
                    f"aur {device_label} ke saath {', '.join(recommended_courses[:4])} par mukammal "
                    "amli aboor hasil karein aur 3 real portfolio samples banayein.",
                ),
                "month_3_internship": _pick(
                    lang,
                    f"Month 3 (guided practice and feedback): Complete 2-3 real-scenario assignments with mentor review at {institute_name} (subject to current programme availability) to turn classroom skill into market-ready confidence.",
                    f"Month 3 (guided practice aur feedback): {institute_name} mein mentor review ke saath 2-3 real-scenario assignments mukammal karein (mojooda programme availability ke mutabiq) taake skill market-ready ho.",
                ),
                "months_4_to_6_launch": _pick(
                    lang,
                    "Months 4-6 (Sales, Marketing & Income Launch): Activate client outreach, "
                    "Fiverr/Upwork & LinkedIn positioning, and local/international retainers "
                    "across the 7 earning channels.",
                    "Months 4-6 (Sales, Marketing aur Earning Launch): Fiverr/Upwork, LinkedIn "
                    "outreach aur local businesses ke saath kaam shuru karke baqaida kamai ko "
                    "scale karein.",
                ),
                "roadmap_weeks": roadmap_weeks,
            },
            "seven_earning_channels": list(SEVEN_EARNING_CHANNELS),
            "earning_milestone_timeline": milestone,
            "physical_visit_cta": _pick(
                lang,
                f"Visit {institute_name} ({campus}) for your 1-on-1 Physical Counseling "
                "Briefing, live lab walkthrough, and custom batch placement.",
                f"Apne 1-on-1 Physical Counseling Session aur practical lab tour ke liye "
                f"{institute_name} ({campus}) tashreef layein.",
            ),
        },
        "master_revelation_five_parts": {
            "part_1_deep_psychological_mirror": _pick(
                lang,
                f"{first_name}, your answers cluster around \"{top_code}\" interests "
                f"({top_code}).\n"
                f"• Industriousness vs. Orderliness: {industriousness}\n"
                f"• Top 2 Core Psychological Drivers: "
                f"{' & '.join(core_drivers).replace('_', ' ')} (evidenced in Q01: \"{q01}\" & "
                f"Q03: \"{q03}\").\n"
                f"• Energy Audit: {energy_audit}\n"
                f"• Hidden Superpower: You described learning well from {vak_primary.replace('_', ' ')} "
                "demonstrations; test that by completing one real task.",
                f"{first_name}, aapke jawab \"{top_code}\" interests ke gird hain.\n"
                f"• Industriousness banam Orderliness: {industriousness}\n"
                f"• Aapke Top 2 Core Drivers: "
                f"{' aur '.join(core_drivers).replace('_', ' ')} (jiska saboot Q01: \"{q01}\" aur "
                f"Q03: \"{q03}\" mein mojood hai).\n"
                f"• Energy Audit: {energy_audit}\n"
                f"• Posheeda Taqat: Aap ne {vak_primary.replace('_', ' ')} demonstrations se seekhna "
                "bayan kiya; ek real task mukammal karke isay test karein.",
            ),
            "part_2_friction_forensics": _pick(
                lang,
                f"Right Engine on the Wrong Track: When you struggled before, it was NOT laziness "
                f"or low intelligence — you were working in an environment that did not fit your interests "
                f"built for passive compliance. {hesitation} {consistency_note} Once we align your "
                f"daily {daily_hours} with structured practical outcomes on {device_label}, "
                "friction turns into flow.",
                f"Right Engine on the Wrong Track (Sahi Engine, Ghalat Patri): Maazi mein jahan aap "
                f"rukay ya thakawat mehsoos ki, woh aapki na-ahli nahi thi — balke aapka mahaul "
                f"aapke interests se match nahi karta tha "
                f"mizaj ke khilaf thi. {hesitation} {consistency_note} Jab aapki rozana {daily_hours} "
                f"ki mehnat sahi practical track aur {device_label} ke mutabiq set ho jati hai, to "
                "rasta khud saaf ho jata hai.",
            ),
            "part_3_blind_spots_and_self_sabotage": part3_items,
            "part_4_hyper_aligned_paths": part4_items,
            "part_5_ninety_day_ignition_roadmap": {
                "days_1_to_30_foundation": _pick(
                    lang,
                    f"Days 1-30 (Foundation & Micro-Wins): Enroll in {primary_deal_name} "
                    f"({' + '.join(recommended_courses[:2])}), lock a daily {daily_hours} study "
                    f"ritual on {device_label}, and complete your first 2 guided practical "
                    "mini-projects.",
                    f"Days 1-30 (Buniyad aur Pehli Jeet): {primary_deal_name} "
                    f"({' + '.join(recommended_courses[:2])}) shuru karein, {device_label} par "
                    f"rozana {daily_hours} ka time fix karein aur pehle 2 practical mini-projects "
                    "mukammal karein.",
                ),
                "days_31_to_60_real_world_proof": _pick(
                    lang,
                    "Days 31-60 (Real-World Proof & Portfolio): Build 3 commercial-grade portfolio "
                    "case studies, refine your offer pitch using Smart Learning mentor reviews, and "
                    "prepare for Month-3 guided practice (where available).",
                    "Days 31-60 (Asli Portfolio aur Saboot): 3 commercial-grade portfolio projects "
                    "tayar karein, Smart Learning ke mentors se feedback le kar apna offer/profile "
                    "mazboot banayein aur Month-3 guided practice ke liye tayar hon.",
                ),
                "days_61_to_90_positioning_momentum": _pick(
                    lang,
                    "Days 61-90 (Guided Practice & First Client Momentum): Complete mentor-reviewed practical assignments (where programme availability allows), launch daily outreach across Fiverr/Upwork, LinkedIn & local leads, and aim for your first paid milestone (target, not a guarantee).",
                    "Days 61-90 (Guided Practice aur Client Momentum): Mentor-reviewed practical assignments mukammal karein (programme availability ke mutabiq), Fiverr/Upwork, LinkedIn aur local market mein daily outreach shuru karein, aur apne pehle paid milestone ka hadaf rakhein (yeh target hai, guarantee nahi).",
                ),
            },
        },
    }

    # Overlay the live counselor narrative onto the deterministic scaffold while
    # keeping the 6-phase sequence and page structure unchanged.
    if not personalize:
        return out

    def _txt(value: Any) -> str:
        return value.strip() if isinstance(value, str) else ""

    p1 = out["page_1_personality_and_nlp"]
    p3 = out["page_3_career_fit_vs_mismatch"]
    p4 = out["page_4_six_month_roadmap_and_earning"]

    verdict_line = _txt(r1.get("temporalDecayCurveSummary"))
    if len(verdict_line) >= 20:
        p1["archetype_three_line_summary"] = verdict_line

    drain = _txt(r5.get("trapExplanation"))
    if len(drain) >= 20:
        p3["what_not_to_do"]["why_they_drain_you"] = drain

    skill_gap = ""
    routine = r6.get("dailyRoutine") if isinstance(r6, dict) else None
    if isinstance(routine, list) and routine and isinstance(routine[0], dict):
        skill_gap = _txt(routine[0].get("focus"))
    if not skill_gap and isinstance(r4.get("rows"), list):
        for row in r4["rows"]:
            if isinstance(row, dict) and "digital" in str(row.get("pathway", "")).lower():
                skill_gap = _txt(row.get("skillGap"))
                break
    if len(skill_gap) >= 12:
        p4["ikigai_and_learning_strategy"]["missing_ikigai_piece"] = skill_gap

    why_match = _soften_claim(_txt(r8.get("whyBestFit")))
    if len(why_match) >= 20:
        p4["smart_learning_recommendation"]["why_this_matches_you"] = why_match
    next_step = _soften_claim(_txt(r8.get("solutionDirective")) or _txt(r7.get("closingAssurance")))
    if len(next_step) >= 15:
        p4["smart_learning_recommendation"]["recommended_next_step"] = next_step

    months = r6.get("months") if isinstance(r6, dict) else None
    if isinstance(months, list):
        plan = p4["six_month_action_plan"]
        for idx, key in enumerate(
            ("months_1_to_2_learning", "month_3_internship", "months_4_to_6_launch")
        ):
            if idx < len(months) and isinstance(months[idx], dict):
                goal = _txt(months[idx].get("goal"))
                if len(goal) >= 15:
                    plan[key] = goal

    friction = _txt(r2.get("realityCheck")) or _txt(r3.get("primaryTrajectory2026_2027"))
    if len(friction) >= 25:
        out["master_revelation_five_parts"]["part_2_friction_forensics"] = friction

    return out
