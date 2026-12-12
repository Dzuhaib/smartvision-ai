"""Deterministic IdeaEightModuleLangContent builder.

Mirrors `buildBaselineDualReport` (idea mode) from
`src/services/geminiService.ts` using the Python heuristic verdict so the backend
emits the exact `IdeaEightModuleLangContent` JSON (intelligenceReport.ts).
"""

from __future__ import annotations

import re
from typing import Any

from .heuristics import build_heuristic_verdict
from .career.catalog import DEALS, DEAL_NUMBER
from .career import content as _content

_CAPITAL_RE = re.compile(r"[\d,]+")


def _defaults() -> dict[str, Any]:
    return _content.idea_defaults()


def _limits() -> dict[str, Any]:
    return _content.limits()


def _bi(value: Any, lang: str) -> str:
    if isinstance(value, dict):
        return str(value.get(lang) or value.get("en") or value.get("roman") or "")
    return str(value or "")


def _as_text(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, str):
        return value.strip()
    if isinstance(value, (int, float)):
        return str(value)
    if isinstance(value, dict):
        for key in ("answerValue", "answer", "text", "value", "roman", "en"):
            if key in value:
                return _as_text(value[key])
        return ""
    if isinstance(value, (list, tuple)):
        return ", ".join(_as_text(item) for item in value if item is not None).strip()
    return str(value).strip()


def _answer(answers: dict[str, Any], key: str) -> str:
    direct = _as_text(answers.get(key))
    if direct:
        return direct
    details = answers.get("ideaDetails")
    if isinstance(details, dict) and key in details:
        return _as_text(details[key])
    return ""


def _text(answers: dict[str, Any], *keys: str) -> str:
    return " ".join(part for part in (_answer(answers, key) for key in keys) if part).strip()


def parse_capital_bracket_pkr(raw: str) -> int:
    text = (raw or "").lower()
    if "50 lakh rupay se zyada" in text or "50 lakh se zyada" in text:
        return 6_000_000
    if "20 se 50" in text:
        return 3_000_000
    if "5 se 20" in text:
        return 1_200_000
    if "1 se 5" in text:
        return 300_000
    if "1 lakh rupay se kam" in text or "1 lakh se kam" in text or "1 lac" in text:
        return 75_000
    if "500,000" in text or "500k" in text:
        return 500_000
    if "200,000" in text or "2 lac" in text:
        return 200_000
    if "100,000" in text or "50,000" in text:
        return 80_000
    if "25,000" in text or "20,000" in text or "10,000" in text:
        return 25_000
    if (
        "zero" in text
        or "dastiyab nahi" in text
        or "no budget" in text
        or "bina" in text
    ):
        return 5_000
    return 50_000


def _clamp(value: float, low: int = 0, high: int = 100) -> int:
    return int(max(low, min(high, round(value))))


def _collect_speeds(answers: dict[str, Any]) -> list[float]:
    speeds: list[float] = []
    details = answers.get("ideaDetails")
    if isinstance(details, dict):
        for item in details.values():
            if isinstance(item, dict):
                value = item.get("responseTimeSeconds") or item.get("response_time_seconds")
                try:
                    seconds = float(value)
                except (TypeError, ValueError):
                    continue
                if seconds > 0:
                    speeds.append(seconds)
    for item in answers.values():
        if not isinstance(item, dict):
            continue
        value = item.get("responseTimeSeconds") or item.get("response_time_seconds")
        try:
            seconds = float(value)
        except (TypeError, ValueError):
            continue
        if seconds > 0:
            speeds.append(seconds)
    return speeds


def _timing(answers: dict[str, Any]) -> dict[str, Any]:
    speeds = _collect_speeds(answers)
    half = max(1, len(speeds) // 2)
    first = speeds[:half]
    second = speeds[half:]

    def avg(values: list[float], fallback: int) -> int:
        return round(sum(values) / len(values)) if values else fallback

    baseline = avg(first, 8)
    hard = avg(second, 14)
    pattern = "Consistent Deliberate"
    if hard - baseline >= 5:
        pattern = "Fast-then-Slow"
    elif baseline - hard >= 4 or (len(speeds) > 2 and hard <= 4):
        pattern = "Slow-then-Fast Impulsive"
    return {
        "baselineSpeedSeconds": baseline,
        "hardQuestionSpeedSeconds": hard,
        "temporalDecayPattern": pattern,
    }


def _pick_track(answers: dict[str, Any]) -> str:
    hay = " ".join(
        _text(answers, key)
        for key in (
            "coreBusinessIdea",
            "businessModelFormat",
            "ideaCategory",
            "existingAssets",
            "thirtyDayActionPlan",
        )
    ).lower()
    if re.search(
        r"\b(shopify|e-?commerce|store|cloth\w*|brand|product\w*|dropship\w*|retail|food|kitchen)\b",
        hay,
    ):
        return "Shopify E-Commerce & Dropshipping"
    if re.search(
        r"\b(video|reels?|tiktok|youtube|content|creator|media|editing|podcast|design)\b",
        hay,
    ):
        return "Short-Form Video & Commercial Content"
    if re.search(
        r"\b(ai|agents?|automation|saas|software|chatbot|tech|crm|freelanc\w*|agency)\b",
        hay,
    ):
        return "AI Agents & Business Automation"
    return "Meta & TikTok Performance Ads"


def _category_flags(answers: dict[str, Any]) -> dict[str, bool]:
    hay = " ".join(
        _text(answers, key)
        for key in (
            "coreBusinessIdea",
            "ideaSummary",
            "ideaCategory",
            "businessModelFormat",
            "customerPainPoint",
            "existingAssets",
            "founderWeaknessesAndGaps",
            "thirtyDayActionPlan",
            "targetMarketScope",
            "initialCapitalBracket",
        )
    ).lower()
    return {
        "ecom": bool(
            re.search(
                r"\b(shopify|e-?commerce|store|shop|shopping|cloth\w*|brand|product\w*|dropship\w*|retail|daraz|food|kitchen|physical)\b",
                hay,
            )
        ),
        "tech": bool(
            re.search(
                r"\b(ai|agents?|automation|saas|software|chatbot|tech|crm|system|systems|workflow|app|apps|agency)\b",
                hay,
            )
        ),
        "media": bool(
            re.search(
                r"\b(video|reels?|tiktok|youtube|content|creator|media|editing|podcast|brand|social|graphic|design)\b",
                hay,
            )
        ),
        "service": bool(
            re.search(
                r"\b(services?|consult\w*|agency|freelanc\w*|b2b|clients?|sales|marketing|ads|leads?)\b|real estate",
                hay,
            )
        ),
    }


def _pivot(flags: dict[str, bool], lang: str) -> tuple[str, str]:
    if flags["ecom"]:
        title = "Zero-Inventory Sample Reel & Pre-Order MVP Formula"
        summary = (
            "Bulk inventory ya dukaan rent par paisa phansane ke bajaye supplier ke 3 sample "
            "pieces ki viral daylight reels shoot karein aur WhatsApp + COD pre-orders se pehle "
            "15 buyers verify karein."
        )
        return title, summary
    if flags["tech"] or (flags["service"] and not flags["media"]):
        title = "48-Hour Working Micro-Demo Agency MVP Formula"
        summary = (
            "Puri app ya heavy agency setup banane ke bajaye 3 target businesses ko 48-hour "
            "working prototype / AI workflow demo dikha kar advance retainer close karein."
        )
        return title, summary
    title = "Productized Offer + Pre-Order Funnel MVP Formula"
    summary = (
        "Apne idea ya hunar ko random kaam ke bajaye ek fixed-price branded offer mein convert "
        "karein aur WhatsApp discovery + proof se pehle 5 paid bookings lock karein."
    )
    return title, summary


def _score_deals(answers: dict[str, Any], flags: dict[str, bool]) -> list[dict[str, Any]]:
    preferred_order: list[str] = []
    if flags["ecom"]:
        preferred_order = ["WEB_ECOMMERCE", "DIGITAL_GROWTH", "CREATIVE_MEDIA"]
    elif flags["tech"]:
        preferred_order = ["AI_AUTOMATION", "DIGITAL_INCOME", "WEB_ECOMMERCE"]
    elif flags["media"]:
        preferred_order = ["CREATIVE_MEDIA", "PERSONAL_BRAND", "DIGITAL_INCOME"]
    elif flags["service"]:
        preferred_order = ["SALES_NLP", "FREELANCING_LAUNCH", "DIGITAL_GROWTH"]
    else:
        preferred_order = ["DIGITAL_GROWTH", "SALES_NLP", "AI_AUTOMATION"]

    by_id = {deal["id"]: deal for deal in DEALS}
    selected: list[dict[str, Any]] = []
    for deal_id in preferred_order:
        deal = by_id.get(deal_id)
        if deal and deal not in selected:
            selected.append(deal)
    for deal in DEALS:
        if len(selected) >= 3:
            break
        if deal not in selected:
            selected.append(deal)
    return selected[:3]


def _deal_items(
    deals: list[dict[str, Any]], short_idea: str, lang: str
) -> list[dict[str, Any]]:
    defaults = _defaults()
    items: list[dict[str, Any]] = []
    for index, deal in enumerate(deals):
        deal_id = str(deal.get("id") or "")
        courses = list(deal.get("courses") or [])
        core = ", ".join(courses[:3])
        tier = "primary" if index == 0 else "complementary"
        if lang == "en":
            reasons = [
                f"Essential #1 execution skill for \"{short_idea}\" ({core}) so you validate "
                "customers directly without burning capital on outside agencies."
                if index == 0
                else f"High-leverage complementary capability ({core}) to strengthen client "
                "acquisition, closing, and consistent delivery.",
                f"Builds a sellable portfolio around {courses[0] if courses else 'the core skill'}.",
            ]
            duration = str(defaults.get("duration_badge_en") or "1-4 Months Practical Track")
            certificate = str(
                defaults.get("certificate_badge_en") or "Verified Smart Learning Certificate"
            )
        else:
            reasons = [
                f"\"{short_idea}\" ke liye yeh #1 lazmi practical skill hai ({core}) jo aapko "
                "mehnge agencies par depend kiye baghair demand prove karne mein madad deti hai."
                if index == 0
                else f"Aapke venture ke liye mazboot complementary skill ({core}) taake customer "
                "acquisition aur delivery mein koi ghalti na ho.",
                f"{courses[0] if courses else 'core skill'} par ek sellable portfolio banata hai.",
            ]
            duration = str(defaults.get("duration_badge_roman") or "1-4 Mahinay Practical Track")
            certificate = str(
                defaults.get("certificate_badge_roman") or "Smart Learning Verified Certificate"
            )
        items.append(
            {
                "dealId": deal_id,
                "dealNumber": DEAL_NUMBER.get(deal_id, "01"),
                "title": str(deal.get("name") or ""),
                "tierRole": tier,
                "verifiedBadge": str(
                    defaults.get("verified_badge") or "Verified by Smart Learning"
                ),
                "durationBadge": duration,
                "certificateBadge": certificate,
                "essentialReasons": reasons,
                "svVipNotice": (
                    "Book your physical counseling visit at Smart Learning Institute to confirm "
                    "the current cohort, schedule and fee before enrolling."
                ),
            }
        )
    return items


def build_idea_modules(
    answers: dict[str, Any], bank: dict[str, Any]
) -> dict[str, dict[str, Any]]:
    """Return {"english": IdeaEightModuleLangContent, "romanUrdu": ...}."""

    verdict = build_heuristic_verdict(answers, bank)
    score = int(verdict.get("score") or 0)
    status = str(verdict.get("status") or "NEEDS RE-ENGINEERING")
    timing = _timing(answers)
    flags = _category_flags(answers)
    best_track = _pick_track(answers)

    idea_text = _text(answers, "coreBusinessIdea", "ideaSummary", "ideaCategory") or "your business venture"
    short_idea = idea_text if len(idea_text) <= 52 else idea_text[:49] + "..."
    capital_raw = _text(answers, "initialCapitalBracket", "budget")
    starting_capital = parse_capital_bracket_pkr(capital_raw)
    caps = _limits()
    burn_ratio = float(caps.get("max_burn_ratio") or 0.35)
    test_ratio = float(caps.get("max_test_budget_ratio") or 0.1)
    min_budget = int(caps.get("min_test_budget_pkr") or 1_500)
    burn = max(8_000, round(starting_capital * burn_ratio))
    current_days = max(21, round((starting_capital / burn) * 30)) if burn else 21
    pivoted_days = round(current_days * 2.4)
    max_test_budget = max(min_budget, round(starting_capital * test_ratio))
    deals = _score_deals(answers, flags)
    pivot_title, pivot_summary = _pivot(flags, "en")

    self_confidence = _clamp(score + 14, 68, 95)
    observed_consistency = max(48, score - 7)
    gap = abs(self_confidence - observed_consistency)

    def skeleton(lang: str) -> dict[str, Any]:
        defaults = _defaults()
        verdict_lines = (verdict.get("verdict_lines") or {}).get(
            "en" if lang == "en" else "roman"
        ) or []
        evidence_rows = [
            {
                "claim": _bi(row.get("claim"), "en" if lang == "en" else "roman"),
                "observedBehavior": _bi(
                    row.get("observed_behavior"), "en" if lang == "en" else "roman"
                ),
                "status": row.get("status") or "Caution",
            }
            for row in (verdict.get("evidence_rows") or [])
        ]
        flaws = [
            {
                "title": _bi(flag.get("title"), "en" if lang == "en" else "roman"),
                "sourceEvidence": _bi(
                    flag.get("source_evidence"), "en" if lang == "en" else "roman"
                ),
                "day45Damage": _bi(
                    flag.get("day45_damage"), "en" if lang == "en" else "roman"
                ),
                "severity": flag.get("severity") or "High",
            }
            for flag in (verdict.get("red_flags") or [])
        ]
        steps = [
            {
                "dayRange": str(step.get("day_range") or ""),
                "action": _bi(step.get("action"), "en" if lang == "en" else "roman"),
                "passSignal": _bi(
                    step.get("pass_signal"), "en" if lang == "en" else "roman"
                ),
            }
            for step in (verdict.get("reality_checks") or [])
        ]
        phases = [
            {
                "phaseLabel": _bi(phase.get("phase_label"), "en" if lang == "en" else "roman"),
                "focus": _bi(phase.get("focus"), "en" if lang == "en" else "roman"),
                "tasks": (phase.get("tasks") or {}).get("en" if lang == "en" else "roman")
                or [],
            }
            for phase in (verdict.get("roadmap") or [])
        ]
        stop_loss = verdict.get("stop_loss") or {}
        stop_flags = (stop_loss.get("red_flags") or {}).get(
            "en" if lang == "en" else "roman"
        ) or []
        stop_rule = _bi(stop_loss.get("trigger_rule"), "en" if lang == "en" else "roman")

        deal_items = _deal_items(deals, short_idea, lang)
        track_title = deal_items[0]["title"] if deal_items else best_track

        if lang == "en":
            decay_summary = (
                f"Behavioral & Decision Telemetry recorded {timing['baselineSpeedSeconds']}s "
                f"average baseline pace vs. {timing['hardQuestionSpeedSeconds']}s under "
                f"capital/risk pressure ({timing['temporalDecayPattern']})."
            )
            why_stops = (
                f"Mastering {track_title} through Smart Learning eliminates agency dependency and "
                "stops capital leakage before scale."
            )
            outcomes = [
                f"Build & run revenue-ready {best_track} workflows independently without expensive outsourcing.",
                "Launch measurable customer-acquisition campaigns calibrated for Pakistani & global buyers.",
                "Earn Verified Smart Learning Certification backed by practical portfolio execution.",
            ]
            certificate_note = str(defaults.get("certificate_note") or "")
            solution_directive = (
                "To succeed and avoid wasting time or capital, you must complete these verified "
                "practical trainings through Smart Learning — master these execution skills with "
                "a Smart Learning Verified Certificate."
            )
            current_label = f"{current_days} Days (~{(current_days / 30):.1f} Months)"
            pivoted_label = f"{pivoted_days} Days (~{(pivoted_days / 30):.1f} Months)"
            simulator_note = str(defaults.get("simulator_note_en") or "")
            experiment_title = str(
                defaults.get("experiment_title_en")
                or "14-Day Zero-Inventory Pre-Order Smoke Test"
            )
            budget_label = f"PKR {max_test_budget:,} (<={round(test_ratio * 100)}% of capital)"
            budget_note = (
                f"Do not unlock the remaining {round((1 - test_ratio) * 100)}% capital (PKR "
                f"{(starting_capital - max_test_budget):,}) until 5 paying orders clear."
            )
            unit_economics = dict(defaults.get("unit_economics") or {})
            duration_label = "1-4 Months Verified Practical Track"
        else:
            decay_summary = (
                f"Behavioral & Decision Telemetry ke mutabiq aam sawalat par raftaar "
                f"{timing['baselineSpeedSeconds']}s jabke mushkil risk/capital sawalat par "
                f"{timing['hardQuestionSpeedSeconds']}s rahi ({timing['temporalDecayPattern']})."
            )
            why_stops = (
                f"{track_title} par Smart Learning ke zariye maharat hasil karne se agency "
                "dependency khatam hoti hai aur scale se pehle sarmaya leak hona rukta hai."
            )
            outcomes = [
                f"Mehnge outsourcing ke baghair revenue-ready {best_track} workflows khud build "
                "aur run karein.",
                "Pakistani aur global buyers ke liye measurable customer-acquisition campaigns "
                "launch karein.",
                "Practical portfolio execution ke saath Verified Smart Learning Certification "
                "hasil karein.",
            ]
            certificate_note = str(defaults.get("certificate_note") or "")
            solution_directive = (
                "Kamyab hone aur waqt ya sarmaya zaya karne se bachne ke liye aapko yeh verified "
                "practical trainings Smart Learning ke zariye mukammal karni hongi — in execution "
                "skills par Smart Learning Verified Certificate ke saath maharat hasil karein."
            )
            current_label = f"{current_days} Din (~{(current_days / 30):.1f} Mahinay)"
            pivoted_label = f"{pivoted_days} Din (~{(pivoted_days / 30):.1f} Mahinay)"
            simulator_note = str(defaults.get("simulator_note_roman") or "")
            experiment_title = str(
                defaults.get("experiment_title_roman")
                or "14-Day Zero-Inventory Pre-Order Validation Test"
            )
            budget_label = f"PKR {max_test_budget:,} (<={round(test_ratio * 100)}% capital limit)"
            budget_note = (
                f"Baqi {round((1 - test_ratio) * 100)}% capital (PKR "
                f"{(starting_capital - max_test_budget):,}) us waqt tak mehfooz rakhein jab tak "
                "5 paid orders clear na hon."
            )
            unit_economics = dict(
                defaults.get("unit_economics_roman") or defaults.get("unit_economics") or {}
            )
            duration_label = "1-4 Mahinay Verified Practical Track"

        return {
            "module1": {
                "scorePercent": score,
                "statusBadge": status,
                "verdictHeadline": _bi(
                    verdict.get("verdict_headline"), "en" if lang == "en" else "roman"
                ),
                "verdictLines": verdict_lines,
            },
            "module2": {
                "selfReportedConfidence": self_confidence,
                "observedConsistency": observed_consistency,
                "gapPercent": gap,
                "temporalDecayPattern": timing["temporalDecayPattern"],
                "baselineSpeedSeconds": timing["baselineSpeedSeconds"],
                "hardQuestionSpeedSeconds": timing["hardQuestionSpeedSeconds"],
                "temporalDecaySummary": decay_summary,
                "evidenceRows": evidence_rows,
            },
            "module3": {"flaws": flaws},
            "module4": {
                "stepsBadge": "AUDIT -> REBUILD -> UNIT ECONOMICS -> VALIDATE -> SCALE",
                "originalRawModel": idea_text,
                "reEngineeredModel": pivot_title,
                "modelShiftSummary": pivot_summary,
                "unitEconomics": unit_economics,
            },
            "module5": {
                "startingCapitalPkr": starting_capital,
                "estimatedMonthlyBurnPkr": burn,
                "currentExpiryLabel": current_label,
                "pivotedRunwayLabel": pivoted_label,
                "capitalHalfLifeDays": max(10, round(current_days / 2)),
                "pivotedHalfLifeDays": max(25, round(pivoted_days / 2)),
                "simulatorNote": simulator_note,
            },
            "module6": {
                "experimentTitle": experiment_title,
                "maxTestBudgetPkr": budget_label,
                "budgetCapNote": budget_note,
                "steps": steps,
            },
            "module7": {
                "phases": phases,
                "stopLossRedFlags": stop_flags,
                "stopLossTriggerRule": stop_rule,
            },
            "module8": {
                "recommendedTrackTitle": track_title or best_track,
                "durationLabel": duration_label,
                "whyThisStopsLoss": why_stops,
                "outcomes": outcomes,
                "certificateNote": certificate_note,
                "solutionDirective": solution_directive,
                "deals": deal_items,
            },
        }

    return {"english": skeleton("en"), "romanUrdu": skeleton("roman")}
