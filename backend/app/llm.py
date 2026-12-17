from __future__ import annotations

import json
import re
from typing import Any

import httpx

from .config import get_settings


class NoLLMConfigured(RuntimeError):
    pass


_FENCE_RE = re.compile(r"^```(?:json)?\s*|\s*```$", re.IGNORECASE | re.MULTILINE)


def strip_fences(raw: str) -> str:
    text = (raw or "").strip()
    text = _FENCE_RE.sub("", text).strip()
    if text and not text.startswith("{"):
        start = text.find("{")
        end = text.rfind("}")
        if start != -1 and end != -1 and end > start:
            text = text[start : end + 1]
    return text


def _parse_json(raw: str) -> dict[str, Any]:
    cleaned = strip_fences(raw)
    if not cleaned:
        raise ValueError("LLM returned an empty payload")
    data = json.loads(cleaned)
    if not isinstance(data, dict):
        raise ValueError("LLM returned a non-object JSON payload")
    return data


async def _post_json(url: str, headers: dict[str, str], body: dict[str, Any]) -> dict[str, Any]:
    settings = get_settings()
    async with httpx.AsyncClient(timeout=settings.llm_timeout_seconds) as client:
        response = await client.post(url, headers=headers, json=body)
    if response.status_code >= 400:
        raise RuntimeError(f"HTTP {response.status_code}: {response.text[:200]}")
    return response.json()


async def _call_groq(system: str, user: str, temperature: float) -> tuple[dict[str, Any], str]:
    settings = get_settings()
    last_error: Exception | None = None
    # keep total request small (Groq on_demand TPM 8k for small models). Career prompt is trimmed.
    # Prefer the larger model for richer counselor prose; fall back to the 20b model on rate limits.
    for model, max_tokens in (
        ("openai/gpt-oss-120b", 4000),
        ("openai/gpt-oss-20b", 3500),
    ):
        try:
            payload = await _post_json(
                "https://api.groq.com/openai/v1/chat/completions",
                {
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {settings.groq_api_key}",
                },
                {
                    "model": model,
                    "temperature": temperature,
                    "max_tokens": max_tokens,
                    "response_format": {"type": "json_object"},
                    "messages": [
                        {"role": "system", "content": system + "\n\nRespond strictly with valid JSON only."},
                        {"role": "user", "content": user},
                    ],
                },
            )
            msg = payload.get("choices", [{}])[0].get("message", {}) or {}
            raw = msg.get("content", "") or ""
            if not raw.strip() and msg.get("reasoning"):
                # reasoning model returned no content; treat as failure to try next
                raise RuntimeError("empty content (reasoning-only response)")
            return _parse_json(raw), f"groq:{model}"
        except Exception as exc:  # pragma: no cover - network vendor path
            last_error = exc
    raise RuntimeError(f"Groq failed: {last_error}")


async def _call_gemini(system: str, user: str, temperature: float) -> tuple[dict[str, Any], str]:
    settings = get_settings()
    last_error: Exception | None = None
    for model in ("gemini-2.5-flash", "gemini-2.0-flash-lite"):
        try:
            payload = await _post_json(
                f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                {
                    "Content-Type": "application/json",
                    "x-goog-api-key": settings.gemini_api_key,
                },
                {
                    "contents": [{"role": "user", "parts": [{"text": f"{system}\n\n{user}"}]}],
                    "generationConfig": {
                        "responseMimeType": "application/json",
                        "temperature": temperature,
                    },
                },
            )
            raw = (
                payload.get("candidates", [{}])[0]
                .get("content", {})
                .get("parts", [{}])[0]
                .get("text", "")
            )
            return _parse_json(raw), f"gemini:{model}"
        except Exception as exc:  # pragma: no cover - network vendor path
            last_error = exc
    raise RuntimeError(f"Gemini failed: {last_error}")


async def _call_openrouter(
    system: str, user: str, temperature: float
) -> tuple[dict[str, Any], str]:
    settings = get_settings()
    last_error: Exception | None = None
    for model, max_tokens in (
        ("meta-llama/llama-3.3-70b-instruct", 4500),
        ("qwen/qwen-2.5-72b-instruct", 4500),
    ):
        try:
            payload = await _post_json(
                "https://openrouter.ai/api/v1/chat/completions",
                {
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {settings.openrouter_api_key}",
                    "X-Title": "Smart Vision AI",
                },
                {
                    "model": model,
                    "temperature": temperature,
                    "max_tokens": max_tokens,
                    "messages": [
                        {
                            "role": "system",
                            "content": f"{system}\n\nRespond strictly with valid JSON only.",
                        },
                        {"role": "user", "content": user},
                    ],
                },
            )
            raw = payload.get("choices", [{}])[0].get("message", {}).get("content", "")
            return _parse_json(raw), f"openrouter:{model}"
        except Exception as exc:  # pragma: no cover - network vendor path
            last_error = exc
    raise RuntimeError(f"OpenRouter failed: {last_error}")


async def call_json(
    system: str, user: str, *, temperature: float = 0.3
) -> tuple[dict[str, Any], str]:
    """Try configured providers in order and return (json, provider)."""
    settings = get_settings()
    if not settings.has_any_llm:
        raise NoLLMConfigured("No AI provider key configured")

    errors: list[str] = []
    if settings.groq_api_key:
        try:
            return await _call_groq(system, user, temperature)
        except Exception as exc:
            errors.append(str(exc))
    if settings.gemini_api_key:
        try:
            return await _call_gemini(system, user, temperature)
        except Exception as exc:
            errors.append(str(exc))
    if settings.openrouter_api_key:
        try:
            return await _call_openrouter(system, user, temperature)
        except Exception as exc:
            errors.append(str(exc))

    raise RuntimeError("All AI providers failed: " + " | ".join(errors))
