from __future__ import annotations

import re
from datetime import datetime, timezone
from typing import Any

from .banks import question_index, question_text

NEGATIVE_MARKERS = (
    "nahi",
    "nahin",
    "abhi nahi",
    "koi nahi",
    "sirf apni observation",
    "sirf research",
    "intezar",
    "unverified",
    "assumption",
    "hypothesis",
    "no ",
    "none",
    "not yet",
    "never",
)
POSITIVE_MARKERS = (
    "haan",
    "kiya hai",
    "kar rahe",
    "baat ki",
    "dilchaspi",
    "pre-order",
    "preorder",
    "paid",
    "sale",
    "customer",
    "verified",
    "paisa de rahe",
    "revenue",
    "client",
    "order",
)

_OPTION_RE = re.compile(r"^\s*([A-E])\b")


def _clamp(value: float) -> int:
    return int(max(0, min(100, round(value))))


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


def _option(value: str) -> str | None:
    match = _OPTION_RE.match(value or "")
    return match.group(1) if match else None


def _has_negative(value: str) -> bool:
    text = (value or "").lower()
    return any(marker in text for marker in NEGATIVE_MARKERS)


def _has_positive(value: str) -> bool:
    text = (value or "").lower()
    return any(marker in text for marker in POSITIVE_MARKERS)


def _bi(en: str, roman: str) -> dict[str, str]:
    return {"en": en, "roman": roman}


def _truncate(value: str, limit: int = 180) -> str:
    text = (value or "").strip().replace("\n", " ")
    return text if len(text) <= limit else text[: limit - 1].rstrip() + "…"


def _status(score: int) -> str:
    return "Aligned" if score >= 70 else "Caution" if score >= 50 else "Gap"


def _capital_pkr(value: str) -> int:
    text = (value or "").lower()
    if "50 lakh rupay se zyada" in text:
        return 6_000_000
    if "20 se 50" in text:
        return 3_000_000
    if "5 se 20" in text:
        return 1_200_000
    if "1 se 5" in text:
        return 300_000
    if "1 lakh rupay se kam" in text:
        return 75_000
    return 0


def _score_founder(answers: dict[str, Any]) -> int:
    experience = _text(answers, "founderExperience")
    depth = _text(answers, "businessKnowledgeDepth")
    strengths = _text(answers, "founderStrengths")
    weakness = _text(answers, "founderWeaknessesAndGaps")
    identity = _text(answers, "founderIdentity", "nameAndAge")

    score = 15.0
    if len(experience) >= 70:
        score += 20
    elif len(experience) >= 25:
        score += 12
    elif experience:
        score += 4
    if len(depth) >= 70:
        score += 15
    elif len(depth) >= 25:
        score += 8
    if len(strengths) >= 30:
        score += 12
    elif strengths:
        score += 6
    if weakness:
        score += 8
    if identity and re.search(r"\d", identity):
        score += 5
    if _has_positive(experience):
        score += 10
    return _clamp(score)


def _score_customer(answers: dict[str, Any]) -> int:
    validation = _text(answers, "realCustomerValidation")
    paying = _text(answers, "payingMarketProof")
    plan = _text(answers, "thirtyDayActionPlan")

    score = 10.0
    option = _option(validation)
    if option == "A":
        score += 30
    elif option == "B":
        score += 8
    if _has_negative(validation):
        score -= 12
    if _has_positive(validation):
        score += 12
    paying_option = _option(paying)
    if paying_option == "A":
        score += 30
    elif paying_option == "B":
        score += 2
    if _has_positive(paying):
        score += 15
    plan_lower = plan.lower()
    if "pre-order" in plan_lower or "preorder" in plan_lower or "interview" in plan_lower:
        score += 8
    return _clamp(score)


def _score_market(answers: dict[str, Any]) -> int:
    competition = _text(answers, "competitionIntensity")
    edge = _text(answers, "uniqueCompetitiveEdge")
    intelligence = _text(answers, "marketIntelligenceLevel")
    scope = _text(answers, "targetMarketScope")

    score = 15.0
    if _option(competition) == "A":
        score += 18
    elif _option(competition) == "B":
        score += 6
    if _option(intelligence) == "A":
        score += 25
    elif _option(intelligence) == "B":
        score += 6
    if len(edge) >= 30:
        score += 18
    elif edge:
        score += 8
    if _has_positive(edge):
        score += 8
    if scope:
        score += 8
    return _clamp(score)


def _score_capital(answers: dict[str, Any]) -> int:
    capital = _text(answers, "initialCapitalBracket", "budget")
    runway = _text(answers, "financialRunway")
    assets = _text(answers, "existingAssets").lower()
    team = _text(answers, "teamExecutionModel")

    score = 5.0
    capital_lower = capital.lower()
    brackets = (
        ("50 lakh rupay se zyada", 40),
        ("20 se 50", 35),
        ("5 se 20", 28),
        ("1 se 5", 20),
        ("1 lakh rupay se kam", 10),
        ("dastiyab nahi", 0),
        ("abhi", 0),
    )
    for token, points in brackets:
        if token in capital_lower:
            score += points
            break
    else:
        if capital:
            score += 10
    runway_lower = runway.lower()
    if "1 saal se zyada" in runway_lower:
        score += 25
    elif "6 se 12" in runway_lower:
        score += 20
    elif "3 se 6" in runway_lower:
        score += 12
    elif "1 se 3" in runway_lower:
        score += 6
    elif "1 mah se kam" in runway_lower:
        score += 2
    if any(
        token in assets
        for token in ("laptop", "dukan", "office", "stock", "team", "supplier", "audience")
    ):
        score += 12
    if "partner" in team.lower() or "team" in team.lower():
        score += 10
    elif "khud" in team.lower():
        score += 2
    return _clamp(score)


def _score_execution(answers: dict[str, Any]) -> int:
    launch = _text(answers, "launchReadiness")
    plan = _text(answers, "thirtyDayActionPlan")
    funding = _text(answers, "fundingFlexibility")
    failure = _text(answers, "failurePreparedness")
    stop_loss = _text(answers, "riskManagementLimit")
    adaptability = _text(answers, "adaptabilityScore")
    commitment = _text(answers, "founderCommitmentAndPreMortem")

    score = 10.0
    if _option(launch) == "B":
        score += 22
    elif _option(launch) == "A":
        score += 6
    if len(plan) >= 80:
        score += 20
    elif len(plan) >= 30:
        score += 12
    elif plan:
        score += 3
    plan_lower = plan.lower()
    action_signals = (
        "interview",
        "pre-order",
        "preorder",
        "sale",
        "customer",
        "landing",
        "ad ",
        "test",
        "deliver",
    )
    if sum(1 for token in action_signals if token in plan_lower) >= 2:
        score += 8
    if _option(funding) == "B":
        score += 14
    elif _option(funding) == "A":
        score -= 6
    if _option(failure) == "B":
        score += 18
    elif _option(failure) == "A":
        score += 4
    if stop_loss:
        score += 10
    if _option(adaptability) == "B":
        score += 8
    elif _option(adaptability) == "A":
        score += 2
    if commitment:
        score += 6
    return _clamp(score)


def _dimensions(answers: dict[str, Any]) -> dict[str, int]:
    return {
        "founder_evidence": _score_founder(answers),
        "customer_proof": _score_customer(answers),
        "market_position": _score_market(answers),
        "capital_runway": _score_capital(answers),
        "execution_risk": _score_execution(answers),
    }


def _weighted_score(dimensions: dict[str, int]) -> int:
    value = (
        0.15 * dimensions["founder_evidence"]
        + 0.25 * dimensions["customer_proof"]
        + 0.20 * dimensions["market_position"]
        + 0.15 * dimensions["capital_runway"]
        + 0.25 * dimensions["execution_risk"]
    )
    return _clamp(value)


def _status_badge(score: int) -> str:
    if score >= 76:
        return "HIGH POTENTIAL"
    if score >= 58:
        return "NEEDS RE-ENGINEERING"
    return "CRITICAL LOSS ALERT"


def _idea_title(answers: dict[str, Any]) -> str:
    idea = _text(answers, "coreBusinessIdea", "ideaSummary")
    return _truncate(idea, 90) if idea else "Your venture idea"


_DIMENSION_LABELS = {
    "founder_evidence": _bi("Founder evidence", "Founder ka saboot"),
    "customer_proof": _bi("Customer & paying proof", "Customer aur paying proof"),
    "market_position": _bi("Market position", "Market position"),
    "capital_runway": _bi("Capital & runway", "Sarmaya aur runway"),
    "execution_risk": _bi("Execution & risk control", "Execution aur risk control"),
}

_DIMENSION_NOTES = {
    "founder_evidence": _bi(
        "Prior execution, domain knowledge, and honest gap awareness.",
        "Pichla amal, field ka ilm, aur apni kami ka imandarana idraak.",
    ),
    "customer_proof": _bi(
        "Real conversations and evidence that customers already pay for this problem.",
        "Asli guftagu aur saboot ke gahak is maslay ke liye pehle se paisa dete hain.",
    ),
    "market_position": _bi(
        "Competitor awareness, pricing data, and a defensible edge.",
        "Muqabla, qeemat ka data, aur ek mazboot bartari.",
    ),
    "capital_runway": _bi(
        "Starting capital, survival runway, assets, and team coverage.",
        "Ibtidai sarmaya, survival runway, wasail, aur team.",
    ),
    "execution_risk": _bi(
        "Lean launch plan, stop-loss rule, adaptability, and commitment.",
        "Lean launch plan, stop-loss rule, lachak, aur azm.",
    ),
}


def _verdict_lines(
    answers: dict[str, Any],
    dimensions: dict[str, int],
    score: int,
    status: str,
    budget: int,
) -> dict[str, list[str]]:
    title = _idea_title(answers)
    ordered = sorted(dimensions.items(), key=lambda item: item[1])
    weakest_key, weakest_score = ordered[0]
    strongest_key, strongest_score = ordered[-1]

    customer = _text(answers, "realCustomerValidation", "payingMarketProof")
    capital = _text(answers, "initialCapitalBracket", "budget")
    plan = _text(answers, "thirtyDayActionPlan")

    en = [
        f"{title} scores {score}% on evidence we can verify, with {_DIMENSION_LABELS[strongest_key]['en'].lower()} as the strongest signal ({strongest_score}%).",
        f"The biggest gap is {_DIMENSION_LABELS[weakest_key]['en'].lower()} ({weakest_score}%): \"{_truncate(customer or capital or plan or 'no concrete evidence was given', 130)}\".",
        f"Immediate verdict ({status}): cap the first test at PKR {budget:,} and do not spend on stock or ads until you have paid pre-orders.",
    ]
    roman = [
        f"{title} ko verifiable evidence par {score}% milte hain; sab se mazboot signal {_DIMENSION_LABELS[strongest_key]['roman'].lower()} ({strongest_score}%) hai.",
        f"Sab se bara gap {_DIMENSION_LABELS[weakest_key]['roman'].lower()} ({weakest_score}%) hai: \"{_truncate(customer or capital or plan or 'koi thos saboot nahi diya gaya', 130)}\".",
        f"Fori faisla ({status}): pehla test PKR {budget:,} tak mehdood rakhein aur paid pre-orders se pehle stock ya ads par kharch na karein.",
    ]
    return {"en": en, "roman": roman}


def _evidence_rows(answers: dict[str, Any], dimensions: dict[str, int]) -> list[dict]:
    identity = _text(answers, "founderIdentity", "nameAndAge")
    strengths = _text(answers, "founderStrengths")
    experience = _text(answers, "founderExperience", "businessKnowledgeDepth")
    validation = _text(answers, "realCustomerValidation")
    paying = _text(answers, "payingMarketProof")
    edge = _text(answers, "uniqueCompetitiveEdge")
    competition = _text(answers, "competitionIntensity")
    capital = _text(answers, "initialCapitalBracket", "budget")
    runway = _text(answers, "financialRunway")
    plan = _text(answers, "thirtyDayActionPlan")
    stop_loss = _text(answers, "riskManagementLimit")

    return [
        {
            "claim": _bi(
                _truncate(strengths or identity or "Founder capability claim", 160),
                _truncate(strengths or identity or "Founder salahiyat ka dawa", 160),
            ),
            "observed_behavior": _bi(
                _truncate(experience or "No prior execution evidence shared", 160),
                _truncate(experience or "Pichla amal ka koi saboot nahi diya", 160),
            ),
            "status": _status(dimensions["founder_evidence"]),
        },
        {
            "claim": _bi(
                _truncate(validation or "Assumed customer interest", 160),
                _truncate(validation or "Customer dilchaspi ka andaza", 160),
            ),
            "observed_behavior": _bi(
                _truncate(paying or "No paying-market proof shared", 160),
                _truncate(paying or "Paying market ka koi saboot nahi", 160),
            ),
            "status": _status(dimensions["customer_proof"]),
        },
        {
            "claim": _bi(
                _truncate(edge or "Undifferentiated offer", 160),
                _truncate(edge or "Ghair mumtaz offer", 160),
            ),
            "observed_behavior": _bi(
                _truncate(competition or "Competition not mapped", 160),
                _truncate(competition or "Muqabla map nahi kiya", 160),
            ),
            "status": _status(dimensions["market_position"]),
        },
        {
            "claim": _bi(
                _truncate(capital or "Capital not specified", 160),
                _truncate(capital or "Sarmaya bayan nahi kiya", 160),
            ),
            "observed_behavior": _bi(
                _truncate(runway or "Survival runway not planned", 160),
                _truncate(runway or "Survival runway plan nahi", 160),
            ),
            "status": _status(dimensions["capital_runway"]),
        },
        {
            "claim": _bi(
                _truncate(plan or "No concrete 30-day plan", 160),
                _truncate(plan or "Koi thos 30-din plan nahi", 160),
            ),
            "observed_behavior": _bi(
                _truncate(stop_loss or "No stop-loss rule shared", 160),
                _truncate(stop_loss or "Stop-loss rule nahi bataya", 160),
            ),
            "status": _status(dimensions["execution_risk"]),
        },
    ]


def _red_flags(answers: dict[str, Any], dimensions: dict[str, int]) -> list[dict]:
    flags: list[dict] = []

    def add(
        key: str,
        title_en: str,
        title_roman: str,
        source: str,
        damage_en: str,
        damage_roman: str,
        severity: str,
    ) -> None:
        flags.append(
            {
                "title": _bi(title_en, title_roman),
                "source_evidence": _bi(
                    _truncate(source or "No evidence provided", 180),
                    _truncate(source or "Koi saboot nahi diya gaya", 180),
                ),
                "day45_damage": _bi(damage_en, damage_roman),
                "severity": severity,
            }
        )

    if dimensions["customer_proof"] < 60:
        source = _text(
            answers, "realCustomerValidation", "payingMarketProof", "thirtyDayActionPlan"
        )
        add(
            "customer_proof",
            "Unverified paying demand",
            "Paying demand ghair tasdeeq shuda",
            source,
            "Month 1-2: stock or ads are funded before a single paid order exists, so cash burns without proof.",
            "Mah 1-2: kisi paid order se pehle stock ya ads par kharch ho jata hai, paisa bina saboot ke jal jata hai.",
            "Critical" if dimensions["customer_proof"] < 45 else "High",
        )
    if dimensions["capital_runway"] < 60:
        source = _text(answers, "initialCapitalBracket", "budget", "financialRunway")
        add(
            "capital_runway",
            "Runway shorter than the proof cycle",
            "Runway saboot ke dor se chhota",
            source,
            "Month 1: capital can run out before the 45-day validation window closes.",
            "Mah 1: 45-din validation window band hone se pehle sarmaya khatam ho sakta hai.",
            "Critical" if dimensions["capital_runway"] < 45 else "High",
        )
    if dimensions["execution_risk"] < 60:
        source = _text(answers, "thirtyDayActionPlan", "riskManagementLimit", "launchReadiness")
        add(
            "execution_risk",
            "Vague execution with no stop-loss",
            "Ghair wazeh execution, stop-loss nahi",
            source,
            "Month 1-2: small losses compound because there is no measurable kill-switch.",
            "Mah 1-2: chhote nuqsan barhte hain kyunki koi measurable kill-switch nahi.",
            "Critical" if dimensions["execution_risk"] < 45 else "High",
        )
    if dimensions["market_position"] < 60:
        source = _text(answers, "competitionIntensity", "uniqueCompetitiveEdge")
        add(
            "market_position",
            "Crowded market without a defensible edge",
            "Bhara market, mazboot bartari nahi",
            source,
            "Month 2-3: price competition erodes margin and forces discounting.",
            "Mah 2-3: qeemat ka muqabla margin kha jata hai aur discounting majboori ban jati hai.",
            "High",
        )
    if dimensions["founder_evidence"] < 50:
        source = _text(answers, "founderExperience", "businessKnowledgeDepth")
        add(
            "founder_evidence",
            "Thin founder execution evidence",
            "Founder ke amal ka kam saboot",
            source,
            "Month 2: execution stalls when the first real obstacle appears.",
            "Mah 2: pehli asli rukawat par execution ruk jata hai.",
            "High",
        )

    if not flags:
        add(
            "scale_risk",
            "Premature scaling risk",
            "Jaldi scale karne ka khatra",
            _text(answers, "thirtyDayActionPlan", "financialRunway"),
            "Month 3: early traction is scaled before repeat orders prove the model.",
            "Mah 3: repeat orders se pehle traction ko scale kar diya jata hai.",
            "High",
        )
    return flags[:4]


def _green_flags(answers: dict[str, Any], dimensions: dict[str, int]) -> list[dict]:
    flags: list[dict] = []
    validation = _text(answers, "realCustomerValidation")
    paying = _text(answers, "payingMarketProof")
    edge = _text(answers, "uniqueCompetitiveEdge")
    plan = _text(answers, "thirtyDayActionPlan")
    runway = _text(answers, "financialRunway")
    if dimensions["customer_proof"] >= 60:
        flags.append(
            _bi(
                f"Customer signal: {_truncate(validation or paying, 150)}",
                f"Customer signal: {_truncate(validation or paying, 150)}",
            )
        )
    if dimensions["market_position"] >= 60 and edge:
        flags.append(
            _bi(
                f"Positioning edge: {_truncate(edge, 150)}",
                f"Positioning edge: {_truncate(edge, 150)}",
            )
        )
    if dimensions["execution_risk"] >= 60 and plan:
        flags.append(
            _bi(
                f"Execution plan: {_truncate(plan, 150)}",
                f"Execution plan: {_truncate(plan, 150)}",
            )
        )
    if dimensions["capital_runway"] >= 60 and runway:
        flags.append(
            _bi(
                f"Runway: {_truncate(runway, 150)}",
                f"Runway: {_truncate(runway, 150)}",
            )
        )
    return flags


def _reality_checks(budget: int) -> list[dict]:
    return [
        {
            "day_range": "Day 1-14",
            "action": _bi(
                "Run 10 customer interviews and collect 3 paid pre-orders at the planned price.",
                "10 customers se baat karein aur tay shuda qeemat par 3 paid pre-orders lein.",
            ),
            "pass_signal": _bi(
                "3+ paid commitments or 5+ 'would buy today' signals.",
                "3+ paid waday ya 5+ 'aaj khareedta' signals.",
            ),
        },
        {
            "day_range": "Day 15-30",
            "action": _bi(
                f"Launch a one-page offer and cap the test at PKR {budget:,}.",
                f"Ek one-page offer launch karein aur test PKR {budget:,} tak mehdood rakhein.",
            ),
            "pass_signal": _bi(
                "Lead cost <= 25% of first-order margin and 2%+ conversion.",
                "Lead cost pehli order ke margin ke 25% se kam aur 2%+ conversion.",
            ),
        },
        {
            "day_range": "Day 31-45",
            "action": _bi(
                "Deliver a small pilot batch and ask every buyer for a repeat or referral.",
                "Chhota pilot batch deliver karein aur har buyer se repeat ya referral maangein.",
            ),
            "pass_signal": _bi(
                "1 repeat order or 2 referrals from pilot buyers.",
                "Pilot buyers se 1 repeat order ya 2 referrals.",
            ),
        },
    ]


def _roadmap(answers: dict[str, Any]) -> list[dict]:
    edge = _truncate(_text(answers, "uniqueCompetitiveEdge") or "your core edge", 80)
    customer = _truncate(
        _text(answers, "targetMarketScope") or "your first customer segment", 80
    )
    return [
        {
            "phase_label": _bi("Day 1-30 — Proof before spend", "Din 1-30 — Kharch se pehle saboot"),
            "focus": _bi(
                f"Prove that {customer} will pay at a specific price.",
                f"Sabit karein ke {customer} ek muqarar qeemat par pay karenge.",
            ),
            "tasks": _bi_list(
                [
                    "Interview 10 potential customers and record exact objections.",
                    "Offer 3 paid pre-orders at the target price.",
                    "Build a one-page offer with the price and a clear promise.",
                    "Cap all test spend to the validated budget.",
                ],
                [
                    "10 mumkin customers se baat karein aur asal objections note karein.",
                    "Target price par 3 paid pre-orders offer karein.",
                    "Qeemat aur wazeh wada ke saath one-page offer banayein.",
                    "Tamam test kharch validated budget tak mehdood rakhein.",
                ],
            ),
        },
        {
            "phase_label": _bi("Day 31-60 — Deliver & measure", "Din 31-60 — Deliver aur measure"),
            "focus": _bi(
                "Deliver a tiny batch and measure margin, CAC, and repeat behaviour.",
                "Chhota batch deliver karein aur margin, CAC, aur repeat behaviour measure karein.",
            ),
            "tasks": _bi_list(
                [
                    "Deliver the pilot and collect 3 testimonials.",
                    "Track cost per lead and cost per first order.",
                    "Fix the single biggest buying objection.",
                    f"Sharpen {edge} until it is obvious in the offer.",
                ],
                [
                    "Pilot deliver karein aur 3 testimonials collect karein.",
                    "Cost per lead aur cost per first order track karein.",
                    "Sab se bara buying objection theek karein.",
                    f"{edge} ko sharpen karein taake offer mein wazeh ho.",
                ],
            ),
        },
        {
            "phase_label": _bi("Day 61-90 — Scale or stop", "Din 61-90 — Scale ya stop"),
            "focus": _bi(
                "Double down only on the channel and offer that produced paid proof.",
                "Sirf usi channel/offer par scale karein jis ne paid proof diya.",
            ),
            "tasks": _bi_list(
                [
                    "Scale the winning acquisition channel by 2x, not 10x.",
                    "Enforce the stop-loss rule before adding fixed costs.",
                    "Delegate the first repeatable task.",
                    "Decide: scale, pivot, or stop with evidence.",
                ],
                [
                    "Winning channel ko 2x scale karein, 10x nahi.",
                    "Fixed costs barhane se pehle stop-loss rule lagu karein.",
                    "Pehla repeatable kaam delegate karein.",
                    "Faisla karein: scale, pivot, ya saboot ke saath stop.",
                ],
            ),
        },
    ]


def _bi_list(en: list[str], roman: list[str]) -> dict[str, list[str]]:
    return {"en": en, "roman": roman}


def _stop_loss(answers: dict[str, Any], dimensions: dict[str, int]) -> dict:
    flags: list[str] = []
    roman_flags: list[str] = []
    if dimensions["customer_proof"] < 60:
        flags.append("No paid pre-orders after 45 days.")
        roman_flags.append("45 din baad bhi koi paid pre-order nahi.")
    if dimensions["capital_runway"] < 60:
        flags.append("Runway below 2 months while CAC is above 25% of margin.")
        roman_flags.append("Runway 2 mah se kam jabke CAC margin ke 25% se zyada.")
    if dimensions["execution_risk"] < 60:
        flags.append("No repeat order or referral by day 60.")
        roman_flags.append("Din 60 tak koi repeat order ya referral nahi.")
    if not flags:
        flags.append("Paid orders stop for two consecutive weeks after scaling starts.")
        roman_flags.append("Scale shuru hone ke baad do hafte musalsal paid orders band.")

    if dimensions["customer_proof"] <= dimensions["capital_runway"]:
        trigger_en = (
            "If zero paid pre-orders appear by day 45, stop all stock/ad spend and pivot to "
            "paid interviews or a service-first offer."
        )
        trigger_roman = (
            "Agar 45 din tak koi paid pre-order na aaye, stock/ads par kharch roken aur paid "
            "interviews ya service-first offer par pivot karein."
        )
    else:
        trigger_en = (
            "If runway drops below 2 months and cost per order exceeds 25% of margin, pause "
            "scaling and re-engineer the unit economics."
        )
        trigger_roman = (
            "Agar runway 2 mah se kam ho jaye aur cost per order margin ke 25% se barh jaye, "
            "scaling pause karein aur unit economics dobara design karein."
        )

    return {
        "red_flags": _bi_list(flags, roman_flags),
        "trigger_rule": _bi(trigger_en, trigger_roman),
    }


def _assumptions(answers: dict[str, Any], budget: int) -> dict[str, list[str]]:
    customer = _truncate(
        _text(answers, "targetMarketScope") or "the first customer segment", 100
    )
    edge = _truncate(_text(answers, "uniqueCompetitiveEdge") or "the stated edge", 100)
    price_signal = _truncate(
        _text(answers, "payingMarketProof") or "the stated willingness to pay", 100
    )
    en = [
        f"{customer} will pay a specific price before delivery, proven by 3 paid pre-orders.",
        f"The stated edge ({edge}) is valued enough to win against current alternatives.",
        f"Acquisition can be tested with PKR {budget:,} without fixed costs.",
        f"Paying behaviour matches the claim: {price_signal}.",
    ]
    roman = [
        f"{customer} delivery se pehle ek muqarar qeemat denge — 3 paid pre-orders se sabit.",
        f"Bayan kiya gaya edge ({edge}) mojooda alternatives ke muqable mein qeemti hai.",
        f"Acquisition PKR {budget:,} mein bina fixed costs ke test ho sakta hai.",
        f"Paying behaviour dawe se match karta hai: {price_signal}.",
    ]
    return {"en": en, "roman": roman}


def _next_probe(answers: dict[str, Any], dimensions: dict[str, int]) -> dict:
    weakest_key = min(dimensions, key=lambda key: dimensions[key])
    probes = {
        "customer_proof": (
            "How many potential customers have you actually spoken to, and what exact price "
            "did they agree to pay?",
            "Aap ne kitne mumkin customers se asal mein baat ki hai, aur unhon ne kis exact "
            "qeemat par pay karne ka wada kiya?",
            "Paying proof is the strongest predictor of survival and is currently the weakest signal.",
            "Paying proof survivability ka sab se mazboot indicator hai aur abhi sab se kamzor signal hai.",
        ),
        "capital_runway": (
            "If you get zero sales for 90 days, how much money can you lose before you must stop?",
            "Agar 90 din tak zero sales rahein, to kitna paisa zaya kar sakte hain is se pehle ke rukna pare?",
            "Runway decides how many learning cycles you can afford.",
            "Runway batata hai ke aap kitne learning cycles afford kar sakte hain.",
        ),
        "execution_risk": (
            "What are the exact 3 actions in your first 30 days, and what number proves each one worked?",
            "Aap ke pehle 30 din ke exact 3 kaam kya hain, aur har ek ke kamyabi ka number kya hai?",
            "A measurable first-month plan turns ambition into evidence.",
            "Measurable pehle mahine ka plan azm ko saboot mein badalta hai.",
        ),
        "market_position": (
            "Name 3 competitors, their price, and the one thing you do that they cannot copy in a month.",
            "3 competitors ke naam, unki qeemat, aur ek cheez batayein jo woh ek mahine mein copy na kar sakein.",
            "A market without a defensible edge becomes a price war.",
            "Defensible edge ke baghair market qeemat ki jang ban jata hai.",
        ),
        "founder_evidence": (
            "What is the hardest thing you have shipped, and what did it teach you about finishing?",
            "Aap ne sab se mushkil kaunsa kaam mukammal kiya, aur us ne mukammal karne ke bare mein kya sikhaya?",
            "Past shipping evidence predicts whether execution survives the first obstacle.",
            "Pichla shipping saboot batata hai ke execution pehli rukawat se guzar payega ya nahi.",
        ),
    }
    question_en, question_roman, why_en, why_roman = probes[weakest_key]
    return {
        "dimension": weakest_key,
        "question": _bi(question_en, question_roman),
        "why": _bi(why_en, why_roman),
    }


def _quotes(answers: dict[str, Any], bank: dict[str, Any]) -> list[dict]:
    index = question_index(bank)
    keys = (
        "coreBusinessIdea",
        "realCustomerValidation",
        "payingMarketProof",
        "competitionIntensity",
        "uniqueCompetitiveEdge",
        "initialCapitalBracket",
        "financialRunway",
        "thirtyDayActionPlan",
        "riskManagementLimit",
        "founderCommitmentAndPreMortem",
    )
    quotes: list[dict] = []
    for key in keys:
        value = _truncate(_answer(answers, key), 240)
        if value:
            quotes.append(
                {
                    "question_id": key,
                    "question": question_text(index.get(key)),
                    "quote": value,
                }
            )
    return quotes


def build_heuristic_verdict(answers: dict[str, Any], bank: dict[str, Any]) -> dict:
    dimensions = _dimensions(answers)
    score = _weighted_score(dimensions)
    status = _status_badge(score)
    capital = _capital_pkr(_text(answers, "initialCapitalBracket", "budget"))
    budget = max(3_000, round(capital * 0.1)) if capital else 5_000
    title = _idea_title(answers)

    if status == "HIGH POTENTIAL":
        headline = _bi(
            f"{title} has a testable opening — prove paid demand before you scale.",
            f"{title} mein testable mauqa hai — scale se pehle paid demand sabit karein.",
        )
    elif status == "NEEDS RE-ENGINEERING":
        headline = _bi(
            f"{title} can work, but the current model has evidence gaps to close in 30 days.",
            f"{title} chal sakta hai, lekin maujooda model mein 30 din ke evidence gaps band karne hain.",
        )
    else:
        headline = _bi(
            f"{title} is not ready to launch — the current plan can lose capital before proof.",
            f"{title} launch ke liye tayyar nahi — maujooda plan saboot se pehle sarmaya kho sakta hai.",
        )

    return {
        "engine": "heuristic",
        "provider": "rules",
        "score": score,
        "status": status,
        "idea_title": title,
        "verdict_headline": headline,
        "verdict_lines": _verdict_lines(answers, dimensions, score, status, budget),
        "dimensions": {
            key: {
                "score": value,
                "label": _DIMENSION_LABELS[key],
                "note": _DIMENSION_NOTES[key],
            }
            for key, value in dimensions.items()
        },
        "evidence_rows": _evidence_rows(answers, dimensions),
        "green_flags": _green_flags(answers, dimensions),
        "red_flags": _red_flags(answers, dimensions),
        "reality_checks": _reality_checks(budget),
        "roadmap": _roadmap(answers),
        "stop_loss": _stop_loss(answers, dimensions),
        "assumptions_to_test": _assumptions(answers, budget),
        "test_budget_pkr": budget,
        "next_probe": _next_probe(answers, dimensions),
        "quotes": _quotes(answers, bank),
        "generated_at": datetime.now(timezone.utc).isoformat(),
    }
