from __future__ import annotations

from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class CareerAnalyzeRequest(BaseModel):
    model_config = ConfigDict(extra="allow")

    assessment: dict[str, Any] | None = None
    answers: dict[str, Any] | list[Any] | None = None
    sessionId: str | None = None
    session_id: str | None = None
    userName: str | None = None
    user_name: str | None = None
    city: str | None = None
    preferredLanguage: str | None = None
    preferred_language: str | None = None
    useLlm: bool = True
    use_llm: bool = True

    def wants_llm(self) -> bool:
        return bool(self.useLlm and self.use_llm)


class CareerSessionCreateRequest(BaseModel):
    model_config = ConfigDict(extra="allow")

    user_ref: str | None = None
    userName: str | None = None
    user_name: str | None = None
    city: str | None = None
    preferredLanguage: str | None = None


class CareerAnswerRequest(BaseModel):
    model_config = ConfigDict(extra="allow")

    question_id: str
    selected_option: str | None = None
    text_response: str | None = None
    response_time_seconds: float | None = None
    answer: Any = None


class CareerSessionAnalyzeRequest(BaseModel):
    model_config = ConfigDict(extra="allow")

    useLlm: bool = True
    use_llm: bool = True

    def wants_llm(self) -> bool:
        return bool(self.useLlm and self.use_llm)


class CareerBankResponse(BaseModel):
    ok: bool = True
    meta: dict[str, Any] = Field(default_factory=dict)
    questions: list[dict[str, Any]] = Field(default_factory=list)
