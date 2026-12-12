"""Verify that the data in the project matches the source PDF:

"Smart Learning Institute - 27 Diagnostic Questions & 8 Approved Deals"

Checks:
1. All 27 diagnostic questions (Q01-Q27) exist in the career agent bank
   (questions/career.agent.27.json) with the expected number of options.
2. All 8 approved deals exist in backend/app/career/catalog.py DEALS with
   the expected course lists (all / mobile-friendly / fast-monetization).

Writes a JSON report to reports/source_pdf_verification.json.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "backend"))

from app.career.catalog import DEALS  # noqa: E402

BASE = ROOT / "questions"

EXPECTED_OPTION_COUNTS = {
    "Q01": 0,
    "Q02": 5,
    "Q03": 0,
    "Q04": 4,
    "Q05": 4,
    "Q06": 5,
    "Q07": 4,
    "Q08": 0,
    "Q09": 5,
    "Q10": 4,
    "Q11": 4,
    "Q12": 0,
    "Q13": 4,
    "Q14": 4,
    "Q15": 4,
    "Q16": 0,
    "Q17": 4,
    "Q18": 4,
    "Q19": 4,
    "Q20": 0,
    "Q21": 4,
    "Q22": 4,
    "Q23": 4,
    "Q24": 4,
    "Q25": 4,
    "Q26": 4,
    "Q27": 0,
}

# Expected deal course lists from the PDF (SECTION 02)
EXPECTED_DEALS = {
    "DIGITAL_GROWTH": {
        "all": ["Digital Marketing", "Social Media Marketing", "Facebook & Instagram Ads", "Business Strategy", "Marketing Psychology", "Sales & Conversion Strategy", "Branding & Positioning"],
        "mobile_friendly": ["Digital Marketing", "Social Media Marketing", "Facebook & Instagram Ads", "Marketing Psychology", "Sales & Conversion Strategy", "Branding & Positioning"],
        "fast_monetization": ["Facebook & Instagram Ads", "Social Media Marketing", "Sales & Conversion Strategy"],
    },
    "CREATIVE_MEDIA": {
        "all": ["Graphic Designing", "Professional Video Editing", "Social Media Content Creation", "Creative Branding", "AI Image & Video Tools", "Visual Communication", "Content Production"],
        "mobile_friendly": ["Social Media Content Creation", "AI Image & Video Tools", "Visual Communication", "Content Production"],
        "fast_monetization": ["Social Media Content Creation", "AI Image & Video Tools", "Graphic Designing"],
    },
    "AI_AUTOMATION": {
        "all": ["Artificial Intelligence Fundamentals", "AI Tools & Productivity", "AI Agents Development", "Business Process Automation", "Marketing & Sales Automation", "Workflow Automation", "System Building"],
        "mobile_friendly": ["AI Tools & Productivity", "Marketing & Sales Automation", "Workflow Automation", "Business Process Automation"],
        "fast_monetization": ["AI Tools & Productivity", "Marketing & Sales Automation", "Workflow Automation"],
    },
    "WEB_ECOMMERCE": {
        "all": ["Web Development", "Website Designing", "WordPress / CMS", "E-Commerce Development", "Dropshipping", "Online Store Management", "Digital Product & Business Setup"],
        "mobile_friendly": ["WordPress / CMS", "E-Commerce Development", "Online Store Management", "Digital Product & Business Setup"],
        "fast_monetization": ["Dropshipping", "E-Commerce Development", "Online Store Management"],
    },
    "SALES_NLP": {
        "all": ["Sales Psychology", "NLP & Human Behavior", "Business Communication", "Negotiation Skills", "Customer Handling", "Public Speaking", "Spoken English"],
        "mobile_friendly": ["Sales Psychology", "NLP & Human Behavior", "Business Communication", "Negotiation Skills", "Customer Handling", "Public Speaking", "Spoken English"],
        "fast_monetization": ["Sales Psychology", "Negotiation Skills", "Customer Handling", "Public Speaking"],
    },
    "PERSONAL_BRAND": {
        "all": ["Personal Branding", "Social Media Management", "Content Strategy", "YouTube Automation", "Video Content Creation", "Public Speaking", "Digital Influence & Networking"],
        "mobile_friendly": ["Personal Branding", "Social Media Management", "Content Strategy", "YouTube Automation", "Video Content Creation", "Public Speaking", "Digital Influence & Networking"],
        "fast_monetization": ["YouTube Automation", "Social Media Management", "Personal Branding", "Video Content Creation"],
    },
    "DIGITAL_INCOME": {
        "all": ["Search Engine Optimization (SEO)", "Affiliate Marketing", "YouTube Automation", "Content Marketing", "Blogging", "Digital Marketing", "Online Audience Development"],
        "mobile_friendly": ["Affiliate Marketing", "YouTube Automation", "Content Marketing", "Blogging", "Digital Marketing", "Online Audience Development"],
        "fast_monetization": ["Affiliate Marketing", "YouTube Automation", "Content Marketing", "Digital Marketing"],
    },
    "FREELANCING_LAUNCH": {
        "all": ["Freelancing Fundamentals", "Skill Development & Packaging", "Client Hunting", "Proposal Writing", "Portfolio Development", "Client Communication", "Professional Networking", "Personal Branding"],
        "mobile_friendly": ["Freelancing Fundamentals", "Skill Development & Packaging", "Client Hunting", "Proposal Writing", "Portfolio Development", "Client Communication", "Professional Networking", "Personal Branding"],
        "fast_monetization": ["Freelancing Fundamentals", "Client Hunting", "Proposal Writing", "Client Communication"],
    },
}


def main() -> dict:
    report: dict[str, Any] = {"questions": {}, "deals": {}, "issues": []}

    bank = json.load(open(BASE / "career.agent.27.json", encoding="utf-8", errors="replace"))
    questions_by_id = {q["questionId"]: q for q in bank["questions"]}
    for qid, expected_count in EXPECTED_OPTION_COUNTS.items():
        q = questions_by_id.get(qid)
        if q is None:
            report["questions"][qid] = {"status": "missing"}
            report["issues"].append(f"{qid}: missing from bank")
            continue
        actual = len(q.get("options") or [])
        report["questions"][qid] = {"status": "ok" if actual == expected_count else f"MISMATCH exp={expected_count} act={actual}"}
        if actual != expected_count:
            report["issues"].append(f"{qid}: expected {expected_count} options, found {actual}")

    deals_by_id = {deal["id"]: deal for deal in DEALS}
    for deal_id, expected in EXPECTED_DEALS.items():
        deal = deals_by_id.get(deal_id)
        if deal is None:
            report["deals"][deal_id] = {"status": "missing"}
            report["issues"].append(f"{deal_id}: missing from catalog")
            continue
        actual_all = list(deal["courses"])
        actual_mobile = list(deal["mobileFriendlyCourses"])
        actual_fast = list(deal["fastMonetizationCourses"])
        ok = (
            actual_all == expected["all"]
            and actual_mobile == expected["mobile_friendly"]
            and actual_fast == expected["fast_monetization"]
        )
        report["deals"][deal_id] = {"status": "ok" if ok else "MISMATCH"}
        if not ok:
            report["issues"].append(f"{deal_id}: course lists differ from source PDF")

    out_path = ROOT / "reports" / "source_pdf_verification.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as handle:
        json.dump(report, handle, indent=2, ensure_ascii=False)
    print(json.dumps(report, indent=2, ensure_ascii=False))
    print(f"report written to {out_path}")


if __name__ == "__main__":
    main()
