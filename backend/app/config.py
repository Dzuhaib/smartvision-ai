from __future__ import annotations

import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
ROOT_DIR = BACKEND_DIR.parent

for _env_path in (ROOT_DIR / ".env", BACKEND_DIR / ".env"):
    if _env_path.exists():
        load_dotenv(_env_path, override=False)

_PLACEHOLDERS = {
    "",
    "MY_GROQ_API_KEY",
    "MY_GEMINI_API_KEY",
    "MY_OPENROUTER_API_KEY",
    "YOUR_SUPABASE_URL",
    "YOUR_SUPABASE_ANON_KEY",
    "YOUR_SUPABASE_SERVICE_ROLE_KEY",
}


def _clean(value: str | None) -> str:
    trimmed = (value or "").strip()
    return "" if trimmed in _PLACEHOLDERS else trimmed


def _first(*names: str) -> str:
    for name in names:
        value = _clean(os.getenv(name))
        if value:
            return value
    return ""


def _origins(raw: str) -> tuple[str, ...]:
    defaults = (
        "http://localhost:3100",
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3100",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
    )
    extra = tuple(part.strip() for part in raw.split(",") if part.strip())
    return tuple(dict.fromkeys(defaults + extra))


@dataclass(frozen=True)
class Settings:
    supabase_url: str
    supabase_key: str
    groq_api_key: str
    gemini_api_key: str
    openrouter_api_key: str
    allowed_origins: tuple[str, ...]
    request_timeout_seconds: float
    llm_timeout_seconds: float
    bank_cache_seconds: float
    bank_table: str

    @property
    def has_any_llm(self) -> bool:
        return bool(self.groq_api_key or self.gemini_api_key or self.openrouter_api_key)

    @property
    def has_supabase(self) -> bool:
        return bool(self.supabase_url and self.supabase_key)

    def public_status(self) -> dict:
        return {
            "llm_configured": self.has_any_llm,
            "supabase_configured": self.has_supabase,
            "providers": {
                "groq": bool(self.groq_api_key),
                "gemini": bool(self.gemini_api_key),
                "openrouter": bool(self.openrouter_api_key),
            },
        }


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings(
        supabase_url=_first("SUPABASE_URL", "VITE_SUPABASE_URL").rstrip("/"),
        supabase_key=_first(
            "SUPABASE_SERVICE_ROLE_KEY",
            "SUPABASE_ANON_KEY",
            "VITE_SUPABASE_ANON_KEY",
        ),
        groq_api_key=_first("GROQ_API_KEY"),
        gemini_api_key=_first("GEMINI_API_KEY"),
        openrouter_api_key=_first("OPENROUTER_API_KEY"),
        allowed_origins=_origins(os.getenv("ALLOWED_ORIGINS", "")),
        request_timeout_seconds=float(os.getenv("REQUEST_TIMEOUT_SECONDS", "45")),
        llm_timeout_seconds=float(os.getenv("LLM_TIMEOUT_SECONDS", "40")),
        bank_cache_seconds=float(os.getenv("BANK_CACHE_SECONDS", "300")),
        bank_table=os.getenv("QUESTION_BANK_TABLE", "question_banks").strip()
        or "question_banks",
    )
