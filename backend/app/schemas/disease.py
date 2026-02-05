"""Schemas for disease detection."""
from pydantic import BaseModel


class DiseaseDetectionOutput(BaseModel):
    """Structured output from disease CNN + optional LLM explanation."""

    disease: str
    confidence: float
    explanation: str | None = None
    treatment: list[str] | None = None
    prevention: list[str] | None = None
    warnings: list[str] | None = None
