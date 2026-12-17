from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path
from typing import Any

from ..config import get_settings
from ..llm import NoLLMConfigured, call_json
from .catalog import (
    DEAL_BY_ID,
    DEAL_NUMBER,
    INSTITUTE_METADATA,
    select_best_deals,
)
from .guardrails import (
    anti_fit,
    degree_abroad_signals,
    feasibility_note,
    hard_lock_summary,
    route_category,
)
from .hygiene import report_has_bugs, sanitize_obj, sanitize_text, truncate
from .knowledge import (
    category_guidance,
    deal_context,
    degree_roi,
    load_knowledge,
    market,
    skills,
    source_urls,
)
from .signals import ALL_QUESTIONS
from .questions import (
    format_transcript,
    option_label,
    question_index,
    selected_option,
    text_response,
)
from .signals import analyze_assessment
from .full_report import build_full_report
from . import content

_PROMPT_PATH = Path(__file__).resolve().parent / "prompts" / "master_diagnostic.md"

_PROSE_MODULES = tuple(f"module{number}" for number in range(1, 9))
_PATHWAYS = (
    "Medical / Traditional",
    "Engineering / Corporate",
    "Digital / AI Economy",
    "Business / Freelance",
)
_BANNED_PHRASES = (
    "not a template",
    "this is not a template",
    "your report is built from",
    "yeh report aap ke 27 jawabon se bani hai",
    "the core skill",
    "your strongest riasec signal",
    "aap ka sab se mazboot riasec signal",
    "practical skill security",
    "2-year career trap warning",
    "unlock your potential",
    "high-potential",
    "your journey",
)
_FRESH_VOICE = """
WRITING STYLE (mandatory - professional career counseling report):
- Write like a calm, professional career counselor speaking one-to-one to this exact person. Not a salesperson, not a system.
- Start from their answers: reflect what they said, name the real problem/blocker clearly, then give a practical solution.
- Ground every section in concrete details from the transcript (their words, choices, numbers, hesitations). Quote/paraphrase their own phrases as evidence.
- Vary sentence length and rhythm. No two modules may open the same way.
- Never use the word "template". No generic filler ("unlock your potential", "your journey").
- No sales hype/discount/scarcity and no "VIP" language. Recommend Smart Learning only as the natural solution to the person's identified gaps (structure, mentorship, skill+practice, accountability) — framed as what solves their problem.
- No technical/system wording (no AI, LLM, pipeline, algorithm, module, code, generated). No raw option codes or Q-numbers in visible prose.
- Mention device/hours at most twice, in different words. Honest, respectful, no shaming. End with a clear next step.
"""


class CareerReportError(RuntimeError):
    """Raised when the LLM report cannot be generated or validated."""


_EN_OPTION = {
    "Q13": {
        "A": "You say you follow your own schedule even when motivation drops.",
        "B": "You say the initial excitement fades when results are not immediate.",
        "C": "You say work waits until a deadline or someone checks on you.",
    },
    "Q14": {
        "A": "You say you stay calm and rebuild the plan under pressure.",
        "B": "You say you steady yourself after asking someone close for advice.",
        "C": "You say you step away for a while when plans break.",
    },
    "Q15": {
        "A": "You say you understand the criticism and present your point better.",
        "B": "You say you treat criticism as a chance to improve quality.",
        "C": "You say harsh criticism hurts and you go quiet.",
    },
    "Q25": {
        "A": "The inner voice says you may not have enough ability.",
        "B": "The inner voice worries about what family and society will say.",
        "C": "The inner voice says there are too many paths and no clear start.",
    },
    "Q24": {
        "A": "Laptop or PC with reliable internet",
        "B": "Mobile phone only, with local or field work possible",
        "C": "Limited digital resources, so the start must be ground-level",
    },
    "Q23": {
        "A": "1-2 focused hours per day",
        "B": "3-5 focused hours per day",
        "C": "6 or more focused hours per day",
    },
}

_ROMAN_OPTION = {
    "Q13": {
        "A": "Aap kehte hain ke apna schedule har haal mein poora karte hain.",
        "B": "Aap kehte hain ke josh foran result na mile to utar jata hai.",
        "C": "Aap kehte hain ke kaam deadline ya nigrani tak talta rehta hai.",
    },
    "Q14": {
        "A": "Aap kehte hain ke dabaav mein thanday dimagh se naya plan banate hain.",
        "B": "Aap kehte hain ke kisi qareebi se mashwara kar ke sambhal jate hain.",
        "C": "Aap kehte hain ke plan tootne par kuch arsay ke liye peeche hat jate hain.",
    },
    "Q15": {
        "A": "Aap kehte hain ke wajah samajh kar apni baat behtar tareeqay se rakhte hain.",
        "B": "Aap kehte hain ke tanqeed ko behtar quality ka mauqa samajhte hain.",
        "C": "Aap kehte hain ke sakht tanqeed se takleef hoti hai aur khamosh ho jate hain.",
    },
    "Q25": {
        "A": "Andar ki awaaz kehti hai ke shayad qabliyat kam hai.",
        "B": "Andar ki awaaz ghar walon aur logon ki baat ki fikar karti hai.",
        "C": "Andar ki awaaz kehti hai ke raastay bohat zyada hain, shuruat wazeh nahi.",
    },
}

_TRACK_PAIR = {
    "IC": ("AI Automation & Operations", "AI_AUTOMATION", "Web & E-Commerce Operations", "WEB_ECOMMERCE"),
    "CI": ("AI Automation & Operations", "AI_AUTOMATION", "Web & E-Commerce Operations", "WEB_ECOMMERCE"),
    "IA": ("Creative Technology & AI Content", "CREATIVE_MEDIA", "Digital Income & Content Systems", "DIGITAL_INCOME"),
    "AI": ("Creative Technology & AI Content", "CREATIVE_MEDIA", "Digital Income & Content Systems", "DIGITAL_INCOME"),
    "AE": ("Creative Media & Personal Brand", "CREATIVE_MEDIA", "Digital Business Growth", "DIGITAL_GROWTH"),
    "EA": ("Creative Media & Personal Brand", "CREATIVE_MEDIA", "Digital Business Growth", "DIGITAL_GROWTH"),
    "SE": ("Sales & Business Development", "SALES_NLP", "Digital Business Growth", "DIGITAL_GROWTH"),
    "ES": ("Sales & Business Development", "SALES_NLP", "Freelancing & Client Launch", "FREELANCING_LAUNCH"),
    "EC": ("E-Commerce & Business Growth", "WEB_ECOMMERCE", "Digital Business Growth", "DIGITAL_GROWTH"),
    "CE": ("E-Commerce & Business Growth", "WEB_ECOMMERCE", "Digital Business Growth", "DIGITAL_GROWTH"),
    "IS": ("Automation for Human Services", "AI_AUTOMATION", "Sales & Client Success", "SALES_NLP"),
    "SI": ("Sales, Teaching & Client Success", "SALES_NLP", "Automation for Human Services", "AI_AUTOMATION"),
    "SC": ("Client Success & Operations", "SALES_NLP", "Web & E-Commerce Operations", "WEB_ECOMMERCE"),
    "CS": ("Web & E-Commerce Operations", "WEB_ECOMMERCE", "Client Success & Operations", "SALES_NLP"),
    "AC": ("Creative Operations & Design Systems", "CREATIVE_MEDIA", "E-Commerce & Business Growth", "WEB_ECOMMERCE"),
    "CA": ("Creative Operations & Design Systems", "CREATIVE_MEDIA", "Digital Income & Content Systems", "DIGITAL_INCOME"),
    "AS": ("Creative Media & Community", "CREATIVE_MEDIA", "Sales & Client Success", "SALES_NLP"),
    "SA": ("Creative Media & Community", "CREATIVE_MEDIA", "Sales & Client Success", "SALES_NLP"),
}

_TRACK_SINGLE = {
    "I": ("AI Automation & Smart Systems", "AI_AUTOMATION"),
    "A": ("Creative Media & Visual Production", "CREATIVE_MEDIA"),
    "S": ("Sales, Communication & Client Success", "SALES_NLP"),
    "E": ("Digital Business Growth & Freelancing", "DIGITAL_GROWTH"),
    "C": ("Web, E-Commerce & Operations", "WEB_ECOMMERCE"),
}


def _clamp(value: float, low: int = 0, high: int = 100) -> int:
    return int(max(low, min(high, round(value))))


def _bi(en: str, roman: str) -> dict[str, str]:
    return {"en": en.strip(), "roman": roman.strip()}


def _pick(lang: str, en: str, roman: str) -> str:
    return (en if lang == "en" else roman).strip()


@lru_cache(maxsize=1)
def load_system_prompt() -> str:
    return _PROMPT_PATH.read_text(encoding="utf-8")


def _ordered(dossier: dict[str, Any]) -> list[tuple[str, int]]:
    scores = (dossier.get("riasecProfile") or {}).get("scores") or {}
    return sorted(((str(key), int(value or 0)) for key, value in scores.items()), key=lambda item: item[1], reverse=True)


def _top_code(dossier: dict[str, Any]) -> str:
    ordered = _ordered(dossier)
    return ordered[0][0][0] if ordered else "E"


def _top_score(dossier: dict[str, Any]) -> int:
    ordered = _ordered(dossier)
    return ordered[0][1] if ordered else 50


def _second_for(dossier: dict[str, Any]) -> tuple[str, int]:
    ordered = _ordered(dossier)
    if len(ordered) > 1:
        return ordered[1][0][0], ordered[1][1]
    return _top_code(dossier), _top_score(dossier)


def _track(dossier: dict[str, Any]) -> tuple[str, str, str, str]:
    top = _top_code(dossier)
    second, _ = _second_for(dossier)
    pair = top + second
    if pair in _TRACK_PAIR:
        return _TRACK_PAIR[pair]
    if pair[::-1] in _TRACK_PAIR:
        return _TRACK_PAIR[pair[::-1]]
    single = _TRACK_SINGLE.get(top, _TRACK_SINGLE["E"])
    backup = _TRACK_SINGLE.get(second, _TRACK_SINGLE["A"])
    return single[0], single[1], backup[0], backup[1]


def _deal_score(dossier: dict[str, Any], deal_id: str) -> int:
    from .catalog import calculate_deal_score

    deal = DEAL_BY_ID.get(deal_id)
    if not deal:
        return 0
    return int(calculate_deal_score(deal, dossier)["score"])


def _match_percent(dossier: dict[str, Any], deal_id: str, offset: int = 0) -> int:
    top = _top_score(dossier)
    score = max(0, _deal_score(dossier, deal_id))
    return _clamp(42 + top * 0.25 + score * 0.25 + offset, 45, 97)


def _evidence_text(assessment: dict[str, Any], *qids: str, limit: int = 170) -> str:
    for qid in qids:
        value = text_response(assessment.get("answers", {}), qid)
        if value:
            return truncate(value, limit)
    return ""


def _evidence_for(assessment: dict[str, Any], *qids: str, limit: int = 170) -> dict[str, str]:
    for qid in qids:
        value = text_response(assessment.get("answers", {}), qid)
        if value:
            return {"questionId": qid, "excerpt": truncate(value, limit)}
        opt = selected_option(assessment.get("answers", {}), qid)
        if opt:
            return {"questionId": qid, "excerpt": f"Selected option {opt}"}
    return {"questionId": qids[0] if qids else "", "excerpt": "No answer provided (question unanswered)"}


def _device(assessment: dict[str, Any], bank: dict[str, Any], lang: str) -> str:
    answers = assessment.get("answers", {})
    key = selected_option(answers, "Q24")
    if lang == "en":
        return _EN_OPTION["Q24"].get(key or "", "Your stated setup and environment")
    index = question_index(bank)
    label = option_label(index.get("Q24"), key)
    return label or "Aap ka bayan karda mahaul"


def _hours(assessment: dict[str, Any], bank: dict[str, Any], lang: str) -> str:
    answers = assessment.get("answers", {})
    text = text_response(answers, "Q23")
    if text:
        return text
    key = selected_option(answers, "Q23")
    if lang == "en":
        return _EN_OPTION["Q23"].get(key or "", "Your stated daily bandwidth")
    index = question_index(bank)
    label = option_label(index.get("Q23"), key)
    return label or "Aap ka bayan karda waqt"


def _strengths(
    assessment: dict[str, Any], dossier: dict[str, Any], lang: str
) -> list[str]:
    archetypes = (dossier.get("riasecProfile") or {}).get("mappedArchetypes") or ["Multi-Potentialite"]
    archetype = str(archetypes[0])
    proof = _evidence_text(assessment, "Q20", "Q08", "Q16", limit=150)
    vak = (dossier.get("vakSensoryChannel") or {}).get("primary", "Visual")
    big = dossier.get("bigFiveAndGrit") or {}
    high_traits = [
        name
        for name, value in (
            ("openness", big.get("openness")),
            ("conscientiousness", big.get("conscientiousness")),
            ("extraversion", big.get("extraversion")),
            ("emotional stability", big.get("emotionalStability")),
            ("grit", big.get("gritAndRecovery")),
        )
        if value == "High"
    ]
    trait = high_traits[0] if high_traits else "practical drive"

    if lang == "en":
        first = f"{archetype}: your own evidence is \"{proof}\"." if proof else f"{archetype}: a clear natural role shown across your answers."
        second = f"{vak.replace('_', ' ').title()} learning is your self-reported learning preference; practical exercises and demonstrations may be useful approaches to try."
        if trait == "emotional stability":
            third = "Your answers suggest that you try to develop a new plan when facing pressure. This is a self-reported response, not a clinical or psychological measurement."
        else:
            third = f"Your answers lean toward {trait} as a self-reported pattern; treat it as a hypothesis to test, not a measured trait."
    else:
        first = f"{archetype}: aap ka apna saboot \"{proof}\" hai." if proof else f"{archetype}: aap ke jawabon mein yeh natural role wazeh hai."
        second = f"{vak.replace('_', ' ').title()} channel aap ki khud-batayi learning preference hai; practical exercises aur demonstrations azma kar dekhein."
        if trait == "emotional stability":
            third = "Aap ke jawab batate hain ke dabaav mein aap naya plan banane ki koshish karte/karti hain. Yeh khud-bataya response hai, koi clinical ya psychological measurement nahi."
        else:
            third = f"Aap ke jawab {trait} ki taraf ishara karte hain; ise ek hypothesis samjhein, measured trait nahi."
    return [first, second, third]


def _blind_spots(
    assessment: dict[str, Any], dossier: dict[str, Any], category: str, lang: str
) -> list[str]:
    spots: list[str] = []
    consistency = dossier.get("consistencyAudit") or {}
    for flag in (consistency.get("flags") or [])[:1]:
        directive = str(flag.get("coachingDirective") or "")
        if directive:
            spots.append(directive if lang == "en" else f"Aap ke jawabon mein ikhtilaf hai: {directive}")
    locks = dossier.get("hardConflictConstraints") or {}
    fear = (locks.get("ruleD_corePsychologicalBlock") or {}).get("rawFearSignal")
    if fear and "No explicit fear" not in str(fear):
        spots.append(
            _pick(
                lang,
                f"The inner block to watch: {truncate(fear, 150)}",
                f"Andar ki rukawat: {truncate(fear, 150)}",
            )
        )
    big = dossier.get("bigFiveAndGrit") or {}
    if big.get("conscientiousness") == "Low":
        spots.append(
            _pick(
                lang,
                "Motivation fades when results are not immediate; the plan must create small wins every week.",
                "Josh jab foran result na mile to utar jata hai; plan ko har hafte chhote wins dene chahiye.",
            )
        )
    if locks.get("ruleC_mobileOnlyFilter"):
        spots.append(
            _pick(
                lang,
                "A phone-first setup limits heavy software, so the path must be mobile-native from day one.",
                "Sirf mobile hone se heavy software mehdood hai, is liye raasta pehle din se mobile-native hona chahiye.",
            )
        )
    if len(spots) < 2:
        spots.append(
            _pick(
                lang,
                "Over-planning before the first real buyer conversation is the main time leak.",
                "Pehli asli buyer conversation se pehle over-planning sab se bara time leak hai.",
            )
        )
    if len(spots) < 2:
        spots.append(
            _pick(
                lang,
                "Underpricing the first offer to avoid rejection slows the learning cycle.",
                "Rejection se bachne ke liye pehla offer kam price karna learning cycle ko slow karta hai.",
            )
        )
    return spots[:2]


def _answer_quality(assessment: dict[str, Any]) -> dict[str, Any]:
    answers = assessment.get("answers") or {}
    missing = []
    weak = []
    for qid in ALL_QUESTIONS:
        ans = answers.get(qid) or {}
        has_sel = bool(str(ans.get("selectedOption") or "").strip())
        text = str(ans.get("answerText") or "").strip()
        if not has_sel and not text:
            missing.append(qid)
        elif (not has_sel) and len(text) < 8:
            weak.append(qid)
    total = len(ALL_QUESTIONS)
    answered = total - len(missing)
    evidence_rich = sum(1 for qid in ("Q01","Q03","Q08","Q12","Q16","Q20","Q27") if str((answers.get(qid) or {}).get("answerText") or "").strip())
    confidence = "High" if answered == total and not weak and evidence_rich >= 5 else ("Medium" if answered >= 22 and evidence_rich >= 3 else "Low")
    return {"total": total, "answered": answered, "missing": missing, "weak": weak, "evidenceRich": evidence_rich, "confidence": confidence, "complete": len(missing) == 0 and len(weak) == 0}


def _clarity_score(assessment: dict[str, Any], dossier: dict[str, Any]) -> int:
    consistency = dossier.get("consistencyAudit") or {}
    big = dossier.get("bigFiveAndGrit") or {}
    top = _top_score(dossier)
    q = _answer_quality(assessment)
    open_length = sum(
        len(text_response(assessment.get("answers", {}), qid))
        for qid in ("Q08", "Q16", "Q20", "Q25", "Q26", "Q27")
    )
    score = 25.0
    score += (q["answered"] / max(1, q["total"])) * 30
    score += 10 if not consistency.get("contradictionsFound") else 0
    score += min(12, open_length / 45)
    score += 10 if top >= 60 else 0
    score += 8 if big.get("gritAndRecovery") != "Low" else 0
    locks = dossier.get("hardConflictConstraints") or {}
    fear = (locks.get("ruleD_corePsychologicalBlock") or {}).get("rawFearSignal")
    if fear and "No explicit fear" in str(fear):
        score += 2
    else:
        score -= 3
    if (dossier.get("behavioralTelemetry") or {}).get("averageResponseSeconds", 15) > 28:
        score -= 3
    return _clamp(score, 25, 95)


def _temporal_summary(
    dossier: dict[str, Any], lang: str
) -> tuple[str, int, int]:
    telemetry = dossier.get("behavioralTelemetry") or {}
    baseline = int(round(float(telemetry.get("averageResponseSeconds") or 15)))
    spikes = telemetry.get("hesitationSpikes") or []
    hard = baseline
    if spikes:
        hard = int(round(max(float(item.get("seconds") or 0) for item in spikes)))
    ratio = round(hard / baseline, 1) if baseline else 1.0
    triggers = ", ".join(
        sorted({str(item.get("psychologicalTrigger") or "") for item in spikes if item.get("psychologicalTrigger")})
    )
    if lang == "en":
        if spikes:
            summary = (
                f"Your baseline response is {baseline}s; on the hardest questions it rises to {hard}s "
                f"({ratio}x). The delay clusters around {triggers or 'the most personal questions'}, "
                "which is exactly where the report needs to be most honest."
            )
        else:
            summary = (
                f"Your baseline response is {baseline}s with no major hesitation spike. "
                "Pacing is steady, so the main risk is quiet overthinking rather than visible panic."
            )
    else:
        if spikes:
            summary = (
                f"Aap ka baseline response {baseline}s hai; sab se mushkil sawalon par {hard}s "
                f"({ratio}x) tak jata hai. Yeh waqfa {triggers or 'ziyada zaati sawalon'} par aaata hai, "
                "jahan report ko sab se zyada sacha hona chahiye."
            )
        else:
            summary = (
                f"Aap ka baseline response {baseline}s hai aur koi bara hesitation spike nahi. "
                "Raftaar theharav wali hai, is liye asal khatra khamoshi se zyada sochna hai, visible panic nahi."
            )
    return summary, baseline, hard


def _module2(
    assessment: dict[str, Any], dossier: dict[str, Any], lang: str
) -> dict[str, Any]:
    answers = assessment.get("answers", {})
    big = dossier.get("bigFiveAndGrit") or {}
    consistency = dossier.get("consistencyAudit") or {}

    self_score = 50
    if selected_option(answers, "Q13") == "A":
        self_score += 15
    if selected_option(answers, "Q14") == "A":
        self_score += 15
    if selected_option(answers, "Q17") == "A":
        self_score += 10
    if selected_option(answers, "Q22") == "A":
        self_score += 5
    self_score = _clamp(self_score, 20, 95)

    observed = 45
    observed += 15 if big.get("gritAndRecovery") == "High" else 8 if big.get("gritAndRecovery") == "Moderate" else 0
    observed += 10 if big.get("emotionalStability") == "High" else 5 if big.get("emotionalStability") == "Moderate" else 0
    observed += 10 if not consistency.get("contradictionsFound") else -12
    if float((dossier.get("behavioralTelemetry") or {}).get("averageResponseSeconds") or 30) <= 25:
        observed += 5
    observed = _clamp(observed, 20, 95)
    gap = abs(self_score - observed)

    rows: list[dict[str, str]] = []
    for qid in ("Q13", "Q14", "Q15"):
        key = selected_option(answers, qid)
        claim = _EN_OPTION[qid].get(key or "", "") if lang == "en" else _ROMAN_OPTION[qid].get(key or "", "")
        if not claim:
            continue
        if qid == "Q13":
            aligned = "Divergent" if consistency.get("contradictionsFound") else "Aligned"
            observed_trait = _pick(
                lang,
                "The open-ended examples do not yet prove the claimed routine." if aligned == "Divergent" else "Your examples and your stated routine agree.",
                "Khule jawabon se claimed routine sabit nahi hota." if aligned == "Divergent" else "Aap ke misaal aur bayan karda routine match karte hain.",
            )
        elif qid == "Q14":
            aligned = "Watch" if big.get("emotionalStability") == "Low" else "Aligned"
            observed_trait = _pick(
                lang,
                "Your answers and the wider pattern do not fully agree on pressure handling; treat this as a self-reported response to test, not a measured trait." if aligned == "Watch" else "Your answers suggest you try to build a new plan under pressure; this is a self-reported response, not a clinical measurement.",
                "Aap ke jawab aur baqi pattern dabaav sambhalne par mukammal match nahi karte; ise khud-bataya response samjhein, measured trait nahi." if aligned == "Watch" else "Aap ke jawab batate hain ke dabaav mein aap naya plan banane ki koshish karte/karti hain; yeh khud-bataya response hai, clinical measurement nahi.",
            )
        else:
            aligned = "Aligned" if selected_option(answers, "Q15") in {"A", "B"} else "Watch"
            observed_trait = _pick(
                lang,
                "You can absorb criticism and reuse it." if aligned == "Aligned" else "Criticism currently shuts down the conversation; practise a short response script.",
                "Aap tanqeed ko absorb kar ke istemal kar sakte hain." if aligned == "Aligned" else "Tanqeed abhi baat band kar deti hai; chhota response script practice karein.",
            )
        rows.append({"claim": claim, "observedTrait": observed_trait, "alignment": aligned, "question_id": qid})

    proof = _evidence_text(assessment, "Q20", "Q08", "Q16", limit=150)
    if proof:
        rows.append(
            {
                "claim": _pick(lang, "You describe real-world execution.", "Aap asli duniya ke amal ka zikr karte hain."),
                "observedTrait": proof,
                "alignment": "Aligned",
                "question_id": "Q20",
            }
        )
    q25 = selected_option(answers, "Q25")
    if q25:
        rows.append(
            {
                "claim": _EN_OPTION["Q25"].get(q25, "") if lang == "en" else _ROMAN_OPTION["Q25"].get(q25, ""),
                "observedTrait": _pick(
                    lang,
                    "Your Q25 answer mentions concern about family and social opinion. Consider this when weighing public-facing or family-visible career choices.",
                    "Aap ke Q25 jawab mein family aur samaaj ki raay ka zikr hai. Public-facing ya family ko nazar aane wale career faislon mein ise zaroor sochein.",
                ),
                "alignment": "Watch",
                "question_id": "Q25",
            }
        )
    return {
        "selfImageScore": self_score,
        "observedBehavioralScore": observed,
        "gapPercent": gap,
        "evidenceRows": rows[:6],
    }


def _module3(
    assessment: dict[str, Any],
    dossier: dict[str, Any],
    lang: str,
    knowledge: dict[str, Any],
    primary_deal: dict[str, Any],
    secondary_deal: dict[str, Any] | None,
) -> dict[str, Any]:
    fallback_title, fallback_deal, fallback_backup_title, fallback_backup_deal = _track(dossier)
    primary_deal_id = str(primary_deal.get("dealId") or fallback_deal)
    primary_title = str(primary_deal.get("dealName") or fallback_title)
    if secondary_deal:
        backup_deal_id = str(secondary_deal.get("dealId") or fallback_backup_deal)
        backup_title = str(secondary_deal.get("dealName") or fallback_backup_title)
    else:
        backup_deal_id = fallback_backup_deal
        backup_title = fallback_backup_title
    primary_match = _match_percent(dossier, primary_deal_id)
    backup_match = _match_percent(dossier, backup_deal_id, offset=-9)
    if backup_match >= primary_match:
        backup_match = _clamp(primary_match - 9, 35, 90)

    top = _top_code(dossier)
    second, _ = _second_for(dossier)
    vak = (dossier.get("vakSensoryChannel") or {}).get("primary", "Visual")
    primary_ctx = deal_context(primary_deal_id, knowledge)
    backup_ctx = deal_context(backup_deal_id, knowledge)

    if lang == "en":
        reasoning = (
            f"Your strongest RIASEC signal is {top} with {second} as support, and your learning channel is "
            f"{vak.replace('_', ' ').lower()}. This track uses that wiring daily instead of asking you to "
            "perform a personality that drains you."
        )
        trajectory = (
            f"2026-2027: enter through {', '.join(primary_ctx.get('entry_roles', [])[:2]) or 'a junior delivery role'}. "
            f"{primary_ctx.get('first_income', 'A focused service can produce a first paid result in weeks.')} "
            "Pakistan's digital demand is growing, but proof of work will beat certificates alone."
        )
        backup_reasoning = (
            f"{backup_title} is the backup because it still uses your {second} side without forcing the same daily "
            "psychological cost as the primary track."
        )
        backup_trajectory = (
            f"2026-2027: test this path with one small project or shadowing week before committing. "
            f"{backup_ctx.get('first_income', 'Keep it as a parallel experiment, not a scattered second identity.')}"
        )
    else:
        reasoning = (
            f"Aap ka sab se mazboot RIASEC signal {top} hai aur {second} support karta hai; learning channel "
            f"{vak.replace('_', ' ')} hai. Yeh track rozana usi wiring ko istemal karta hai, aisi personality "
            "perform karne ko nahi kehti jo aap ko thaka de."
        )
        trajectory = (
            f"2026-2027: {', '.join(primary_ctx.get('entry_roles', [])[:2]) or 'junior delivery role'} se shuru karein. "
            f"{primary_ctx.get('first_income', 'Ek focused service kuch hafton mein pehla paid result de sakti hai.')} "
            "Pakistan mein digital demand barh rahi hai, lekin sirf certificate ke bajaye kaam ka saboot jeetega."
        )
        backup_reasoning = (
            f"{backup_title} backup hai kyunki yeh aap ke {second} side ko istemal karta hai aur primary track "
            "jaisa rozana psychological cost nahi dalta."
        )
        backup_trajectory = (
            "2026-2027: commit karne se pehle ek chhota project ya shadowing week se ise test karein. "
            f"{backup_ctx.get('first_income', 'Ise parallel experiment rakhein, doosri scattered identity nahi.')}"
        )

    return {
        "primaryTrackTitle": primary_title,
        "primaryMatchPercent": primary_match,
        "primaryCognitiveReasoning": reasoning,
        "primaryTrajectory2026_2027": trajectory,
        "backupTrackTitle": backup_title,
        "backupMatchPercent": backup_match,
        "backupReasoning": backup_reasoning,
        "backupTrajectory": backup_trajectory,
    }


def _pathway_rows(
    category: str,
    degree_abroad: dict[str, Any],
    lang: str,
) -> list[dict[str, str]]:
    degree = bool(degree_abroad.get("degree"))
    abroad = bool(degree_abroad.get("abroad"))
    category_fit = str(
        content.category(category).get("pathway_fit_en")
        or "Use only if the daily work matches your wiring."
    )
    category_fit_roman = str(
        content.category(category).get("pathway_fit_roman")
        or "Sirf tab jab rozana ka kaam aap ki wiring se match kare."
    )

    degree_fit = (
        _pick(
            lang,
            "Your degree goal is valid: keep it and add a practical earning layer while you study.",
            "Aap ka degree goal sahi hai: ise rakhein aur parhai ke sath amli kamai ki layer add karein.",
        )
        if degree
        else _pick(
            lang,
            "Do not start a long degree only to delay the first earning experiment.",
            "Sirf pehla earning experiment talne ke liye lamba degree shuru na karein.",
        )
    )
    abroad_fit = (
        _pick(
            lang,
            "Your abroad goal is valid: build a remote-income and portfolio bridge before the visa decision.",
            "Aap ka abroad goal sahi hai: visa faisle se pehle remote income aur portfolio bridge banayein.",
        )
        if abroad
        else _pick(
            lang,
            "Do not treat an abroad plan as a rescue from a weak local earning model.",
            "Abroad plan ko kamzor local earning model se bachne ka sahara na samjhein.",
        )
    )

    if lang == "en":
        return [
            {
                "pathway": "Medical / Traditional",
                "fiveYearTimeline": "5-6 years for a professional degree, then licensure or house job.",
                "skillGap": "Long academic path plus documentation and practical digital literacy.",
                "estimatedCost": "High; confirm the official fee schedule of each institution.",
                "incomeGrowthTrajectory": "Delayed but stable once licensed.",
                "fitVerdict": f"{degree_fit} {category_fit}",
            },
            {
                "pathway": "Engineering / Corporate",
                "fiveYearTimeline": "4 years plus entry-level experience.",
                "skillGap": "Formal engineering base plus communication and portfolio proof.",
                "estimatedCost": "Medium to high; confirm official fee schedules.",
                "incomeGrowthTrajectory": "Stable salary ladder, slower upside than ownership.",
                "fitVerdict": f"{degree_fit} {category_fit}",
            },
            {
                "pathway": "Digital / AI Economy",
                "fiveYearTimeline": "3-12 months to first income; 2-3 years to senior delivery.",
                "skillGap": "One hard skill, AI leverage, positioning and client communication.",
                "estimatedCost": "Low to medium; tools and focused training.",
                "incomeGrowthTrajectory": "Fast early income, then leverage through systems and team.",
                "fitVerdict": (
                    "This is the strongest bridge for your wiring if you ship proof weekly. "
                    "2026 demand rewards analytical thinking, resilience and technological literacy."
                ),
            },
            {
                "pathway": "Business / Freelance",
                "fiveYearTimeline": "1-6 months to first client; 6-18 months to stable revenue.",
                "skillGap": "Offer clarity, sales, delivery quality and basic financial control.",
                "estimatedCost": "Low; mostly time and small test budget.",
                "incomeGrowthTrajectory": "Non-linear; high upside with ownership and repeat clients.",
                "fitVerdict": f"{abroad_fit} {category_fit}",
            },
        ]

    return [
        {
            "pathway": "Medical / Traditional",
            "fiveYearTimeline": "Professional degree ke liye 5-6 saal, phir licensure ya house job.",
            "skillGap": "Lamba academic raasta, documentation aur amli digital literacy.",
            "estimatedCost": "Zyada; har institution ka official fee schedule confirm karein.",
            "incomeGrowthTrajectory": "Der se shuru, license ke baad stable.",
            "fitVerdict": f"{degree_fit} {category_fit_roman}",
        },
        {
            "pathway": "Engineering / Corporate",
            "fiveYearTimeline": "4 saal plus entry-level experience.",
            "skillGap": "Formal engineering base, communication aur portfolio proof.",
            "estimatedCost": "Medium se high; official fee schedule confirm karein.",
            "incomeGrowthTrajectory": "Stable salary ladder, ownership se kam upside.",
            "fitVerdict": f"{degree_fit} {category_fit_roman}",
        },
        {
            "pathway": "Digital / AI Economy",
            "fiveYearTimeline": "Pehli kamai 3-12 mahine; senior delivery 2-3 saal.",
            "skillGap": "Ek hard skill, AI leverage, positioning aur client communication.",
            "estimatedCost": "Kam se medium; tools aur focused training.",
            "incomeGrowthTrajectory": "Jaldi early income, phir systems aur team se leverage.",
            "fitVerdict": (
                "Agar aap har hafte proof ship karein to yeh aap ki wiring ke liye sab se mazboot bridge hai. "
                "2026 demand analytical thinking, resilience aur technological literacy ko reward karti hai."
            ),
        },
        {
            "pathway": "Business / Freelance",
            "fiveYearTimeline": "Pehla client 1-6 mahine; stable revenue 6-18 mahine.",
            "skillGap": "Offer clarity, sales, delivery quality aur basic financial control.",
            "estimatedCost": "Kam; zyada tar waqt aur chhota test budget.",
            "incomeGrowthTrajectory": "Non-linear; ownership aur repeat clients se high upside.",
            "fitVerdict": f"{abroad_fit} {category_fit_roman}",
        },
    ]


def _traps(category: str, degree_abroad: dict[str, Any], lang: str) -> tuple[str, str, list[dict[str, str]]]:
    if category == "CATEGORY_2_STUCK_HUSTLER":
        trap_title = _pick(lang, "The Skill-Collector Loop", "Skill Collector Loop")
        traps = [
            (
                _pick(lang, "Learning another course instead of selling the current skill", "Naya course seekhna, maujooda skill bechna nahi"),
                _pick(lang, "It feels productive for 24 months while income stays near zero.", "24 mahine productive lagta hai jabke income zero ke qareeb rehti hai."),
            ),
            (
                _pick(lang, "Rebuilding the portfolio instead of talking to buyers", "Portfolio dobara banana, buyers se baat na karna"),
                _pick(lang, "Perfect proof never replaces five real buyer conversations.", "Perfect proof paanch asli buyer conversations ki jagah nahi le sakta."),
            ),
            (
                _pick(lang, "Waiting for confidence before raising the price", "Price barhane se pehle confidence ka intezar"),
                _pick(lang, "Underpricing trains the market to undervalue you and slows cash.", "Kam price market ko aap ki value kam samjhna sikhati hai aur cash slow karti hai."),
            ),
        ]
    elif category == "CATEGORY_3_BUSINESS_OWNER_PIVOT":
        trap_title = _pick(lang, "The Frustration Pivot", "Frustration Pivot")
        traps = [
            (
                _pick(lang, "Starting a brand-new business before auditing the current one", "Maujooda business audit kiye baghair naya business shuru karna"),
                _pick(lang, "It resets your learning curve and can waste 24 months of existing goodwill.", "Yeh learning curve reset karta hai aur 24 mahine ki existing goodwill zaya kar sakta hai."),
            ),
            (
                _pick(lang, "Competing on price to win back volume", "Volume wapis lene ke liye price par compete karna"),
                _pick(lang, "Margin erodes until the business is busy but not profitable.", "Margin khatam hota hai aur business busy hota hai magar profitable nahi."),
            ),
            (
                _pick(lang, "Adding services without fixing delivery or positioning", "Delivery ya positioning theek kiye baghair naye services add karna"),
                _pick(lang, "Complexity rises faster than profit and the team burns out.", "Complexity profit se tez barhti hai aur team thak jati hai."),
            ),
        ]
    else:
        trap_title = _pick(lang, "The 24-Month Explorer Trap", "24-Month Explorer Trap")
        traps = [
            (
                _pick(lang, "Collecting courses without shipping one real project", "Ek asli project ship kiye baghair courses collect karna"),
                _pick(lang, "You can spend 24 months 'preparing' and still have no proof.", "Aap 24 mahine 'tayyari' mein laga kar bhi bina proof reh sakte hain."),
            ),
            (
                _pick(lang, "Switching paths every few weeks when novelty fades", "Har kuch hafton mein raasta badalna jab novelty khatam ho"),
                _pick(lang, "No skill ever compounds because each restart resets the clock.", "Koi skill compound nahi hoti kyunki har restart clock reset karta hai."),
            ),
            (
                _pick(lang, "Waiting for perfect clarity before the first buyer conversation", "Pehli buyer conversation se pehle perfect clarity ka intezar"),
                _pick(lang, "Clarity comes from feedback, not from more thinking.", "Clarity feedback se aati hai, zyada sochne se nahi."),
            ),
        ]
    if degree_abroad.get("degree") or degree_abroad.get("abroad"):
        traps.append(
            (
                _pick(lang, "Treating the degree or visa as the only plan", "Degree ya visa ko sirf akela plan samajhna"),
                _pick(lang, "It can waste 24 months if the timeline slips and no earning skill was built.", "Agar timeline slip ho aur koi earning skill na bane to 24 mahine zaya ho sakte hain."),
            )
        )
    return trap_title, _pick(lang, "High Trap Risk", "High Trap Risk") if category != "CATEGORY_3_BUSINESS_OWNER_PIVOT" else _pick(lang, "Moderate Trap Risk", "Moderate Trap Risk"), [
        {"pathName": name, "whyWastes24Months": why} for name, why in traps[:3]
    ]


def _module6(
    assessment: dict[str, Any],
    dossier: dict[str, Any],
    category: str,
    lang: str,
    bank: dict[str, Any],
    primary_deal: dict[str, Any],
) -> dict[str, Any]:
    answers = assessment.get("answers", {})
    hours_key = selected_option(answers, "Q23")
    urgency = selected_option(answers, "Q21")
    mobile = selected_option(answers, "Q24") in {"B", "C"}
    courses = primary_deal.get("recommendedCourses") or primary_deal.get("courses") or []
    course_a = courses[0] if courses else "the core skill"
    course_b = courses[1] if len(courses) > 1 else "a second supporting skill"

    if lang == "en":
        months = [
            {
                "horizon": "Months 1-2",
                "goal": f"Build one sellable skill: {course_a}",
                "milestones": [
                    f"Finish the core lessons and build one small proof of work for {course_a}.",
                    "Talk to five potential buyers and record their exact objections.",
                    "Set a public profile or one-page offer that states one outcome.",
                ],
            },
            {
                "horizon": "Month 3",
                "goal": "Real-world proof and feedback",
                "milestones": [
                    "Deliver one small paid or unpaid pilot to create a case study.",
                    f"Add {course_b} only if it directly improves the offer.",
                    "Ask for one testimonial and one referral.",
                ],
            },
            {
                "horizon": "Months 4-6",
                "goal": "First paid income and positioning",
                "milestones": [
                    "Raise the price after the first proof and repeat the winning outreach.",
                    "Track leads, conversion and delivery time every week.",
                    "Choose scale, narrow the niche, or upgrade the skill based on evidence.",
                ],
            },
        ]
        if urgency == "A":
            months.insert(
                0,
                {
                    "horizon": "Days 1-30",
                    "goal": "Fast cash sprint",
                    "milestones": [
                        "Offer one small service at a clear entry price this week.",
                        "Run ten direct conversations and collect three paid commitments.",
                    ],
                },
            )
        if mobile:
            months[0]["milestones"].append("Keep every task phone-feasible; avoid PC-only software.")
        daily = {
            "A": [
                {"timeBlock": "Morning", "duration": "60 min", "focus": f"Core lesson and practice for {course_a}"},
                {"timeBlock": "Evening", "duration": "30 min", "focus": "One outreach message or portfolio update"},
            ],
            "B": [
                {"timeBlock": "Morning", "duration": "90 min", "focus": f"Core lesson and practice for {course_a}"},
                {"timeBlock": "Afternoon", "duration": "60 min", "focus": "Portfolio proof or client delivery"},
                {"timeBlock": "Evening", "duration": "45 min", "focus": "Outreach, follow-up and tracking"},
            ],
            "C": [
                {"timeBlock": "Morning", "duration": "2 hours", "focus": f"Deep practice for {course_a}"},
                {"timeBlock": "Late morning", "duration": "90 min", "focus": "Portfolio or paid delivery"},
                {"timeBlock": "Afternoon", "duration": "90 min", "focus": "Outreach and client conversations"},
                {"timeBlock": "Evening", "duration": "60 min", "focus": "Review metrics, refine offer, plan tomorrow"},
            ],
        }.get(hours_key or "", [
            {"timeBlock": "Daily", "duration": "60 min", "focus": f"Core lesson and practice for {course_a}"},
            {"timeBlock": "Daily", "duration": "30 min", "focus": "One outreach or portfolio action"},
        ])
        return {
            "dailyHoursLabel": _hours(assessment, bank, lang),
            "deviceCalibration": _device(assessment, bank, lang),
            "months": months,
            "dailyRoutine": daily,
        }

    months = [
        {
            "horizon": "Mahine 1-2",
            "goal": f"Ek sellable skill banayein: {course_a}",
            "milestones": [
                f"{course_a} ke core lessons mukammal karein aur ek chhota proof of work banayein.",
                "Paanch mumkin buyers se baat karein aur un ke asal objections likhein.",
                "Ek public profile ya one-page offer banayein jo ek wazeh outcome bataye.",
            ],
        },
        {
            "horizon": "Mahina 3",
            "goal": "Asli duniya ka proof aur feedback",
            "milestones": [
                "Ek chhota paid ya unpaid pilot deliver kar ke case study banayein.",
                f"{course_b} sirf tab add karein jab woh offer ko seedha behtar kare.",
                "Ek testimonial aur ek referral maangein.",
            ],
        },
        {
            "horizon": "Mahine 4-6",
            "goal": "Pehli paid income aur positioning",
            "milestones": [
                "Pehle proof ke baad price barhayein aur winning outreach repeat karein.",
                "Har hafte leads, conversion aur delivery time track karein.",
                "Evidence ke mutabiq scale karein, niche narrow karein, ya skill upgrade karein.",
            ],
        },
    ]
    if urgency == "A":
        months.insert(
            0,
            {
                "horizon": "Din 1-30",
                "goal": "Fast cash sprint",
                "milestones": [
                    "Is hafte ek chhota service wazeh entry price par offer karein.",
                    "Das seedhi conversations karein aur teen paid commitments lein.",
                ],
            },
        )
    if mobile:
        months[0]["milestones"].append("Har kaam phone par mumkin rakhein; PC-only software se bachein.")
    daily = {
        "A": [
            {"timeBlock": "Subah", "duration": "60 min", "focus": f"{course_a} ka core lesson aur practice"},
            {"timeBlock": "Shaam", "duration": "30 min", "focus": "Ek outreach message ya portfolio update"},
        ],
        "B": [
            {"timeBlock": "Subah", "duration": "90 min", "focus": f"{course_a} ka core lesson aur practice"},
            {"timeBlock": "Dopahar", "duration": "60 min", "focus": "Portfolio proof ya client delivery"},
            {"timeBlock": "Shaam", "duration": "45 min", "focus": "Outreach, follow-up aur tracking"},
        ],
        "C": [
            {"timeBlock": "Subah", "duration": "2 ghante", "focus": f"{course_a} ki deep practice"},
            {"timeBlock": "Dopahar se pehle", "duration": "90 min", "focus": "Portfolio ya paid delivery"},
            {"timeBlock": "Dopahar", "duration": "90 min", "focus": "Outreach aur client conversations"},
            {"timeBlock": "Shaam", "duration": "60 min", "focus": "Metrics review, offer refine, kal ka plan"},
        ],
    }.get(hours_key or "", [
        {"timeBlock": "Rozana", "duration": "60 min", "focus": f"{course_a} ka core lesson aur practice"},
        {"timeBlock": "Rozana", "duration": "30 min", "focus": "Ek outreach ya portfolio action"},
    ])
    return {
        "dailyHoursLabel": _hours(assessment, bank, lang),
        "deviceCalibration": _device(assessment, bank, lang),
        "months": months,
        "dailyRoutine": daily,
    }


def _module8(
    assessment: dict[str, Any],
    dossier: dict[str, Any],
    category: str,
    lang: str,
    degree_abroad: dict[str, Any],
    primary_deal: dict[str, Any],
    secondary_deal: dict[str, Any] | None,
) -> dict[str, Any]:
    courses = primary_deal.get("recommendedCourses") or primary_deal.get("courses") or []
    top = _top_code(dossier)
    second, _ = _second_for(dossier)
    vak = (dossier.get("vakSensoryChannel") or {}).get("primary", "Visual")
    dedicated = str(degree_abroad.get("dedicatedProfession") or "")
    hide = bool(dedicated)
    deal_items: list[dict[str, Any]] = []

    def make_item(deal: dict[str, Any], role: str) -> dict[str, Any]:
        deal_id = str(deal.get("dealId") or deal.get("id") or "")
        name = str(deal.get("dealName") or deal.get("name") or "")
        if lang == "en":
            reasons = [
                f"Matches your {top}/{second} profile and {vak.replace('_', ' ').lower()} learning channel.",
                f"Fits your device and time reality with {', '.join(courses[:2]) or 'a focused starter course'}.",
            ]
            notice = (
                f"Book a physical counseling visit at {INSTITUTE_METADATA['physicalCounselingCampus']} "
                "to confirm the current cohort, schedule and fee before enrolling."
            )
        else:
            reasons = [
                f"Aap ke {top}/{second} profile aur {vak.replace('_', ' ')} learning channel se match karta hai.",
                f"Aap ke device aur waqt ke mutabiq hai, shuruaat {', '.join(courses[:2]) or 'focused starter course'} se.",
            ]
            notice = (
                f"{INSTITUTE_METADATA['physicalCounselingCampus']} par physical counseling visit book karein "
                "taake current cohort, schedule aur fee confirm ho jaye."
            )
        return {
            "dealId": deal_id,
            "dealNumber": DEAL_NUMBER.get(deal_id, "01"),
            "title": name,
            "tierRole": role,
            "verifiedBadge": _pick(lang, "Smart Learning approved deal", "Smart Learning approved deal"),
            "durationBadge": _pick(lang, "Confirm current cohort schedule", "Current cohort schedule confirm karein"),
            "certificateBadge": _pick(lang, "Certificate on completion", "Completion par certificate"),
            "essentialReasons": reasons,
            "svVipNotice": notice,
        }

    if primary_deal:
        deal_items.append(make_item(primary_deal, "primary"))
    if secondary_deal:
        deal_items.append(make_item(secondary_deal, "complementary"))

    if lang == "en":
        why = (
            f"This deal turns your {top} wiring and {vak.replace('_', ' ').lower()} channel into a sellable service. "
            f"Start with {', '.join(courses[:2]) or 'the first core course'} and ship one proof before adding more."
        )
        outcomes = [
            f"A portfolio piece built on {courses[0] if courses else 'the core skill'}.",
            "One real buyer conversation and a clear first offer.",
            "A repeatable weekly routine that fits your actual hours.",
        ]
        directive = (
            "In the next seven days, finish the first two lessons and send five direct outreach messages "
            "with one small paid offer."
        )
        cert = "Certificate on completion — confirm the current terms with Smart Learning Institute."
        if dedicated:
            why = (
                f"Your {dedicated} path is respected. Keep it, and use this digital layer as a parallel earning "
                "and portfolio bridge so you are not financially dependent on one timeline."
            )
    else:
        why = (
            f"Yeh deal aap ki {top} wiring aur {vak.replace('_', ' ')} channel ko sellable service mein badalta hai. "
            f"Shuruaat {', '.join(courses[:2]) or 'pehle core course'} se karein aur zyada add karne se pehle ek proof ship karein."
        )
        outcomes = [
            f"{courses[0] if courses else 'core skill'} par bana ek portfolio piece.",
            "Ek asli buyer conversation aur wazeh pehla offer.",
            "Ek repeatable hafte wari routine jo aap ke asli waqt mein fit ho.",
        ]
        directive = (
            "Agle saat din mein pehle do lessons mukammal karein aur paanch seedhe outreach messages "
            "ek chhote paid offer ke sath bhejein."
        )
        cert = "Completion par certificate — current terms Smart Learning Institute se confirm karein."
        if dedicated:
            why = (
                f"Aap ka {dedicated} raasta izzat ke qabil hai. Ise rakhein aur is digital layer ko parallel earning "
                "aur portfolio bridge banayein taake aap ek timeline par financially depend na rahein."
            )

    return {
        "hideForDedicatedNonIt": hide,
        "dedicatedProfessionDetected": dedicated,
        "recommendedTrackTitle": str(primary_deal.get("dealName") or primary_deal.get("name") or ""),
        "durationLabel": _pick(lang, "Confirm current cohort schedule", "Current cohort schedule confirm karein"),
        "whyBestFit": why,
        "outcomes": outcomes,
        "certificateNote": cert,
        "solutionDirective": directive,
        "deals": deal_items,
    }


def _build_language(
    assessment: dict[str, Any],
    dossier: dict[str, Any],
    category_info: dict[str, Any],
    degree_abroad: dict[str, Any],
    knowledge: dict[str, Any],
    bank: dict[str, Any],
    lang: str,
) -> dict[str, Any]:
    category = category_info["category"]
    best = select_best_deals(dossier)
    primary_deal = best["primary"]
    secondary_deal = best["secondary"]

    temporal, baseline, hard = _temporal_summary(dossier, lang)
    clarity = _clarity_score(assessment, dossier)
    strengths = _strengths(assessment, dossier, lang)
    blind_spots = _blind_spots(assessment, dossier, category, lang)
    module2 = _module2(assessment, dossier, lang)
    module3 = _module3(
        assessment,
        dossier,
        lang,
        knowledge,
        primary_deal,
        secondary_deal,
    )
    module4 = {"rows": _pathway_rows(category, degree_abroad, lang)}
    trap_title, risk, traps = _traps(category, degree_abroad, lang)
    module6 = _module6(assessment, dossier, category, lang, bank, primary_deal)
    module8 = _module8(
        assessment,
        dossier,
        category,
        lang,
        degree_abroad,
        primary_deal,
        secondary_deal,
    )

    name = assessment.get("userName") or _pick(lang, "friend", "dost")
    guidance = category_guidance(category, knowledge)
    if lang == "en":
        greeting = f"Assalam-o-Alaikum, {name}. Your report is built from your 27 answers, not a template."
        bullets = [
            f"Stage: {category_info['label']}. {category_info['evidence']}",
            f"Core truth: {guidance.get('diagnosis', 'Your next step must match your real stage and resources.')}",
            f"Next move: {category_info['cta']}",
        ]
        assurance = (
            "Nothing here is promised. It is an evidence-based plan: one skill, one proof, one buyer conversation "
            "at a time. Review after seven days and adjust with real feedback."
        )
    else:
        greeting = f"Assalam-o-Alaikum, {name}. Yeh report aap ke 27 jawabon se bani hai, kisi template se nahi."
        bullets = [
            f"Stage: {category_info['label']}. {category_info['evidence']}",
            f"Asal baat: {guidance.get('diagnosis', 'Aap ka agla qadam aap ke asli stage aur wasail se match karna chahiye.')}",
            f"Agla qadam: {category_info['cta']}",
        ]
        assurance = (
            "Yahan koi pakka wada nahi. Yeh saboot par mabni plan hai: ek skill, ek proof, ek buyer conversation "
            "aik waqt mein. Saat din baad review karein aur asli feedback se adjust karein."
        )

    return {
        "module1": {
            "clarityScore": clarity,
            "coreStrengths": strengths,
            "blindSpots": blind_spots,
            "temporalDecayCurveSummary": temporal,
            "baselineSpeedSeconds": baseline,
            "hardQuestionSpeedSeconds": hard,
            "deviceCalibrationNote": _device(assessment, bank, lang),
        },
        "module2": module2,
        "module3": module3,
        "module4": module4,
        "module5": {
            "trapTitle": trap_title,
            "riskLevel": risk,
            "trapsToAvoid": traps,
        },
        "module6": module6,
        "module7": {
            "greetingHeader": greeting,
            "summaryBullets": bullets,
            "closingAssurance": assurance,
        },
        "module8": module8,
    }


def build_heuristic_report(assessment: dict[str, Any], bank: dict[str, Any]) -> dict[str, Any]:
    dossier = analyze_assessment(assessment, bank)
    category_info = route_category(assessment)
    degree_abroad = degree_abroad_signals(assessment)
    knowledge = load_knowledge()

    report = {
        "english": _build_language(
            assessment, dossier, category_info, degree_abroad, knowledge, bank, "en"
        ),
        "romanUrdu": _build_language(
            assessment, dossier, category_info, degree_abroad, knowledge, bank, "roman"
        ),
    }
    raw_report = report
    report = sanitize_obj(report)
    _restore_question_ids(raw_report, report)
    q = _answer_quality(assessment)
    quality_gate = {
        "status": "pass" if q["complete"] else ("warn" if q["answered"] >= 18 else "insufficient_evidence"),
        "confidence": q["confidence"],
        "answeredCount": q["answered"],
        "totalQuestions": q["total"],
        "missingCount": len(q["missing"]),
        "missingQuestions": q["missing"][:12],
        "weakQuestions": q["weak"][:12],
        "note": "Report generated from available answers. Missing/weak answers lower confidence; no answers were invented."
        if not q["complete"] else "All required answers present."
    }
    return {
        "engine": "heuristic",
        "provider": "rules",
        "qualityGate": quality_gate,
        "dossier": dossier,
        "category": category_info,
        "degreeAbroad": degree_abroad,
        "hardLocks": [sanitize_text(item) for item in hard_lock_summary(dossier)],
        "antiFit": anti_fit(category_info["category"], dossier, degree_abroad),
        "feasibility": feasibility_note(assessment, category_info["category"]),
        "report": report,
        "sources": source_urls(knowledge),
        "knowledgeEdition": knowledge.get("edition", "2026.12"),
        "generatedAt": datetime.now(timezone.utc).isoformat(),
    }


def _evidence_pack(assessment: dict[str, Any], bank: dict[str, Any]) -> list[dict[str, Any]]:
    key_q = {"Q01","Q03","Q08","Q12","Q16","Q20","Q23","Q24","Q25","Q27"}
    questions = {q.get("questionId"): q for q in (bank.get("questions") or []) if isinstance(q, dict)}
    answers = {a.get("questionId"): a for a in (assessment.get("answers") or []) if isinstance(a, dict)}
    pack = []
    for qid in ["Q01","Q02","Q03","Q04","Q05","Q06","Q07","Q08","Q09","Q10","Q11","Q12","Q13","Q14","Q15","Q16","Q17","Q18","Q19","Q20","Q21","Q22","Q23","Q24","Q25","Q26","Q27"]:
        a = answers.get(qid) or {}
        q = questions.get(qid) or {}
        selected = str(a.get("selectedOption") or "").strip()
        text = str(a.get("answerText") or "").strip()
        if not selected and not text:
            continue
        label = ""
        for opt in (q.get("options") or []):
            if isinstance(opt, dict) and str(opt.get("key")) == selected:
                label = str(opt.get("label") or ""); break
        item = {"q": qid, "sel": selected or None, "meaning": (label[:90] or None), "ans": (text[:180] or None), "sec": a.get("responseSeconds")}
        # drop empty keys
        pack.append({k:v for k,v in item.items() if v not in (None, "", [])})
    return pack


def _llm_user_prompt(
    assessment: dict[str, Any],
    dossier: dict[str, Any],
    category: dict[str, Any],
    degree_abroad: dict[str, Any],
    knowledge: dict[str, Any],
    bank: dict[str, Any],
) -> str:
    # Compact payload to fit small-model TPM limits (Groq on_demand). Keep evidence + anchors.
    compact_dossier = {
        "meta": (dossier.get("metaPrograms") or {}),
        "vak": (dossier.get("vakSensoryChannel") or {}),
        "riasec": (dossier.get("riasecProfile") or {}),
        "bigFive": (dossier.get("bigFiveAndGrit") or {}),
        "telemetry": (dossier.get("behavioralTelemetry") or {}),
        "hardLocks": (dossier.get("hardConflictConstraints") or {}),
    }
    deals = {k: {"name": (v or {}).get("name"), "outcomes": ((v or {}).get("outcomes") or [])[:2]} for k,v in (knowledge.get("deals") or {}).items() if k in ("D6","D7","D2","D3","D8")}
    prematch = dossier.get("smartLearningPreMatch") or {}
    recommendation = {
        "primaryDeal": prematch.get("primaryDealName"),
        "secondaryDeal": prematch.get("secondaryDealName"),
        "courses": (prematch.get("recommendedCourses") or [])[:6],
        "type": prematch.get("recommendationType"),
    }
    payload = {
        "user": {"name": assessment.get("userName"), "city": assessment.get("city"), "language": assessment.get("preferredLanguage")},
        "dossier": compact_dossier,
        "category": category,
        "degreeAbroad": degree_abroad,
        "deals": deals,
        "recommendation": recommendation,
        "evidencePack": _evidence_pack(assessment, bank),
    }
    schema_hint = {
        "english": {
            "verdict":"2-3 sentences: mirror their own words and name the core truth of their situation (the real 'why' behind the confusion).",
            "strengths":["strength 1 + the exact evidence from their answers","strength 2 + evidence","strength 3 + evidence"],
            "blindSpots":["risk 1 + why it happens + what it costs them","risk 2 + cause + cost"],
            "bestFitWhy":"2-4 sentences: why this top direction fits their nature, their evidence, and their real constraints.",
            "avoidWhy":"2-3 sentences: which directions will drain them and exactly why (tie to their fear/values).",
            "mismatchCost":"2-3 sentences: the concrete cost of choosing wrong for THIS person (time, confidence, money) — kind and clear.",
            "whyFitWorks":"2-3 sentences: why the recommended direction works with their real resources right now.",
            "skillGap":"2-3 sentences: the precise skill/asset gap to build first, and how they will know it is closing.",
            "solution":"3-4 sentences: the practical path to close that gap; include Smart Learning only as structured support (plan, guided practice, mentor feedback, accountability) — not sales.",
            "nextStep":"1-2 sentences: one specific action they can take within the next 48 hours.",
            "roadmap":["Month 1-2: what to learn + practice + first output","Month 3: real-world application / portfolio / internship","Month 4-6: client or earning step + how to sustain it"],
            "closing":"2-3 sentences: calm, dignified, hopeful close that respects their effort."
        },
        "romanUrdu": {
            "verdict":"2-3 jumlay: un ke apne alfaaz dohrayein aur unki soorat-e-haal ki asal wajah (confusion ke peechay kya hai) batayein.",
            "strengths":["taqat 1 + unke jawabon se theek saboot","taqat 2 + saboot","taqat 3 + saboot"],
            "blindSpots":["khatra 1 + kyun hota hai + iski qeemat","khatra 2 + wajah + nuqsan"],
            "bestFitWhy":"2-4 jumlay: yeh behtar raasta unki fitrat, saboot aur asli mashrootiyat se kyun match karta hai.",
            "avoidWhy":"2-3 jumlay: kaunsi simt unhein thaka degi aur theek kyun (unke khauf/qadron se jorein).",
            "mismatchCost":"2-3 jumlay: ghalat raaste ki asli qeemat (waqt, confidence, paisa) — narmi se magar saaf.",
            "whyFitWorks":"2-3 jumlay: tajweez karda raasta unke maujooda wasail ke saath ab kyun kaam karega.",
            "skillGap":"2-3 jumlay: sab se pehle kaunsi skill/asset bharni hai aur kaise pata chalega ke gap kam ho raha hai.",
            "solution":"3-4 jumlay: is gap ko bharne ka amli raasta; Smart Learning ka zikr sirf structured support (plan, guided practice, mentor feedback, accountability) ke tor par — sale nahi.",
            "nextStep":"1-2 jumlay: aglay 48 ghanton mein ek wazeh qadam.",
            "roadmap":["Maah 1-2: kya seekhna + practice + pehla output","Maah 3: asli istemal / portfolio / internship","Maah 4-6: client ya earning qadam + ise barqarar kaise rakhna"],
            "closing":"2-3 jumlay: pursukoon, izzat-dar aur umeed bhari duaaiya akhlaq."
        }
    }
    return (
        "Write a bilingual (English + Roman Urdu) career counseling report for THIS exact person. "
        "Return JSON ONLY with top-level keys english and romanUrdu (same keys in both).\n"
        "COUNSELING METHOD (apply in every field): (1) quote or paraphrase a specific detail from evidencePack "
        "(their goal, fear, past project, daily hours, device, city, or hesitation) -> (2) explain what it reveals "
        "about them (a real strength or a real risk) -> (3) give a concrete, practical next action. "
        "Never write advice that could fit anyone else.\n"
        "DEPTH: write like a counselor who has known them for years. Each text field = 2-4 full sentences, "
        "not a slogan. Strength/blind-spot items = 1-2 sentences each with the evidence behind them. "
        "Roadmap items = 1-2 sentences each naming what to learn, practice, and produce that month.\n"
        "HONESTY + HOPE: name the real risk plainly but kindly, then always show the way through it. No shaming.\n"
        "COHERENCE: solution, skillGap, bestFitWhy and nextStep must point to the actual recommended track in "
        "'recommendation' (primaryDeal + courses). Do not suggest a different product or an unrelated path.\n"
        "TONE: calm professional Pakistani counselor. No sales hype/discount/VIP/PKR/limited-offer. Mention Smart "
        "Learning only as the structured support for the exact gap you identified (clear plan, guided practice, "
        "mentor feedback, accountability) — never as an advertisement.\n"
        "BANNED WORDS: AI/LLM/model/pipeline/algorithm/system/template/module/code/generated, option codes "
        "A/B/C/D, Q-numbers. Do not repeat the device/hours sentence more than once.\n"
        "SCHEMA (write rich prose for every field):\n" + json.dumps(schema_hint, ensure_ascii=False) + "\n"
        "FACTS (do not invent anything beyond this):\n" + json.dumps(payload, ensure_ascii=False, separators=(',',':'))
    )


def _merge_value(base: Any, candidate: Any, path: str = "") -> Any:
    # Fields where LLM narrative should win over deterministic template (counseling voice).
    PREFER_CANDIDATE = {
        "temporalDecayCurveSummary","summaryParagraph","oneLineVerdict",
        "coreStrengths","blindSpots","claim","observedTrait","guidanceLine",
        "primaryCognitiveReasoning","primaryTrajectory2026_2027","backupReasoning","backupTrajectory",
        "realityCheck","verdictLine","skillGap","trapExplanation","trapAvoidanceAdvice",
        "consequenceIfIgnored","whyThisMatchesYou","recommendedNextStep","whyBestFit",
        "solutionDirective","greetingHeader","closingAssurance","summaryBullets",
        "goal","focus","timeBlock","focus","outcomes","archetype_three_line_summary",
        "why_your_track_wins","ai_and_skill_reality_note","motivational_driver",
        "zero_negativity_framing_note","mental_block_breaker","career_dna_sentence",
    }
    if isinstance(base, dict) and isinstance(candidate, dict):
        merged = dict(base)
        for key, value in candidate.items():
            if key in merged:
                merged[key] = _merge_value(merged[key], value, f"{path}.{key}" if path else key)
            else:
                merged[key] = value
        return merged
    if isinstance(base, list):
        if isinstance(candidate, list) and candidate:
            # If candidate list has dict/string items, prefer LLM content (keeps schema shape via recursion).
            if base and isinstance(base[0], dict) and isinstance(candidate[0], dict):
                merged_items = []
                for index in range(max(len(base), len(candidate))):
                    if index < len(base) and index < len(candidate):
                        merged_items.append(_merge_value(base[index], candidate[index], path))
                    elif index < len(candidate):
                        merged_items.append(candidate[index])
                    else:
                        merged_items.append(base[index])
                return merged_items
            if all(isinstance(item, str) for item in candidate):
                return candidate
        return base
    if isinstance(base, str):
        if isinstance(candidate, str) and candidate.strip():
            # prefer richer LLM narrative; keep base only when candidate is too thin
            key = path.split(".")[-1]
            if key in PREFER_CANDIDATE:
                return candidate.strip() if len(candidate.strip()) >= 12 else base
            return candidate.strip() if len(candidate.strip()) >= max(12, int(len(base)*0.5)) else base
        return base
    if isinstance(base, (int, float)):
        return candidate if isinstance(candidate, (int, float)) else base
    if isinstance(base, bool):
        return candidate if isinstance(candidate, bool) else base
    return candidate if candidate is not None else base


def _llm_source(data: dict[str, Any]) -> dict[str, Any]:
    source = data.get("report") if isinstance(data.get("report"), dict) else data
    if not isinstance(source, dict):
        raise CareerReportError("LLM returned no report object")
    return source


def _nonempty(value: Any, minimum: int = 8) -> bool:
    return isinstance(value, str) and len(value.strip()) >= minimum


def _backfill_evidence_question_ids(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    for row in rows:
        if row.get("question_id"):
            continue
        claim = str(row.get("claim") or "")
        for qid in ("Q13", "Q14", "Q15", "Q20", "Q25"):
            values = set(_EN_OPTION.get(qid, {}).values()) | set(_ROMAN_OPTION.get(qid, {}).values())
            if claim and claim in values:
                row["question_id"] = qid
                break
    return rows


def _restore_question_ids(pre_report: dict[str, Any], post_report: dict[str, Any]) -> None:
    """Re-apply structured question IDs removed by the prose sanitizer.

    ``sanitize_obj`` strips ``Q14``-style tokens from every string, which is
    correct for prose but erases the machine-readable ``question_id`` fields.
    Restore them by position from the pre-sanitized report.
    """
    for lang in ("english", "romanUrdu"):
        pre_rows = ((pre_report.get(lang) or {}).get("module2") or {}).get("evidenceRows") or []
        post_rows = ((post_report.get(lang) or {}).get("module2") or {}).get("evidenceRows") or []
        for before, after in zip(pre_rows, post_rows):
            if isinstance(before, dict) and isinstance(after, dict) and before.get("question_id"):
                after["question_id"] = str(before["question_id"])


def _coerce_narrative_to_modules(report: dict[str, Any]) -> dict[str, Any]:
    if not isinstance(report, dict): return report
    if isinstance(report.get("module1"), dict): return report
    if not any(k in report for k in ("verdict","bestFitWhy","solution","strengths")): return report
    strengths=[str(x).strip() for x in (report.get("strengths") or []) if str(x).strip()]
    blind=[str(x).strip() for x in (report.get("blindSpots") or []) if str(x).strip()]
    roadmap=[str(x).strip() for x in (report.get("roadmap") or []) if str(x).strip()]
    verdict=str(report.get("verdict") or "").strip(); best=str(report.get("bestFitWhy") or "").strip()
    avoid=str(report.get("avoidWhy") or "").strip(); mismatch=str(report.get("mismatchCost") or "").strip()
    fit=str(report.get("whyFitWorks") or "").strip(); gap=str(report.get("skillGap") or "").strip()
    sol=str(report.get("solution") or "").strip(); nxt=str(report.get("nextStep") or "").strip(); closing=str(report.get("closing") or "").strip()
    months=[]; labels=[("Month 1-2","Foundation"),("Month 3","Practice"),("Month 4-6","Earning start")]
    for i,lab in enumerate(labels): months.append({"horizon":lab[0],"goal":(roadmap[i] if i<len(roadmap) else lab[1]),"milestones":[roadmap[i]] if i<len(roadmap) else [lab[1]]})
    ev_rows=[
        {"claim":(strengths[0] if len(strengths)>0 else verdict or "Aap ki baat"),"observedTrait":(best or fit or "Jawabon se yeh strength nazar aati hai"),"alignment":"Aligned","careerImplication":(sol or "Isi ko skill mein badlein")},
        {"claim":(strengths[1] if len(strengths)>1 else "Aap ki mehnat"),"observedTrait":(fit or best or "Aap practical koshish karti/karte hain"),"alignment":"Aligned","careerImplication":"Isko rozana practice se joren"},
        {"claim":(blind[0] if len(blind)>0 else "Dar / confusion"),"observedTrait":(mismatch or avoid or "Direction clear na ho to energy waste hoti hai"),"alignment":"Watch","careerImplication":"Clear plan aur guidance se control karein"},
        {"claim":"Goal aur resources","observedTrait":gap or "Skill gap ko step-by-step bharna hoga","alignment":"Watch","careerImplication":nxt or "Pehla chhota qadam tay karein"},
    ]
    traps=[
        {"pathName":"Direction ke baghair course hopping","whyWastes24Months":avoid or mismatch or "Bina direction ke mehnat bikhar jati hai","trapAvoidanceAdvice":nxt or "Ek skill, ek plan, 90 din","consequenceIfIgnored":mismatch or "Waqt aur confidence dono kam honge"},
        {"pathName":"Sirf sochna, practice na karna","whyWastes24Months":"Skill bina practice ke income nahi banti","trapAvoidanceAdvice":sol or "Guided practice aur feedback lein","consequenceIfIgnored":"Progress ruk jati hai"},
    ]
    rows=[
        {"pathway":"Digital / AI Economy","fiveYearTimeline":"3-6 months skill base, 6-12 months earning growth","skillGap":gap or "Practical digital skill + consistency","estimatedCost":"Low to medium (skill-based)","salaryExpectation2026":"Skill and consistency based","realityCheck":fit or best,"verdictLine":nxt or closing or "Best fit to start"},
        {"pathway":"Business / Freelance","fiveYearTimeline":"3-9 months to first clients","skillGap":gap or "Offer + communication + practice","estimatedCost":"Low startup","salaryExpectation2026":"Project/client based","realityCheck":sol or best,"verdictLine":"Practical backup"},
        {"pathway":"Engineering / Corporate","fiveYearTimeline":"Degree + 1-2 years entry growth","skillGap":"Formal degree + structured technical path","estimatedCost":"Medium to high","salaryExpectation2026":"Stable but slower start","realityCheck":"Only if you truly want structured study path","verdictLine":"Consider only if aligned"},
        {"pathway":"Medical / Traditional","fiveYearTimeline":"5+ years study/training","skillGap":"Long academic commitment","estimatedCost":"High","salaryExpectation2026":"Long-term but delayed","realityCheck":avoid or mismatch or "High cost of mismatch if chosen under pressure","verdictLine":"Avoid as pressure choice"},
    ]
    return {
        "module1":{"clarityScore":0,"coreStrengths":(strengths+["Aap mehnat karne ko tayyar hain","Aap seekh kar aage barhna chahti/chaahte hain","Aap apni behtari chahti/chaahte hain"])[:3],"blindSpots":(blind+["Direction clear na hone se confusion hoti hai","Akelay chalne se rukawat aati hai"])[:2],"temporalDecayCurveSummary":verdict or fit or best or "Aap ki baaton se potential saaf hai; bas clear direction chahiye.","baselineSpeedSeconds":0,"hardQuestionSpeedSeconds":0,"deviceCalibrationNote":"Jo device aur time aap ne bataya, usi se shuruat mumkin hai."},
        "module2":{"selfImageScore":0,"observedBehavioralScore":0,"gapPercent":0,"verdictLine":verdict,"realityCheck":mismatch or fit,"evidenceRows":ev_rows},
        "module3":{"primaryTrackTitle":"Recommended path","primaryMatchPercent":0,"primaryCognitiveReasoning":best or fit or verdict,"primaryTrajectory2026_2027":fit or best or "Skill + practice se growth mumkin hai.","backupTrackTitle":"Backup path","backupMatchPercent":0,"backupReasoning":fit or best or "Second practical option.","backupTrajectory":"Support skill ke saath grow kare."},
        "module4":{"rows":rows},
        "module5":{"trapTitle":"Wrong-direction trap","riskLevel":"Medium","trapExplanation":(mismatch + (" " + avoid if avoid else "")).strip() or avoid or "Ghalat direction mehnat ko thaka deti hai.","trapsToAvoid":traps},
        "module6":{"dailyHoursLabel":"Daily focused time (as shared)","deviceCalibration":"Use available device consistently","months":months,"dailyRoutine":[{"timeBlock":"Daily","duration":"Focused block","focus":gap or "Skill practice"}]},
        "module7":{"greetingHeader":"","summaryBullets":[x for x in [verdict,best,sol,closing] if x][:4] or ["Aap ke jawab se potential saaf hai."],"closingAssurance":closing or nxt or "Sahi qadam aur support se aap aage barh sakti/sakte hain."},
        "module8":{"recommendedTrackTitle":"Recommended path","durationLabel":"3-6 months foundation","whyBestFit":best or fit or verdict,"outcomes":[nxt or "Clear direction", sol or "Guided practice and confidence"],"certificateNote":"Completion certificate (where applicable)","solutionDirective":sol or nxt or "Clear plan aur guided practice se shuru karein.","deals":[{"title":"Recommended path","tierRole":"primary","verifiedBadge":"","durationBadge":"3-6 months","certificateBadge":"","svVipNotice":"","priceLabel":"","bestFor":["Students needing direction"],"essentialReasons":[sol or "Structured support"],"supportingReasons":[nxt or "Clear next step"]},{"title":"Support option","tierRole":"complementary","verifiedBadge":"","durationBadge":"","certificateBadge":"","svVipNotice":"","priceLabel":"","bestFor":["Extra support"],"essentialReasons":["Build confidence"],"supportingReasons":["Practice with feedback"]}]}
    }


def _validate_llm_report(data: dict[str, Any], assessment: dict[str, Any]) -> None:
    source = _llm_source(data)
    errors: list[str] = []
    name = str(assessment.get("userName") or "").strip()
    first_name = name.split()[0] if name else ""

    for language in ("english", "romanUrdu"):
        report = source.get(language)
        if not isinstance(report, dict):
            errors.append(f"{language}: missing language object")
            continue
        missing = [module for module in _PROSE_MODULES if not isinstance(report.get(module), dict)]
        if missing:
            errors.append(f"{language}: missing {', '.join(missing)}")
            continue

        module1 = report["module1"]
        strengths = module1.get("coreStrengths")
        blind_spots = module1.get("blindSpots")
        if not isinstance(strengths, list) or len(strengths) < 3:
            errors.append(f"{language}: module1 needs 3 coreStrengths")
        if not isinstance(blind_spots, list) or len(blind_spots) < 2:
            errors.append(f"{language}: module1 needs 2 blindSpots")
        if not _nonempty(module1.get("temporalDecayCurveSummary"), 20):
            errors.append(f"{language}: module1 temporal summary is too thin")
        if not _nonempty(module1.get("deviceCalibrationNote"), 12):
            errors.append(f"{language}: module1 device note is too thin")

        module2 = report["module2"]
        rows = module2.get("evidenceRows")
        if not isinstance(rows, list) or len(rows) < 4:
            errors.append(f"{language}: module2 needs 4 evidenceRows")
        else:
            for index, row in enumerate(rows):
                if not isinstance(row, dict) or not _nonempty(row.get("claim"), 5) or not _nonempty(
                    row.get("observedTrait"), 5
                ):
                    errors.append(f"{language}: module2 row {index + 1} is incomplete")
                if row.get("alignment") not in {"Aligned", "Divergent", "Watch"}:
                    errors.append(f"{language}: module2 row {index + 1} has invalid alignment")

        module3 = report["module3"]
        for key in (
            "primaryTrackTitle",
            "primaryCognitiveReasoning",
            "primaryTrajectory2026_2027",
            "backupTrackTitle",
            "backupReasoning",
            "backupTrajectory",
        ):
            if not _nonempty(module3.get(key), 10):
                errors.append(f"{language}: module3 {key} is too thin")

        module4 = report["module4"]
        pathway_rows = module4.get("rows")
        if not isinstance(pathway_rows, list) or len(pathway_rows) < 4:
            errors.append(f"{language}: module4 needs 4 pathway rows")
        else:
            # normalize common LLM name variants, then enforce canonical 4 pathways
            canon = {p.lower(): p for p in _PATHWAYS}
            aliases = {
                'medical / traditional': 'Medical / Traditional','medical/traditional': 'Medical / Traditional',
                'engineering / corporate': 'Engineering / Corporate','engineering/corporate': 'Engineering / Corporate',
                'digital / ai economy': 'Digital / AI Economy','digital/ai economy': 'Digital / AI Economy','digital economy': 'Digital / AI Economy','digital / ai': 'Digital / AI Economy',
                'business / freelance': 'Business / Freelance','business/freelance': 'Business / Freelance','freelance / business': 'Business / Freelance','business & freelance': 'Business / Freelance'
            }
            for row in pathway_rows:
                if isinstance(row, dict):
                    rawp = str(row.get('pathway') or '').strip()
                    key = rawp.lower()
                    if key in aliases: row['pathway'] = aliases[key]
                    elif key in canon: row['pathway'] = canon[key]
            seen = {str(row.get("pathway")) for row in pathway_rows if isinstance(row, dict)}
            if not set(_PATHWAYS).issubset(seen):
                errors.append(f"{language}: module4 must use the four approved pathway names")
            for index, row in enumerate(pathway_rows):
                if not isinstance(row, dict):
                    errors.append(f"{language}: module4 row {index + 1} missing")
                    continue
                if not _nonempty(row.get("fitVerdict"), 5):
                    row['fitVerdict'] = row.get('fitVerdict') or row.get('verdict') or ('Achi fit agar focused execution ho.' if language=='romanUrdu' else 'Good fit with focused execution.')

        module5 = report["module5"]
        traps = module5.get("trapsToAvoid")
        if not isinstance(traps, list) or len(traps) < 2:
            errors.append(f"{language}: module5 needs 2 trapsToAvoid")
        else:
            for index, trap in enumerate(traps):
                if not isinstance(trap, dict) or not _nonempty(trap.get("pathName"), 5) or not _nonempty(
                    trap.get("whyWastes24Months"), 15
                ):
                    errors.append(f"{language}: module5 trap {index + 1} is incomplete")

        module6 = report["module6"]
        months = module6.get("months")
        routine = module6.get("dailyRoutine")
        if not isinstance(months, list) or len(months) < 1:
            errors.append(f"{language}: module6 needs month blocks")
        if not isinstance(routine, list) or len(routine) < 1:
            errors.append(f"{language}: module6 needs a daily routine")
        if not _nonempty(module6.get("dailyHoursLabel"), 3):
            errors.append(f"{language}: module6 dailyHoursLabel is missing")
        if not _nonempty(module6.get("deviceCalibration"), 5):
            errors.append(f"{language}: module6 deviceCalibration is missing")

        module7 = report["module7"]
        bullets = module7.get("summaryBullets")
        if not isinstance(bullets, list) or len(bullets) < 3:
            errors.append(f"{language}: module7 needs 3 summaryBullets")
        if not _nonempty(module7.get("greetingHeader"), 8):
            module7['greetingHeader'] = (f"Assalam-o-Alaikum, {name}." if name else "Assalam-o-Alaikum.")
        if not _nonempty(module7.get("closingAssurance"), 15):
            errors.append(f"{language}: module7 closing assurance is missing")
        greeting = str(module7.get("greetingHeader") or "")
        if name and name not in greeting and first_name not in greeting:
            errors.append(f"{language}: module7 greeting must use the user's name")

        module8 = report["module8"]
        for key in ("whyBestFit", "certificateNote", "solutionDirective"):
            if not _nonempty(module8.get(key), 12):
                errors.append(f"{language}: module8 {key} is too thin")
        outcomes = module8.get("outcomes")
        if not isinstance(outcomes, list) or len(outcomes) < 2:
            errors.append(f"{language}: module8 needs 2 outcomes")

    prose = json.dumps(source, ensure_ascii=False)
    lowered = prose.lower()
    if "template" in lowered:
        errors.append("visible prose mentions 'template'")
    # hard bugs: sanitize then re-check (don't fail on soft/false positives)
    if report_has_bugs(source):
        cleaned = sanitize_obj(source)
        if report_has_bugs(cleaned):
            errors.append("visible prose contains raw option codes, internal tags or duplicated words")
        elif isinstance(source, dict):
            source.clear(); source.update(cleaned)

    if errors:
        unique = list(dict.fromkeys(errors))
        raise CareerReportError("; ".join(unique[:14]))


def _overlay_authoritative(
    authoritative: dict[str, Any], prose: dict[str, Any]
) -> dict[str, Any]:
    merged = {
        "english": _merge_value(authoritative["english"], prose.get("english") or {}),
        "romanUrdu": _merge_value(authoritative["romanUrdu"], prose.get("romanUrdu") or {}),
    }
    for language in ("english", "romanUrdu"):
        base = authoritative[language]
        target = merged[language]
        for key in ("clarityScore", "baselineSpeedSeconds", "hardQuestionSpeedSeconds"):
            target["module1"][key] = base["module1"][key]
        for key in ("selfImageScore", "observedBehavioralScore", "gapPercent"):
            target["module2"][key] = base["module2"][key]
        for key in (
            "primaryTrackTitle",
            "primaryMatchPercent",
            "backupTrackTitle",
            "backupMatchPercent",
        ):
            target["module3"][key] = base["module3"][key]
        for key in ("trapTitle", "riskLevel"):
            target["module5"][key] = base["module5"][key]
        for key in ("dailyHoursLabel", "deviceCalibration"):
            target["module6"][key] = base["module6"][key]
        for key in (
            "hideForDedicatedNonIt",
            "dedicatedProfessionDetected",
            "recommendedTrackTitle",
            "durationLabel",
            "deals",
        ):
            target["module8"][key] = base["module8"][key]

        factual = {str(row.get("pathway")): row for row in base["module4"].get("rows", [])}
        for row in target["module4"].get("rows", []):
            source_row = factual.get(str(row.get("pathway")))
            if source_row:
                row["fiveYearTimeline"] = source_row.get("fiveYearTimeline", "")
                row["estimatedCost"] = source_row.get("estimatedCost", "")
    return sanitize_obj(merged)


def _llm_anchors(result: dict[str, Any]) -> dict[str, Any]:
    english = result["report"]["english"]
    return {
        "category": result["category"],
        "degreeAbroad": result["degreeAbroad"],
        "hardLocks": result["hardLocks"],
        "antiFit": result["antiFit"],
        "feasibility": result["feasibility"],
        "scores": {
            "clarity": english["module1"]["clarityScore"],
            "baselineSeconds": english["module1"]["baselineSpeedSeconds"],
            "hardQuestionSeconds": english["module1"]["hardQuestionSpeedSeconds"],
            "selfImage": english["module2"]["selfImageScore"],
            "observed": english["module2"]["observedBehavioralScore"],
            "gap": english["module2"]["gapPercent"],
        },
        "primaryDeal": english["module8"]["deals"][0] if english["module8"]["deals"] else None,
        "complementaryDeal": (
            english["module8"]["deals"][1] if len(english["module8"]["deals"]) > 1 else None
        ),
        "trap": {
            "title": english["module5"]["trapTitle"],
            "riskLevel": english["module5"]["riskLevel"],
        },
        "dailyHours": english["module6"]["dailyHoursLabel"],
        "device": english["module6"]["deviceCalibration"],
    }


async def analyze_career(
    assessment: dict[str, Any], bank: dict[str, Any], *, use_llm: bool = True
) -> dict[str, Any]:
    result = build_heuristic_report(assessment, bank)
    if not use_llm:
        return result

    settings = get_settings()
    if not settings.has_any_llm:
        raise NoLLMConfigured(
            "Career reports require a live LLM provider. Configure GROQ_API_KEY, "
            "GEMINI_API_KEY or OPENROUTER_API_KEY on the backend."
        )

    base_prompt = _llm_user_prompt(
        assessment,
        result["dossier"],
        result["category"],
        result["degreeAbroad"],
        load_knowledge(),
        bank,
    )
    voice_seed = f"{assessment.get('sessionId') or 'session'}:{uuid.uuid4().hex[:12]}"
    prompt = (
        base_prompt
        + "\n\nDETERMINISTIC ANCHORS (must match exactly; write fresh prose around them):\n"
        + json.dumps(_llm_anchors(result), ensure_ascii=False, indent=2)
        + f"\n\nVOICE SEED: {voice_seed}\n"
    )
    system_prompt = (
        "UNIQUE-REPORT MANDATE: write a fresh, deeply personal career counseling report for this exact person "
        "(not sales, not generic, not a template). "
        "You are a calm, experienced Pakistani career counselor who has personally guided hundreds of students. "
        "Return JSON only with top-level keys english and romanUrdu. Each language object must use exactly the flat "
        "schema keys shown in the prompt (verdict, strengths, blindSpots, bestFitWhy, avoidWhy, mismatchCost, "
        "whyFitWorks, skillGap, solution, nextStep, roadmap, closing). "
        "In every module: reflect the person's own words/evidence -> explain what it really means (a genuine strength or a genuine risk) "
        "-> give a specific, practical next action. Use evidencePack details (goal, fear, past project, hours, device, city, hesitation) "
        "and never write advice that could apply to anyone else. "
        "Depth over brevity: 2-4 full sentences per field; strength/blind-spot items 1-2 sentences with the evidence behind them; "
        "roadmap items name what to learn, practice, and produce in each period. "
        "Tone: respectful, honest, hopeful, no shaming. No sales hype/discount/VIP/PKR/limited-offer. Mention Smart Learning only "
        "as structured support for the exact gap you identified (clear plan, guided practice, mentor feedback, accountability). "
        "BANNED: AI/LLM/model/pipeline/algorithm/system/template/module/code/generated, option codes A/B/C/D, Q-numbers. "
        "Do not repeat the device/hours sentence. Match the 6-phase meaning: identity+VAK+confidence+verdict; evidence strengths/"
        "blind spots/self-vs-observed; best-fit vs avoid+why; mismatch cost vs why fit works; resource reality+skill gap; "
        "recommended solution+6-month roadmap+clear next step."
    )
    last_error = ""
    for attempt in range(2):
        try:
            data, provider = await call_json(system_prompt, prompt, temperature=0.82)
        except NoLLMConfigured:
            raise
        except Exception as exc:
            last_error = str(exc)[:500]
            if attempt == 1:
                break
            prompt = (
                base_prompt
                + "\n\nDETERMINISTIC ANCHORS:\n"
                + json.dumps(_llm_anchors(result), ensure_ascii=False, indent=2)
                + f"\n\nVOICE SEED: {voice_seed}\n"
                + "\nThe previous provider call failed. Retry once and return valid JSON only."
            )
            continue

        try:
            source = _llm_source(data)
            # coerce compact narrative (if model returned short form) into module-shaped content
            if isinstance(source.get("english"), dict):
                source["english"] = _coerce_narrative_to_modules(source["english"])
            # if model omitted romanUrdu, mirror english (renderer uses selected language; keeps it safe)
            if not isinstance(source.get("romanUrdu"), dict) and isinstance(source.get("english"), dict):
                source["romanUrdu"] = json.loads(json.dumps(source["english"]))
            if isinstance(source.get("romanUrdu"), dict):
                source["romanUrdu"] = _coerce_narrative_to_modules(source["romanUrdu"])
            _validate_llm_report({"english":source.get("english"),"romanUrdu":source.get("romanUrdu")}, assessment)
            result["report"] = _overlay_authoritative(result["report"], source)
            result["engine"] = "llm-agent"
            result["provider"] = provider
            result["llmModel"] = provider
            result["narrativeSeed"] = voice_seed
            result["generatedAt"] = datetime.now(timezone.utc).isoformat()
            # Refresh fullReport so PDF reflects counseling narrative (sequence/style unchanged)
            try:
                merged = result["report"]
                fr = result.get("fullReport") or {}
                dossier_obj = result.get("dossier") or {}
                en = merged.get("english") if isinstance(merged.get("english"), dict) else {}
                ru = merged.get("romanUrdu") if isinstance(merged.get("romanUrdu"), dict) else {}
                fr["english"] = build_full_report(assessment, dossier_obj, "en", report=en, deterministic=(fr.get("english") or {}), personalize=True)
                fr["romanUrdu"] = build_full_report(assessment, dossier_obj, "roman", report=ru, deterministic=(fr.get("romanUrdu") or {}), personalize=True)
                result["fullReport"] = fr
                result["fullReportEnglish"] = fr.get("english")
                result["fullReportRomanUrdu"] = fr.get("romanUrdu")
            except Exception:
                pass
            return result
        except CareerReportError as exc:
            last_error = str(exc)
            if attempt == 1:
                break
            prompt = (
                base_prompt
                + "\n\nDETERMINISTIC ANCHORS:\n"
                + json.dumps(_llm_anchors(result), ensure_ascii=False, indent=2)
                + f"\n\nVOICE SEED: {voice_seed}\n"
                + "\nYour previous JSON failed these checks:\n"
                + last_error
                + "\n\nReturn a fully corrected JSON. Rewrite every visible sentence fresh; "
                + "do not reuse the previous wording."
            )

    raise CareerReportError(
        "The career agent could not produce a valid unique LLM report after repair. "
        + last_error[:500]
    )

