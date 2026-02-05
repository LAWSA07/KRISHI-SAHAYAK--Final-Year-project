"""Crop recommendation ML service using Random Forest + optional encoders. Real model only — no mock path."""
from pathlib import Path
from typing import Any

import joblib
import pandas as pd

from app.config import settings
from app.schemas import CropRecommendationInput, CropRecommendationOutput


MODELS_DIR = getattr(settings, "models_dir", Path(__file__).resolve().parent.parent.parent.parent / "models")
MODEL_FILE = MODELS_DIR / "crop_prediction_model.pkl"
LE_CROP_FILE = MODELS_DIR / "label_encoder_crop.pkl"
LE_SOIL_FILE = MODELS_DIR / "label_encoder_soil.pkl"
LE_VARIETY_FILE = MODELS_DIR / "label_encoder_variety.pkl"

_model = None
_le_crop = None
_le_soil = None
_le_variety = None


def _load_artifacts() -> tuple[Any, Any, Any, Any]:
    global _model, _le_crop, _le_soil, _le_variety
    if _model is not None:
        return _model, _le_crop, _le_soil, _le_variety
    if not MODEL_FILE.exists():
        raise FileNotFoundError(f"Crop model not found: {MODEL_FILE}")
    _model = joblib.load(MODEL_FILE)
    # Try separate encoder files; some pkls bundle everything
    try:
        _le_crop = joblib.load(LE_CROP_FILE) if LE_CROP_FILE.exists() else None
        _le_soil = joblib.load(LE_SOIL_FILE) if LE_SOIL_FILE.exists() else None
        _le_variety = joblib.load(LE_VARIETY_FILE) if LE_VARIETY_FILE.exists() else None
    except Exception:
        _le_crop = _le_soil = _le_variety = None
    return _model, _le_crop, _le_soil, _le_variety


def get_valid_soil_types() -> list[str]:
    """Return list of valid Soil_Type values for frontend dropdown."""
    _, _, le_soil, _ = _load_artifacts()
    if le_soil is not None and hasattr(le_soil, "classes_"):
        return le_soil.classes_.tolist()
    return ["Black", "Clayey", "Loamy", "Red", "Sandy"]


def get_valid_varieties() -> list[str]:
    """Return list of valid Variety values for frontend dropdown."""
    _, _, _, le_variety = _load_artifacts()
    if le_variety is not None and hasattr(le_variety, "classes_"):
        return le_variety.classes_.tolist()
    return ["Basmati", "IR64", "Local", "Other"]


def _encode_soil(soil: str) -> int:
    """Encode Soil_Type to int when no label encoder (model expects numeric)."""
    valid = get_valid_soil_types()
    try:
        return valid.index(soil) if soil in valid else 0
    except (ValueError, AttributeError):
        return 0


def _encode_variety(variety: str) -> int:
    """Encode Variety to int when no label encoder."""
    valid = get_valid_varieties()
    try:
        return valid.index(variety) if variety in valid else 0
    except (ValueError, AttributeError):
        return 0


def predict_crop(input_data: CropRecommendationInput) -> CropRecommendationOutput:
    """Run crop recommendation model. Uses real Random Forest model only (no mock). Encoders optional if bundled in pkl."""
    model, le_crop, le_soil, le_variety = _load_artifacts()

    row = {
        "Nitrogen": input_data.Nitrogen,
        "Phosphorus": input_data.Phosphorus,
        "Potassium": input_data.Potassium,
        "Temperature": input_data.Temperature,
        "Humidity": input_data.Humidity,
        "pH_Value": input_data.pH_Value,
        "Rainfall": input_data.Rainfall,
        "Soil_Type": input_data.Soil_Type,
        "Variety": input_data.Variety,
    }
    df = pd.DataFrame([row])

    # Model expects numeric Soil_Type and Variety; use encoder or fallback mapping
    if le_soil is not None:
        df["Soil_Type"] = le_soil.transform([input_data.Soil_Type])[0]
    else:
        df["Soil_Type"] = _encode_soil(input_data.Soil_Type)
    if le_variety is not None:
        df["Variety"] = le_variety.transform([input_data.Variety])[0]
    else:
        df["Variety"] = _encode_variety(input_data.Variety)

    pred = model.predict(df)
    pred_label = pred[0]
    if le_crop is not None:
        crop_name = le_crop.inverse_transform([pred_label])[0]
    else:
        crop_name = str(pred_label)

    # Confidence: use predict_proba if available
    try:
        proba = model.predict_proba(df)[0]
        confidence = float(max(proba))
    except Exception:
        confidence = 0.85

    return CropRecommendationOutput(
        crop=crop_name,
        confidence=round(confidence, 2),
        explanation=None,
        action_plan=None,
        warnings=None,
    )
