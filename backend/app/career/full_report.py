"""Deterministic FullCareerDiagnosticReport builder.

Mirrors the TypeScript `buildDiagnosticReportVariant` in
`src/career-agent/websiteCareerRunner.ts` so the Python backend emits the exact
`MasterCareerReportJSON` (careerSchema.ts) + `master_revelation_five_parts`
(careerAgentTypes.ts) shapes consumed by the frontend PDF / dashboard.
"""

from __future__ import annotations

from typing import Any

from .catalog import INSTITUTE_METADATA, select_best_deals
from . import content
from .questions import selected_option, text_response

_MOTIVATIONAL_BANNER = content.motivational_banner_roman()
SEVEN_EARNING_CHANNELS = tuple(content.seven_earning_channels())


def _pick(lang: str, en: str, roman: str) -> str:
    return en if lang == "en" else roman


def _clamp(value: float, low: int = 0, high: int = 100) -> int:
    return int(max(low, min(high, round(value))))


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
    answers = assessment.get("answers") or {}
    text = text_response(answers, "Q24")
    if text:
        return text
    locks = dossier.get("hardConflictConstraints") or {}
    if locks.get("ruleC_mobileOnlyFilter"):
        return _pick(
            lang,
            "Mobile-First / Limited PC Access",
            "Mobile-First / Mehdood Wasail",
        )
    return _pick(lang, "Laptop/PC & Reliable Internet", "Laptop/PC aur Internet")


def _deal_careers(mobile_only: bool) -> dict[str, list[dict[str, str]]]:
    return content.deal_careers(mobile_only)


def _top_careers_for_dossier(
    dossier: dict[str, Any], lang: str
) -> list[dict[str, str]]:
    best = select_best_deals(dossier)
    primary = best.get("primary") or {}
    secondary = best.get("secondary")
    locks = dossier.get("hardConflictConstraints") or {}
    mobile_only = bool(locks.get("ruleC_mobileOnlyFilter"))
    table = _deal_careers(mobile_only)

    primary_list = table.get(str(primary.get("dealId")), table["FREELANCING_LAUNCH"])
    secondary_list = table.get(str(secondary.get("dealId"))) if secondary else None
    if not secondary_list:
        secondary_list = table["DIGITAL_GROWTH"]
    third_track = secondary_list[0] or primary_list[1]

    combined = [primary_list[0], primary_list[1], {**third_track, "match": "84%"}]
    return combined


def build_full_report(
    assessment: dict[str, Any],
    dossier: dict[str, Any],
    lang: str,
) -> dict[str, Any]:
    """Build a FullCareerDiagnosticReport for one language ("en" / "roman")."""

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
    archetypes = riasec.get("mappedArchetypes") or []
    primary_archetype = str(archetypes[0]) if archetypes else "Strategic Builder"
    secondary_archetype = str(archetypes[1]) if len(archetypes) > 1 else "Practical Problem Solver"
    top_code = str(riasec.get("topTwoCode") or "IA")

    user_name = str(assessment.get("userName") or "Student").strip() or "Student"
    city = str(assessment.get("city") or "Pakistan").strip() or "Pakistan"
    first_name = user_name.split()[0] if user_name.split() else user_name

    daily_hours = _daily_hours_label(assessment, lang)
    device_label = _device_label(assessment, dossier, lang)

    q01 = _get_excerpt(assessment, "Q01", _pick(lang, "your proudest personal milestone", "aapka woh lamha jis par aapko fakhr hua"))
    q03 = _get_excerpt(assessment, "Q03", _pick(lang, "your 5-year unconstrained vision", "aapka 5 saal ka khwab"))
    q08 = _get_excerpt(assessment, "Q08", _pick(lang, "learning a skill independently", "khud se koi hunar seekhna"))
    q12 = _get_excerpt(assessment, "Q12", _pick(lang, "work that energizes you naturally", "woh kaam jo baghair thakawat khushi deta hai"))
    q16 = _get_excerpt(assessment, "Q16", _pick(lang, "standing firm under pressure", "sakht dabao mein datay rehna"))
    q20 = _get_excerpt(assessment, "Q20", _pick(lang, "practical real-world execution", "aapka amli tajurba"))
    q25 = _get_excerpt(assessment, "Q25", str(pre_lock.get("rawFearSignal") or ""))
    q26 = _get_excerpt(assessment, "Q26", _pick(lang, "dignified halal growth", "izzat-dar aur mustahkam kamai"))
    q27 = _get_excerpt(assessment, "Q27", _pick(lang, "your real-life ground reality", "aapki zindagi ki asal haqeeqat"))

    top_careers = _top_careers_for_dossier(dossier, lang)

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
            "Realistic Minimum Timeline to First $100/Month: 2.5 to 3.5 Months (Month 1-2 "
            "focused fast-monetization training + Month 3 live Smart Learning internship & "
            "local/freelance client outreach). Zero false overnight promises — consistent "
            "daily execution drives results.",
            "Pehla $100/Month ($100 mahana) hasil karne ki haqeeqi muddat: 2.5 se 3.5 Maah "
            "(Maah 1-2 tez-tar practical skill training + Maah 3 Smart Learning ki live "
            "internship aur local/freelance clients). Koi jhoota raaton-raat wada nahi — "
            "rozana pabandi se kaam hi nateeja deta hai.",
        )
    else:
        milestone = _pick(
            lang,
            "Realistic Minimum Timeline to First $100/Month: 3 to 4 Months (Months 1-2 Skill "
            "Foundation + Month 3 Hands-On Smart Learning Internship + Month 4 Paid Portfolio "
            "Client). Built for durable, compounding income.",
            "Pehla $100/Month ($100 mahana) hasil karne ki haqeeqi muddat: 3 se 4 Maah (Maah 1-2 "
            "Buniyadi Practical Skill + Maah 3 Smart Learning Internship + Maah 4 Paid Client "
            "Launch). Mustahkam aur barhne wali kamai ke liye.",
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

    return {
        "language": schema_language,
        "page_1_personality_and_nlp": {
            "motivational_banner": _pick(
                lang,
                "Every human being is wired differently — once you understand your true "
                "personality, you can achieve extraordinary breakthroughs that seem impossible "
                "to others.",
                _MOTIVATIONAL_BANNER,
            ),
            "nlp_personality_type": f"{primary_archetype} ({top_code}) · {vak_primary.replace('_', ' ')}",
            "archetype_three_line_summary": _pick(
                lang,
                f"{first_name} ({city}), your psychometric fingerprint combines "
                f"{primary_archetype} and {secondary_archetype} ({top_code}). Your Meta-Programs "
                f"show {str(meta.get('motivationDirection', '')).replace('_', ' ')} energy with a "
                f"{str(meta.get('referenceFrame', '')).replace('_', ' ')} decision compass. "
                f"Aligned with your {device_label}, you thrive when practical execution meets "
                "meaningful results.",
                f"{first_name} ({city}), aapka psychometric naqsha {primary_archetype} aur "
                f"{secondary_archetype} ({top_code}) ki qudrati taqat dikhata hai. Aapke dimagh "
                f"ka pattern {str(meta.get('motivationDirection', '')).replace('_', ' ')} aur "
                f"{str(meta.get('referenceFrame', '')).replace('_', ' ')} hai. Apne {device_label} "
                f"aur rozana {daily_hours} ke saath aap amli kaam mein sab se behtar perform karte hain.",
            ),
            "deep_temperament_analysis": _pick(
                lang,
                f"{industriousness} Your emotional resilience is {big.get('emotionalStability')} "
                f"and grit is {big.get('gritAndRecovery')}. In Q01 you shared pride in \"{q01}\", "
                f"and in Q03 your unconstrained vision pointed toward \"{q03}\". This proves your "
                "nervous system comes alive through purposeful creation rather than blind conformity.",
                f"{industriousness} Aapka emotional balance {big.get('emotionalStability')} aur "
                f"mushkilat mein datay rehne ka hosla (Grit) {big.get('gritAndRecovery')} hai. Q01 "
                f"mein aapne \"{q01}\" par fakhr zahir kiya aur Q03 mein \"{q03}\" ka khwab bayan "
                "kiya — jo sabit karta hai ke aap maqsad aur amli takhleeq se zinda rehte hain, "
                "be-maqsad bandishon se nahi.",
            ),
            "meta_programs_breakdown": {
                "motivation": str(meta.get("motivationDirection", "")).replace("_", " "),
                "reference": str(meta.get("referenceFrame", "")).replace("_", " "),
                "focus": str(meta.get("chunkSize", "")).replace("_", " "),
                "style": str(meta.get("decisionStyle", "")).replace("_", " "),
            },
            "vak_sensory_profile": {
                "dominant_channel": vak_primary.replace("_", " "),
                "learning_and_work_implication": _pick(
                    lang,
                    f"Your primary intake channel is {vak_primary.replace('_', ' ')}. Learn "
                    "through live visual breakdowns, real demonstrations, and hands-on client "
                    "simulations rather than dry textbook theory.",
                    f"Aapka buniyadi seekhne ka zariya {vak_primary.replace('_', ' ')} hai. Sookhi "
                    "kitabi theory ke bajaye live practical demonstrations aur haath se kaam karke "
                    "aap 3x zyada tezi se seekhte hain.",
                ),
            },
        },
        "page_2_positive_strengths_and_cognitive_dna": {
            "zero_negativity_framing_note": _pick(
                lang,
                f"Every challenge in your past was never a sign of low capability — it was simply "
                f"a mismatch between your natural {top_code} wiring and conventional expectations.",
                f"Maazi ki har rukawat aapki kamzori nahi thi — balke aapki qudrati {top_code} "
                "shakhsiyat aur ghalat track ke darmiyan mismatch ka nateeja thi.",
            ),
            "what_you_are_made_for": [
                {
                    "strength_title": _pick(
                        lang,
                        f"1. {primary_archetype} Instinct",
                        f"1. {primary_archetype} Ki Qudrati Salahiyat",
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
                        "3. Pressure Endurance & Recovery",
                        "3. Dabao Mein Kharay Rehne Ka Hosla",
                    ),
                    "proof_from_answers": _pick(
                        lang,
                        f"Backed by your Q16 grit story: \"{q16}\".",
                        f"Q16 mein mushkil waqt par qabu pane ka saboot: \"{q16}\".",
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
                    f"{str(meta.get('chunkSize', '')).replace('_', ' ')} thinker with "
                    f"{str(meta.get('decisionStyle', '')).replace('_', ' ')} execution preference "
                    f"({vak_primary.replace('_', ' ')}).",
                    f"{str(meta.get('chunkSize', '')).replace('_', ' ')} soch aur "
                    f"{str(meta.get('decisionStyle', '')).replace('_', ' ')} kaam karne ka andaaz "
                    f"({vak_primary.replace('_', ' ')}).",
                ),
                "discipline_score_and_audit": _pick(
                    lang,
                    f"Conscientiousness: {conscientiousness}. {consistency_note}",
                    f"Discipline Level: {conscientiousness}. {consistency_note}",
                ),
                "emotional_resilience_and_grit": _pick(
                    lang,
                    f"Emotional Stability: {big.get('emotionalStability')} | Grit: "
                    f"{big.get('gritAndRecovery')}. "
                    + (
                        "14-Day Micro-Wins Protocol activated for rapid confidence."
                        if big.get("needsFourteenDayMicroWins")
                        else "Ready for structured 30-day sprint execution."
                    ),
                    f"Emotional Stability: {big.get('emotionalStability')} | Grit: "
                    f"{big.get('gritAndRecovery')}. "
                    + (
                        "Confidence barhanay ke liye 14-Day Micro-Wins protocol active kiya gaya hai."
                        if big.get("needsFourteenDayMicroWins")
                        else "30-day structured sprint ke liye tayar."
                    ),
                ),
            },
        },
        "page_3_career_fit_vs_mismatch": {
            "top_3_careers": [
                {
                    "rank": index + 1,
                    "career_title": c["title"],
                    "match_percentage": c["match"],
                    "why_it_fits_your_soul": _pick(lang, c["whyFitsEn"], c["whyFitsRoman"]),
                    "earning_timeline": _pick(lang, c["timelineEn"], c["timelineRoman"]),
                    "pakistani_market_scope": _pick(lang, c["scopeEn"], c["scopeRoman"]),
                }
                for index, c in enumerate(top_careers)
            ],
            "what_not_to_do": {
                "avoid_jobs_and_fields": avoid_jobs,
                "avoid_degrees_and_colleges": _pick(
                    lang,
                    "Avoid unaccredited generic theory-only diplomas or 4-year degrees chosen "
                    "purely out of peer pressure without a parallel practical income skill.",
                    "Sirf muashray ke dabao mein aakar bina practical skill wali generic theory "
                    "degrees ya be-maqsad ratta diplomas mein 2-4 saal zaya karne se bachein.",
                ),
                "why_they_drain_you": _pick(
                    lang,
                    f"Your non-negotiable boundary (Q26: \"{q26}\") and "
                    f"{str(tone.get('personaSegment', '')).replace('_', ' ')} reality clash "
                    "directly with slow, rigid, low-autonomy tracks.",
                    f"Aapke buniyadi usool (Q26: \"{q26}\") aur aapki maujooda zindagi ke halaat "
                    "sust aur boring tracks se bilkul takrate hain.",
                ),
            },
        },
        "page_4_six_month_roadmap_and_earning": {
            "ai_and_skill_reality_note": _pick(
                lang,
                "In 2026-2027 Pakistan, degrees alone no longer guarantee income — professionals "
                "who pair human judgment with AI & practical execution win the market.",
                "2026-2027 ke daur mein sirf degree kafi nahi rahi — kamyabi unhein milti hai jo "
                "apni qudrati salahiyat ko practical digital skill aur AI tools ke saath jor kar "
                "market mein utartay hain.",
            ),
            "ikigai_and_learning_strategy": {
                "missing_ikigai_piece": str(prematch.get("ikigaiMissingPiece") or ""),
                "drop_off_risk_and_fix": str(prematch.get("kolbDropOffRiskAndFix") or ""),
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
                "primary_deal": primary_deal_name,
                "specific_courses_to_focus": recommended_courses,
                "secondary_deal": str(prematch.get("secondaryDealName") or "None"),
                "why_this_matches_you": _pick(
                    lang,
                    f"Matched automatically to your {top_code} profile, "
                    f"{vak_primary.replace('_', ' ')} learning style, and {device_label} availability.",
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
                    f"Start {primary_deal_name} focused on "
                    f"{', '.join(recommended_courses[:3])} with {institute_name} mentorship.",
                    f"{institute_name} ki mentorship mein {primary_deal_name} "
                    f"({', '.join(recommended_courses[:3])}) se aaghaz karein.",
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
                    "Month 3 (1-Month Hands-On Internship INSIDE Smart Learning): Work on live "
                    "agency tasks, real client briefs, and feedback loops inside "
                    f"{institute_name} to turn classroom skill into market confidence.",
                    "Month 3 (Smart Learning ke ANDAR 1-Maah ki Hands-On Internship): Live "
                    "projects, asli client tasks aur senior mentors ke saath kaam karke apni skill "
                    "ko market-ready banayein.",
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
                f"{first_name}, beneath the surface you operate as a \"{primary_archetype}\" "
                f"({top_code}).\n"
                f"• Industriousness vs. Orderliness: {industriousness}\n"
                f"• Top 2 Core Psychological Drivers: "
                f"{' & '.join(core_drivers).replace('_', ' ')} (evidenced in Q01: \"{q01}\" & "
                f"Q03: \"{q03}\").\n"
                f"• Energy Audit: {energy_audit}\n"
                f"• Hidden Superpower: Your {vak_primary.replace('_', ' ')} processing allows you "
                "to grasp real-world patterns quickly once shown practical proof.",
                f"{first_name}, aapki asal shakhsiyat ka aaina \"{primary_archetype}\" ({top_code}) "
                "hai.\n"
                f"• Industriousness banam Orderliness: {industriousness}\n"
                f"• Aapke Top 2 Core Drivers: "
                f"{' aur '.join(core_drivers).replace('_', ' ')} (jiska saboot Q01: \"{q01}\" aur "
                f"Q03: \"{q03}\" mein mojood hai).\n"
                f"• Energy Audit: {energy_audit}\n"
                f"• Posheeda Taqat: Aapka {vak_primary.replace('_', ' ')} dimagh jab kisi kaam ka "
                "amli nateeja dekh le to tezi se maharat hasil karta hai.",
            ),
            "part_2_friction_forensics": _pick(
                lang,
                f"Right Engine on the Wrong Track: When you struggled before, it was NOT laziness "
                f"or low intelligence — you tried running a {primary_archetype} engine on a track "
                f"built for passive compliance. {hesitation} {consistency_note} Once we align your "
                f"daily {daily_hours} with structured practical outcomes on {device_label}, "
                "friction turns into flow.",
                f"Right Engine on the Wrong Track (Sahi Engine, Ghalat Patri): Maazi mein jahan aap "
                f"rukay ya thakawat mehsoos ki, woh aapki na-ahli nahi thi — balke aap apne "
                f"\"{primary_archetype}\" engine ko ek aisi patri par chala rahe thay jo aapke "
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
                    "prepare for your Month-3 hands-on internship.",
                    "Days 31-60 (Asli Portfolio aur Saboot): 3 commercial-grade portfolio projects "
                    "tayar karein, Smart Learning ke mentors se feedback le kar apna offer/profile "
                    "mazboot banayein aur Month-3 ki internship ke liye tayar hon.",
                ),
                "days_61_to_90_positioning_momentum": _pick(
                    lang,
                    "Days 61-90 (Smart Learning Internship & First Client Momentum): Complete your "
                    "1-month live internship inside Smart Learning Institute, launch daily outreach "
                    "across Fiverr/Upwork, LinkedIn & local leads, and target your first paid "
                    "milestone.",
                    "Days 61-90 (Smart Learning Internship aur Client Momentum): Smart Learning "
                    "Institute ke andar 1-maah ki hands-on internship mukammal karein, "
                    "Fiverr/Upwork, LinkedIn aur local market mein daily outreach shuru karein aur "
                    "apna pehla paid project hasil karein.",
                ),
            },
        },
    }
