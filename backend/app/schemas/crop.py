"""Schemas for crop recommendation."""
from pydantic import BaseModel, Field


class CropRecommendationInput(BaseModel):
    """Input for crop recommendation (dummy IoT / manual form)."""

    Nitrogen: float = Field(..., ge=0, description="mg/kg from soil")
    Phosphorus: float = Field(..., ge=0, description="mg/kg from soil")
    Potassium: float = Field(..., ge=0, description="mg/kg from soil")
    Temperature: float = Field(..., description="Celsius")
    Humidity: float = Field(..., ge=0, le=100, description="% RH")
    pH_Value: float = Field(..., ge=3.5, le=9.5, description="soil pH")
    Rainfall: float = Field(..., ge=0, description="mm per year or average")
    Soil_Type: str = Field(..., min_length=1)
    Variety: str = Field(..., min_length=1)


class CropRecommendationOutput(BaseModel):
    """Structured output from crop ML + optional LLM explanation."""

    crop: str
    confidence: float
    explanation: str | None = None
    action_plan: list[str] | None = None
    warnings: list[str] | None = None


class CropFromCsvRowResult(BaseModel):
    """One row result from IoT CSV: input + ML output + RAG/LLM detail."""

    row_index: int
    device_id: str | None = None
    timestamp: str | None = None
    input: dict
    crop: str
    confidence: float
    explanation: str | None = None
    action_plan: list[str] | None = None
    warnings: list[str] | None = None
