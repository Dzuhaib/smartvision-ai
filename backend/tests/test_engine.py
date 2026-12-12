from __future__ import annotations

from app.banks import _load_local
from app.heuristics import build_heuristic_verdict

STRONG_ANSWERS = {
    "founderIdentity": "Ayesha Khan, 24, Lahore",
    "coreBusinessIdea": "Affordable modest activewear for university students in Lahore",
    "founderExperience": "Ran an Instagram clothing page for 2 years and managed 40+ orders monthly.",
    "businessKnowledgeDepth": "Researched local textile suppliers, pricing, and 15 competitor brands.",
    "founderStrengths": "Content creation, customer service, supplier negotiation",
    "founderWeaknessesAndGaps": "Limited capital and no experience with paid ads",
    "businessModelFormat": "A — Product",
    "customerPainPoint": "A — Saves time and money",
    "realCustomerValidation": "A — Spoke to 25 students who showed interest and asked for prices",
    "payingMarketProof": "A — Customers already pay other brands; 8 gave pre-order deposits",
    "competitionIntensity": "A — Few competitors",
    "uniqueCompetitiveEdge": "Local fabric, faster delivery, and designs made for university dress codes",
    "marketIntelligenceLevel": "A — I know customers, prices, competitors",
    "targetMarketScope": "A — My city",
    "initialCapitalBracket": "1 se 5 Lakh rupay",
    "existingAssets": "Laptop, supplier contacts, Instagram audience",
    "teamExecutionModel": "C — Partner or team",
    "financialRunway": "6 se 12 mah",
    "launchReadiness": "B — Lean launch",
    "thirtyDayActionPlan": "1) Interview 10 students 2) Collect 5 paid pre-orders 3) Launch a one-page landing offer",
    "fundingFlexibility": "B — Start without capital or pre-orders",
    "failurePreparedness": "B — Stop spend, get feedback, change model",
    "riskManagementLimit": "Stop if no paid orders after 45 days and loss exceeds PKR 50,000",
    "adaptabilityScore": "B — Change customer, pricing, or model",
    "founderCommitmentAndPreMortem": "Full-time. Biggest risk is supplier delay, so I will keep two suppliers.",
}

WEAK_ANSWERS = {
    "founderIdentity": "Ali, 19",
    "coreBusinessIdea": "An app for everything",
    "founderExperience": "No experience",
    "businessKnowledgeDepth": "Nahi",
    "founderStrengths": "Hardworking",
    "businessModelFormat": "B — Service",
    "customerPainPoint": "B — Better experience",
    "realCustomerValidation": "B — Abhi gahakon se baat nahi ki, sirf research ki",
    "payingMarketProof": "B — Yeh bilkul naya concept hai",
    "competitionIntensity": "B — Bohot se karobar hain",
    "uniqueCompetitiveEdge": "",
    "marketIntelligenceLevel": "B — Basic info, more research needed",
    "targetMarketScope": "B — All Pakistan",
    "initialCapitalBracket": "Sarmaya abhi dastiyab nahi",
    "existingAssets": "Filhaal koi khas waseela nahi",
    "teamExecutionModel": "A — Main khud",
    "financialRunway": "1 mah se kam",
    "launchReadiness": "A — Full setup first",
    "thirtyDayActionPlan": "Work hard",
    "fundingFlexibility": "A — Wait for capital",
    "failurePreparedness": "A — Spend more on ads",
    "riskManagementLimit": "",
    "adaptabilityScore": "A — Only product/marketing",
    "founderCommitmentAndPreMortem": "",
}


def _bank():
    return _load_local("idea")


def test_strong_profile_scores_higher_than_weak():
    bank = _bank()
    strong = build_heuristic_verdict(STRONG_ANSWERS, bank)
    weak = build_heuristic_verdict(WEAK_ANSWERS, bank)
    assert strong["score"] > weak["score"]
    assert strong["score"] >= 58
    assert weak["score"] < 58


def test_weak_profile_produces_red_flags():
    verdict = build_heuristic_verdict(WEAK_ANSWERS, _bank())
    assert verdict["red_flags"]
    severities = {flag["severity"] for flag in verdict["red_flags"]}
    assert severities <= {"Critical", "High"}
    for flag in verdict["red_flags"]:
        assert flag["title"]["en"] and flag["title"]["roman"]


def test_verdict_is_grounded_in_user_answers():
    verdict = build_heuristic_verdict(STRONG_ANSWERS, _bank())
    quotes = {item["quote"] for item in verdict["quotes"]}
    assert any("pre-order" in quote.lower() for quote in quotes)
    assert any("Lahore" in quote for quote in quotes)
    assert len(verdict["evidence_rows"]) == 5
    for row in verdict["evidence_rows"]:
        assert row["status"] in {"Aligned", "Caution", "Gap"}
        assert row["claim"]["en"] and row["claim"]["roman"]


def test_verdict_has_complete_bilingual_sections():
    verdict = build_heuristic_verdict(STRONG_ANSWERS, _bank())
    assert verdict["status"] in {"HIGH POTENTIAL", "NEEDS RE-ENGINEERING", "CRITICAL LOSS ALERT"}
    assert len(verdict["verdict_lines"]["en"]) == 3
    assert len(verdict["verdict_lines"]["roman"]) == 3
    assert len(verdict["reality_checks"]) == 3
    assert len(verdict["roadmap"]) == 3
    assert verdict["stop_loss"]["trigger_rule"]["en"]
    assert verdict["test_budget_pkr"] > 0
    assert verdict["next_probe"]["question"]["en"]
