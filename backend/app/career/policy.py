"""Post-generation guardrails applied to every report before it is returned.

The engine already encodes most policy in data/config. This module is the final
safety net: it sanitises promise-style language, enforces deal limits and budget
caps, hides course upsells for dedicated (MBBS/engineering-type) students, and
keeps PC-only recommendations out of mobile-only profiles. Every rule that fires
is recorded under ``result["guardrails"]`` for observability.
"""

from __future__ import annotations

import re
from typing import Any

from . import content

_VERSION = 1


def _regex_list() -> list[re.Pattern[str]]:
    return [re.compile(item, re.IGNORECASE) for item in content.guarantee_patterns()]


def _sanitize_string(text: str, banned: list[str], patterns: list[re.Pattern[str]]) -> tuple[str, bool]:
    changed = False
    replacements = content.safe_replacements()
    for phrase in banned:
        if phrase.lower() in text.lower():
            pattern = re.compile(re.escape(phrase), re.IGNORECASE)
            text = pattern.sub(replacements.get(phrase, "outcome-focused"), text)
            changed = True
    for pattern in patterns:
        if pattern.search(text):
            text = pattern.sub("outcome-focused", text)
            changed = True
    return text, changed


def _sanitize_tree(node: Any, banned: list[str], patterns: list[re.Pattern[str]]) -> int:
    """Recursively sanitise every string in a JSON-like tree (in place)."""
    changes = 0
    if isinstance(node, dict):
        for key in list(node.keys()):
            value = node[key]
            if isinstance(value, str):
                new_value, changed = _sanitize_string(value, banned, patterns)
                if changed:
                    node[key] = new_value
                    changes += 1
            else:
                changes += _sanitize_tree(value, banned, patterns)
    elif isinstance(node, list):
        for index, value in enumerate(node):
            if isinstance(value, str):
                new_value, changed = _sanitize_string(value, banned, patterns)
                if changed:
                    node[index] = new_value
                    changes += 1
            else:
                changes += _sanitize_tree(value, banned, patterns)
    return changes


def _limits() -> dict[str, Any]:
    return content.limits()


def _max_deals() -> int:
    try:
        return max(1, int(_limits().get("max_deals") or 3))
    except (TypeError, ValueError):
        return 3


def _trim_deals(report: dict[str, Any], applied: list[str]) -> None:
    module8 = report.get("module8") or {}
    deals = module8.get("deals")
    if isinstance(deals, list) and len(deals) > _max_deals():
        module8["deals"] = deals[: _max_deals()]
        applied.append("deal_limit")
    if isinstance(deals, list):
        for index, deal in enumerate(deals):
            if isinstance(deal, dict):
                deal["tierRole"] = "primary" if index == 0 else "complementary"


def _hidden_for_dedicated(report: dict[str, Any]) -> bool:
    module8 = report.get("module8") or {}
    return bool(module8.get("hideForDedicatedNonIt"))


def _dedicated_profession(result: dict[str, Any]) -> str:
    degree_abroad = result.get("degreeAbroad") or {}
    return str(degree_abroad.get("dedicatedProfession") or "").strip().lower()


def _mobile_only(result: dict[str, Any]) -> bool:
    dossier = result.get("dossier") or {}
    locks = dossier.get("hardConflictConstraints") or {}
    return bool(locks.get("ruleC_mobileOnlyFilter"))


def _drop_pc_only_deals(report: dict[str, Any], applied: list[str]) -> None:
    module8 = report.get("module8") or {}
    deals = module8.get("deals")
    if not isinstance(deals, list):
        return
    markers = content.pc_only_markers()
    kept = []
    for deal in deals:
        haystack = " ".join(
            [
                str(deal.get("title") or ""),
                " ".join(str(item) for item in (deal.get("essentialReasons") or [])),
            ]
        ).lower()
        if any(marker in haystack for marker in markers):
            applied.append("mobile_only_filter")
            continue
        kept.append(deal)
    module8["deals"] = kept


def apply_career_guardrails(result: dict[str, Any]) -> dict[str, Any]:
    applied: list[str] = []
    banned = content.banned_phrases()
    patterns = _regex_list()

    report = result.get("report") or {}
    langs = [report.get("english"), report.get("romanUrdu")]
    for lang_report in langs:
        if isinstance(lang_report, dict):
            _trim_deals(lang_report, applied)
            if _mobile_only(result):
                _drop_pc_only_deals(lang_report, applied)
            changes = _sanitize_tree(lang_report, banned, patterns)
            if changes:
                applied.append("phrase_sanitizer")

    dedicated = _dedicated_profession(result)
    if dedicated:
        for lang_report in langs:
            if isinstance(lang_report, dict):
                module8 = lang_report.setdefault("module8", {})
                module8["hideForDedicatedNonIt"] = True
        applied.append("dedicated_profession_hide")

    for key in ("fullReportEnglish", "fullReportRomanUrdu", "fullReport"):
        full = result.get(key)
        if isinstance(full, dict):
            changes = _sanitize_tree(full, banned, patterns)
            if changes:
                applied.append("phrase_sanitizer")
            if _mobile_only(result):
                rec = ((full.get("page_4_six_month_roadmap_and_earning") or {})
                       .get("smart_learning_recommendation") or {})
                courses = rec.get("specific_courses_to_focus")
                if isinstance(courses, list):
                    markers = content.pc_only_markers()
                    filtered = [
                        course
                        for course in courses
                        if not any(marker in str(course).lower() for marker in markers)
                    ]
                    if len(filtered) != len(courses):
                        rec["specific_courses_to_focus"] = filtered
                        applied.append("mobile_only_filter")

    # Final sweep: banned copy tokens may also appear in verdict, intelligenceReport
    # payloads or any other top-level strings.
    _sanitize_tree(result, banned, patterns)
    result["guardrails"] = {
        "version": _VERSION,
        "applied": sorted(set(applied)),
        "dedicatedProfession": dedicated or None,
        "mobileOnly": _mobile_only(result),
        "maxDeals": _max_deals(),
    }
    return result


def _recompute_budget(idea_report: dict[str, Any]) -> bool:
    limits = _limits()
    try:
        ratio = float(limits.get("max_test_budget_ratio") or 0.1)
        min_budget = int(limits.get("min_test_budget_pkr") or 1_500)
    except (TypeError, ValueError):
        return False
    module5 = idea_report.get("module5") or {}
    module6 = idea_report.get("module6") or {}
    try:
        capital = int(module5.get("startingCapitalPkr") or 0)
    except (TypeError, ValueError):
        capital = 0
    if capital <= 0:
        return False
    cap = max(min_budget, round(capital * ratio))
    current_label = str(module6.get("maxTestBudgetPkr") or "")
    match = re.search(r"([\d,]+)", current_label)
    current = int(match.group(1).replace(",", "")) if match else 0
    if current == cap:
        return False
    module6["maxTestBudgetPkr"] = f"PKR {cap:,} (<={round(ratio * 100)}% of capital)"
    if current > cap:
        note = (
            f"Test budget is capped at {round(ratio * 100)}% of capital. Do not unlock the "
            f"remaining {round((1 - ratio) * 100)}% (PKR {max(0, capital - cap):,}) until 5 "
            "paying orders clear."
        )
        module6["budgetCapNote"] = note
    return True


def apply_idea_guardrails(result: dict[str, Any]) -> dict[str, Any]:
    applied: list[str] = []
    banned = content.banned_phrases()
    patterns = _regex_list()

    modules = result.get("ideaReport") or {}
    for lang_report in modules.values():
        if not isinstance(lang_report, dict):
            continue
        _trim_deals(lang_report, applied)
        if _recompute_budget(lang_report):
            applied.append("budget_cap")
        changes = _sanitize_tree(lang_report, banned, patterns)
        if changes:
            applied.append("phrase_sanitizer")

    # Final sweep: banned copy tokens may also appear in verdict, intelligenceReport
    # payloads or any other top-level strings.
    _sanitize_tree(result, banned, patterns)
    result["guardrails"] = {
        "version": _VERSION,
        "applied": sorted(set(applied)),
        "maxDeals": _max_deals(),
    }
    return result
