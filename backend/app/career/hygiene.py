from __future__ import annotations

import re
from typing import Any

_RAW_PATTERNS = (
    re.compile(r"\bOption\s+[A-E]\b", re.IGNORECASE),
    re.compile(r"\bMode\s+[A-Z]\b", re.IGNORECASE),
    re.compile(r"\bCATEGORY_\d[A-Z_]*\b", re.IGNORECASE),
    re.compile(r"\bREP_[A-Z0-9]+\b", re.IGNORECASE),
    re.compile(r"\b[A-Z]{2,}_[A-Z0-9_]+\b"),
    re.compile(r"\bQ\d{2}\b"),
)
# Hard bugs: option/mode/category/internal codes or fused/duplicated words.
_HARD_PATTERNS = (
    re.compile(r"\bOption\s+[A-E]\b", re.IGNORECASE),
    re.compile(r"\bMode\s+[A-Z]\b", re.IGNORECASE),
    re.compile(r"\bCATEGORY_\d[A-Z_]*\b", re.IGNORECASE),
    re.compile(r"\bREP_[A-Z0-9]+\b", re.IGNORECASE),
    re.compile(r"\b[A-Z]{2,}_[A-Z0-9_]+\b"),
)

_FUSED = {
    "jawabaur": "jawab aur",
    "aapkizindagi": "aap ki zindagi",
    "kaamkarte": "kaam karte",
    "shuruatkaren": "shuruat karen",
}


def dedupe_words(text: str) -> str:
    previous = None
    while previous != text:
        previous = text
        text = re.sub(r"\b(\w+)(\s+\1\b)+", r"\1", text, flags=re.IGNORECASE)
    return text


def sanitize_text(value: str) -> str:
    text = str(value or "")
    for pattern in _RAW_PATTERNS:
        text = pattern.sub("", text)
    lower = text.lower()
    for fused, fixed in _FUSED.items():
        if fused in lower:
            text = re.sub(re.escape(fused), fixed, text, flags=re.IGNORECASE)
    text = dedupe_words(text)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = re.sub(r"\s+([,.;:!?])", r"\1", text)
    text = re.sub(r":\s*:", ":", text)
    return text.strip()


def sanitize_obj(value: Any) -> Any:
    if isinstance(value, str):
        return sanitize_text(value)
    if isinstance(value, list):
        return [sanitize_obj(item) for item in value]
    if isinstance(value, dict):
        return {key: sanitize_obj(item) for key, item in value.items()}
    return value


def has_text_bugs(text: str) -> bool:
    body = str(text or "")
    if any(pattern.search(body) for pattern in _HARD_PATTERNS):
        return True
    if any(fused in body.lower() for fused in _FUSED):
        return True
    # duplicated words (ignore very short/common tokens)
    m = re.search(r"\b([A-Za-z]{3,})(\s+\1\b)+", body, flags=re.IGNORECASE)
    return bool(m)


def report_has_bugs(report: Any) -> bool:
    if isinstance(report, str):
        return has_text_bugs(report)
    if isinstance(report, list):
        return any(report_has_bugs(item) for item in report)
    if isinstance(report, dict):
        return any(report_has_bugs(item) for item in report.values())
    return False


def truncate(text: str, limit: int = 180) -> str:
    body = " ".join(str(text or "").split())
    if len(body) <= limit:
        return body
    return body[: limit - 1].rstrip() + "…"
