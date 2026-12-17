from __future__ import annotations

from typing import Any

DEALS: tuple[dict[str, Any], ...] = (
    {
        "id": "DIGITAL_GROWTH",
        "name": "Digital Business Growth Deal",
        "courses": [
            "Digital Marketing",
            "Social Media Marketing",
            "Facebook & Instagram Ads",
            "Business Strategy",
            "Marketing Psychology",
            "Sales & Conversion Strategy",
            "Branding & Positioning",
        ],
        "targetRiasecCodes": ["E", "S", "C"],
        "targetVakChannels": ["Visual", "Auditory_Verbal"],
        "mobileFriendly": True,
        "mobileFriendlyCourses": [
            "Digital Marketing",
            "Social Media Marketing",
            "Facebook & Instagram Ads",
            "Marketing Psychology",
            "Sales & Conversion Strategy",
            "Branding & Positioning",
        ],
        "fastMonetizationCourses": [
            "Facebook & Instagram Ads",
            "Social Media Marketing",
            "Sales & Conversion Strategy",
        ],
    },
    {
        "id": "CREATIVE_MEDIA",
        "name": "Creative Media & Visual Production Deal",
        "courses": [
            "Graphic Designing",
            "Professional Video Editing",
            "Social Media Content Creation",
            "Creative Branding",
            "AI Image & Video Tools",
            "Visual Communication",
            "Content Production",
        ],
        "targetRiasecCodes": ["A", "E", "S"],
        "targetVakChannels": ["Visual", "Kinesthetic_Practical"],
        "mobileFriendly": True,
        "mobileFriendlyCourses": [
            "Social Media Content Creation",
            "AI Image & Video Tools",
            "Visual Communication",
            "Content Production",
        ],
        "fastMonetizationCourses": [
            "Social Media Content Creation",
            "AI Image & Video Tools",
            "Graphic Designing",
        ],
    },
    {
        "id": "AI_AUTOMATION",
        "name": "AI Automation & Smart Systems Deal",
        "courses": [
            "Artificial Intelligence Fundamentals",
            "AI Tools & Productivity",
            "AI Agents Development",
            "Business Process Automation",
            "Marketing & Sales Automation",
            "Workflow Automation",
            "System Building",
        ],
        "targetRiasecCodes": ["I", "C", "E"],
        "targetVakChannels": ["Visual", "Auditory_Verbal", "Kinesthetic_Practical"],
        "mobileFriendly": True,
        "mobileFriendlyCourses": [
            "AI Tools & Productivity",
            "Marketing & Sales Automation",
            "Workflow Automation",
            "Business Process Automation",
        ],
        "fastMonetizationCourses": [
            "AI Tools & Productivity",
            "Marketing & Sales Automation",
            "Workflow Automation",
        ],
    },
    {
        "id": "WEB_ECOMMERCE",
        "name": "Web & E-Commerce Business Launch Deal",
        "courses": [
            "Web Development",
            "Website Designing",
            "WordPress / CMS",
            "E-Commerce Development",
            "Dropshipping",
            "Online Store Management",
            "Digital Product & Business Setup",
        ],
        "targetRiasecCodes": ["C", "E", "I"],
        "targetVakChannels": ["Visual", "Kinesthetic_Practical"],
        "mobileFriendly": False,
        "mobileFriendlyCourses": [
            "WordPress / CMS",
            "E-Commerce Development",
            "Online Store Management",
            "Digital Product & Business Setup",
        ],
        "fastMonetizationCourses": [
            "Dropshipping",
            "E-Commerce Development",
            "Online Store Management",
        ],
    },
    {
        "id": "SALES_NLP",
        "name": "Sales Psychology & Business Communication Deal",
        "courses": [
            "Sales Psychology",
            "NLP & Human Behavior",
            "Business Communication",
            "Negotiation Skills",
            "Customer Handling",
            "Public Speaking",
            "Spoken English",
        ],
        "targetRiasecCodes": ["E", "S", "C"],
        "targetVakChannels": ["Auditory_Verbal", "Kinesthetic_Practical"],
        "mobileFriendly": True,
        "mobileFriendlyCourses": [
            "Sales Psychology",
            "NLP & Human Behavior",
            "Business Communication",
            "Negotiation Skills",
            "Customer Handling",
            "Public Speaking",
            "Spoken English",
        ],
        "fastMonetizationCourses": [
            "Sales Psychology",
            "Negotiation Skills",
            "Customer Handling",
            "Public Speaking",
        ],
    },
    {
        "id": "PERSONAL_BRAND",
        "name": "Personal Brand & Digital Influence Deal",
        "courses": [
            "Personal Branding",
            "Social Media Management",
            "Content Strategy",
            "YouTube Automation",
            "Video Content Creation",
            "Public Speaking",
            "Digital Influence & Networking",
        ],
        "targetRiasecCodes": ["A", "E", "S"],
        "targetVakChannels": ["Visual", "Auditory_Verbal"],
        "mobileFriendly": True,
        "mobileFriendlyCourses": [
            "Personal Branding",
            "Social Media Management",
            "Content Strategy",
            "YouTube Automation",
            "Video Content Creation",
            "Public Speaking",
            "Digital Influence & Networking",
        ],
        "fastMonetizationCourses": [
            "YouTube Automation",
            "Social Media Management",
            "Personal Branding",
            "Video Content Creation",
        ],
    },
    {
        "id": "DIGITAL_INCOME",
        "name": "Digital Income & Online Marketing Deal",
        "courses": [
            "Search Engine Optimization (SEO)",
            "Affiliate Marketing",
            "YouTube Automation",
            "Content Marketing",
            "Blogging",
            "Digital Marketing",
            "Online Audience Development",
        ],
        "targetRiasecCodes": ["I", "E", "A"],
        "targetVakChannels": ["Visual", "Auditory_Verbal"],
        "mobileFriendly": True,
        "mobileFriendlyCourses": [
            "Affiliate Marketing",
            "YouTube Automation",
            "Content Marketing",
            "Blogging",
            "Digital Marketing",
            "Online Audience Development",
        ],
        "fastMonetizationCourses": [
            "Affiliate Marketing",
            "YouTube Automation",
            "Content Marketing",
            "Digital Marketing",
        ],
    },
    {
        "id": "FREELANCING_LAUNCH",
        "name": "Freelancing & Professional Career Launch Deal",
        "courses": [
            "Freelancing Fundamentals",
            "Skill Development & Packaging",
            "Client Hunting",
            "Proposal Writing",
            "Portfolio Development",
            "Client Communication",
            "Professional Networking",
            "Personal Branding",
        ],
        "targetRiasecCodes": ["E", "C", "S"],
        "targetVakChannels": ["Auditory_Verbal", "Kinesthetic_Practical"],
        "mobileFriendly": True,
        "mobileFriendlyCourses": [
            "Freelancing Fundamentals",
            "Skill Development & Packaging",
            "Client Hunting",
            "Proposal Writing",
            "Portfolio Development",
            "Client Communication",
            "Professional Networking",
            "Personal Branding",
        ],
        "fastMonetizationCourses": [
            "Freelancing Fundamentals",
            "Client Hunting",
            "Proposal Writing",
            "Client Communication",
        ],
    },
)

DEAL_BY_ID = {deal["id"]: deal for deal in DEALS}
DEAL_NUMBER = {deal["id"]: f"{index:02d}" for index, deal in enumerate(DEALS, start=1)}

INSTITUTE_METADATA = {
    "name": "Smart Learning Institute",
    "physicalCounselingCampus": "Wah Cantt, Barrier No. 3, Ahmad Nagar Stop",
    "sevenEarningChannels": [
        "1. International Freelancing (Fiverr / Upwork)",
        "2. LinkedIn Direct High-Ticket Clients",
        "3. Running Meta (Facebook/Instagram) Ads for daily local/global leads",
        "4. Starting your own Micro-Agency / Service Company",
        "5. Remote or Local Corporate Job",
        "6. Consulting & Project-Based Contracts",
        "7. Digital Assets / E-Commerce / Content Monetization",
    ],
}

PERSONA_TONE_MAPPINGS = {
    "Unemployed_Confused_Youth": {
        "toneDirective": (
            'Empathetic big-brother/mentor tone. "Beta, tension na lo. Hum mil ke rasta '
            'nikalen ge." Focus on clarity, step-by-step, removing overwhelm.'
        ),
        "conversionTrigger": "Aspiration_Freedom",
    },
    "Financially_Pressured_Breadwinner": {
        "toneDirective": (
            'Urgent, respectful, practical. "Waqt kam hai, action zaroori hai." Lead with '
            "fast ROI, daily cash flow, family responsibility honor."
        ),
        "conversionTrigger": "Loss_Aversion_Urgency",
    },
    "Homemaker_Mobility_Restricted": {
        "toneDirective": (
            'Respectful, empowering, home-based focus. "Ghar se hi kam chala sakte hain." '
            "Mobile-only, flexible hours, family-first language. Use ONLY when mobility restriction is explicitly evidenced."
        ),
        "conversionTrigger": "Aspiration_Freedom",
    },
    "Home_Based_Learner": {
        "toneDirective": (
            "Practical, respectful, home-friendly. Focus on flexible learning from available resources without assuming mobility/family restrictions."
        ),
        "conversionTrigger": "Aspiration_Freedom",
    },
    "Mobility_Restricted_Home_Based": {
        "toneDirective": (
            "Respectful, empowering, home-based focus. Use only when mobility restriction is explicitly stated by the student."
        ),
        "conversionTrigger": "Aspiration_Freedom",
    },
    "Ambitious_Builder": {
        "toneDirective": (
            'Challenging, visionary, scale-focused. "Choti soch nahi, bari game khelni hai." '
            "High-level strategy, 7 earning channels, agency building."
        ),
        "conversionTrigger": "Aspiration_Freedom",
    },
}


def _riasec(dossier: dict[str, Any]) -> dict[str, Any]:
    profile = dossier.get("riasecProfile") or {}
    return profile if isinstance(profile, dict) else {}


def _vak(dossier: dict[str, Any]) -> dict[str, Any]:
    channel = dossier.get("vakSensoryChannel") or {}
    return channel if isinstance(channel, dict) else {}


def _locks(dossier: dict[str, Any]) -> dict[str, Any]:
    locks = dossier.get("hardConflictConstraints") or {}
    return locks if isinstance(locks, dict) else {}


def _persona(dossier: dict[str, Any]) -> str:
    tone = dossier.get("pakistaniToneAndConversion") or {}
    return str(tone.get("personaSegment") or "Unemployed_Confused_Youth")


def calculate_deal_score(deal: dict[str, Any], dossier: dict[str, Any]) -> dict[str, Any]:
    riasec = _riasec(dossier)
    scores = riasec.get("scores") or {}
    top_codes = list(str(riasec.get("topTwoCode") or ""))
    vak = _vak(dossier)
    vak_scores = vak.get("scores") or {}
    locks = _locks(dossier)

    riasec_score = 0
    for code in top_codes:
        if code in deal["targetRiasecCodes"]:
            riasec_score += 25

    vak_score = 0
    if vak.get("primary") in deal["targetVakChannels"]:
        vak_score = 30
    else:
        for channel in deal["targetVakChannels"]:
            key = {
                "visual": "visual",
                "auditoryVerbal": "auditoryVerbal",
                "kinestheticPractical": "kinestheticPractical",
            }.get(channel)
            if key and float(vak_scores.get(key) or 0) > 30:
                vak_score = 15
                break

    mobile_only = bool(locks.get("ruleC_mobileOnlyFilter"))
    urgent = bool(locks.get("ruleB_urgentCashTwoPhaseRequired"))
    low_discipline = bool(locks.get("ruleA_lowDiscipline"))

    mobile_score = (25 if deal["mobileFriendly"] else -50) if mobile_only else (10 if deal["mobileFriendly"] else 0)
    urgency_score = (20 if deal["fastMonetizationCourses"] else -30) if urgent else 0

    persona = _persona(dossier)
    enterprising = float(scores.get("Enterprising") or 0)
    artistic = float(scores.get("Artistic") or 0)
    social = float(scores.get("Social") or 0)
    investigative = float(scores.get("Investigative") or 0)

    persona_bonus = 0
    if persona == "Financially_Pressured_Breadwinner" and enterprising >= 60 and urgent and mobile_only:
        if deal["id"] in {"SALES_NLP", "DIGITAL_GROWTH", "FREELANCING_LAUNCH", "DIGITAL_INCOME"}:
            persona_bonus += 35
        if deal["id"] in {"CREATIVE_MEDIA", "PERSONAL_BRAND"}:
            persona_bonus -= 20

    if persona == "Homemaker_Mobility_Restricted" and mobile_only and (social >= 60 or artistic >= 60):
        if deal["id"] in {"SALES_NLP", "PERSONAL_BRAND", "CREATIVE_MEDIA"}:
            persona_bonus += 30

    if investigative >= 60 and urgent and deal["id"] in {"AI_AUTOMATION", "DIGITAL_INCOME"}:
        persona_bonus += 30

    if artistic >= 60 and low_discipline and not urgent and deal["id"] in {"CREATIVE_MEDIA", "PERSONAL_BRAND"}:
        persona_bonus += 25

    if persona == "Ambitious_Builder" and enterprising >= 60 and not mobile_only and not urgent:
        if deal["id"] in {"DIGITAL_GROWTH", "WEB_ECOMMERCE"}:
            persona_bonus += 30

    if low_discipline and deal["id"] == "FREELANCING_LAUNCH":
        persona_bonus += 15
    if low_discipline and deal["id"] in {"WEB_ECOMMERCE", "AI_AUTOMATION"}:
        persona_bonus -= 15

    recommended = list(deal["courses"])
    if mobile_only:
        recommended = list(deal["mobileFriendlyCourses"])
    if urgent:
        fast = [
            course
            for course in deal["fastMonetizationCourses"]
            if (not mobile_only or course in deal["mobileFriendlyCourses"])
        ]
        recommended = fast + [course for course in recommended if course not in fast]
    if low_discipline:
        structured = {
            "Freelancing Fundamentals",
            "Client Hunting",
            "Proposal Writing",
            "Portfolio Development",
            "Skill Development & Packaging",
            "Client Communication",
            "Professional Networking",
        }
        structured_first = [course for course in recommended if course in structured]
        remaining = [course for course in recommended if course not in structured]
        recommended = structured_first + remaining

    return {
        "dealId": deal["id"],
        "dealName": deal["name"],
        "score": riasec_score + vak_score + mobile_score + urgency_score + persona_bonus,
        "matchedRiasec": riasec_score,
        "matchedVak": vak_score,
        "mobileCompatibility": mobile_score,
        "urgencyCompatibility": urgency_score,
        "recommendedCourses": recommended,
    }


def select_best_deals(dossier: dict[str, Any]) -> dict[str, Any]:
    scored = [calculate_deal_score(deal, dossier) for deal in DEALS]
    scored.sort(key=lambda item: item["score"], reverse=True)
    primary = scored[0]
    second = scored[1] if len(scored) > 1 else None
    secondary = second if second and second["score"] > primary["score"] * 0.6 else None
    return {"primary": primary, "secondary": secondary}


def deal_metadata(deal_id: str) -> dict[str, Any]:
    return DEAL_BY_ID.get(deal_id, {})
