"""Central, data-driven content + guardrail configuration loader.

All report copy that used to be hardcoded in Python now lives in JSON under
``app/data`` so it can be edited without touching code. Loaders are cached.
"""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

_DATA_DIR = Path(__file__).resolve().parent.parent / "data"


@lru_cache(maxsize=None)
def _load(filename: str) -> dict[str, Any]:
    path = _DATA_DIR / filename
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def _report_content() -> dict[str, Any]:
    return _load("career_report_content.json")


def guardrails() -> dict[str, Any]:
    return _load("guardrails.json")


def deal_careers(mobile_only: bool = False) -> dict[str, list[dict[str, str]]]:
    table = _report_content().get("deal_careers") or {}
    key = "mobile_only" if mobile_only else "default"
    return table.get(key) or table.get("default") or {}


def motivational_banner_roman() -> str:
    return str(_report_content().get("motivational_banner_roman") or "")


def seven_earning_channels() -> list[str]:
    return list(_report_content().get("seven_earning_channels") or [])


def category(key: str) -> dict[str, Any]:
    return (guardrails().get("categories") or {}).get(key) or {}


def idea_defaults() -> dict[str, Any]:
    return guardrails().get("idea_defaults") or {}


def limits() -> dict[str, Any]:
    return guardrails().get("limits") or {}


def banned_phrases() -> list[str]:
    return [str(item) for item in (guardrails().get("banned_phrases") or [])]


def safe_replacements() -> dict[str, str]:
    return {
        str(key): str(value)
        for key, value in (guardrails().get("safe_replacements") or {}).items()
    }


def guarantee_patterns() -> list[str]:
    return [str(item) for item in (guardrails().get("guarantee_patterns") or [])]


def dedicated_professions() -> list[str]:
    return [str(item).lower() for item in (guardrails().get("dedicated_professions") or [])]


def pc_only_markers() -> list[str]:
    return [str(item).lower() for item in (guardrails().get("pc_only_markers") or [])]
