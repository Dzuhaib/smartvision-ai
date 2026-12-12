from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


class AnswerItem(BaseModel):
    question_id: str
    answer: Any = None
    selected_key: str | None = None
    response_time_seconds: float | None = None


class ValidateRequest(BaseModel):
    answers: dict[str, Any] = Field(default_factory=dict)
    language: str = "both"
    user_name: str | None = None
    city: str | None = None
    use_llm: bool = True


class NextQuestionRequest(BaseModel):
    answers: dict[str, Any] = Field(default_factory=dict)


class SessionCreateRequest(BaseModel):
    user_ref: str | None = None


class SessionAnswerRequest(BaseModel):
    question_id: str
    answer: Any = None
    selected_key: str | None = None
    response_time_seconds: float | None = None


class QaRequest(BaseModel):
    question: str
    session_id: str | None = None
    use_llm: bool = True
