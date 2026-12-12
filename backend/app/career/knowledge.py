from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any

_KNOWLEDGE_DIR = Path(__file__).resolve().parent / "knowledge"


@lru_cache(maxsize=4)
def load_knowledge(edition: str = "2026.12") -> dict[str, Any]:
    path = _KNOWLEDGE_DIR / f"{edition.split('.')[0]}.json"
    if not path.exists():
        path = _KNOWLEDGE_DIR / "2026.json"
    return json.loads(path.read_text(encoding="utf-8"))


def source_urls(knowledge: dict[str, Any] | None = None) -> list[str]:
    data = knowledge or load_knowledge()
    urls: list[str] = []
    for source in data.get("sources", []):
        if isinstance(source, dict) and source.get("url"):
            urls.append(str(source["url"]))
    return urls


def deal_context(deal_id: str, knowledge: dict[str, Any] | None = None) -> dict[str, Any]:
    data = knowledge or load_knowledge()
    deals = data.get("deals") or {}
    return deals.get(deal_id, {}) if isinstance(deals, dict) else {}


def category_guidance(category: str, knowledge: dict[str, Any] | None = None) -> dict[str, Any]:
    data = knowledge or load_knowledge()
    guidance = data.get("category_guidance") or {}
    return guidance.get(category, {}) if isinstance(guidance, dict) else {}


def skills(knowledge: dict[str, Any] | None = None) -> list[str]:
    data = knowledge or load_knowledge()
    block = data.get("skills_2026") or {}
    values = block.get("top_core_skills") if isinstance(block, dict) else []
    return [str(item) for item in values] if isinstance(values, list) else []


def market(knowledge: dict[str, Any] | None = None) -> dict[str, Any]:
    data = knowledge or load_knowledge()
    block = data.get("pakistan_market") or {}
    return block if isinstance(block, dict) else {}


def degree_roi(knowledge: dict[str, Any] | None = None) -> dict[str, Any]:
    data = knowledge or load_knowledge()
    block = data.get("degree_roi") or {}
    return block if isinstance(block, dict) else {}
