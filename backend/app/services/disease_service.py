"""Crop disease detection using CNN (e.g. MobileNetV2). Real model only — no mock path."""
import io
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

from app.config import settings
from app.schemas import DiseaseDetectionOutput

MODELS_DIR = getattr(settings, "models_dir", Path(__file__).resolve().parent.parent.parent.parent / "models")
MODEL_FILE = MODELS_DIR / "crop_disease_model.h5"
# Must match model input shape (None, 300, 300, 3)
IMG_SIZE = (300, 300)

_model = None
_class_names: list[str] | None = None


def _load_model() -> Any:
    global _model, _class_names
    if _model is not None:
        return _model, _class_names
    if not MODEL_FILE.exists():
        raise FileNotFoundError(f"Disease model not found: {MODEL_FILE}")
    try:
        import tensorflow as tf
        _model = tf.keras.models.load_model(MODEL_FILE)
        # Try to get class names from model; fallback to generic
        if hasattr(_model, "class_names"):
            _class_names = getattr(_model, "class_names", None)
        else:
            _class_names = None
    except Exception as e:
        raise RuntimeError(f"Failed to load disease model: {e}") from e
    return _model, _class_names


def _preprocess_image(image_bytes: bytes) -> np.ndarray:
    img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    img = img.resize(IMG_SIZE)
    arr = np.array(img) / 255.0
    return np.expand_dims(arr, axis=0)


def predict_disease(image_bytes: bytes) -> DiseaseDetectionOutput:
    """Run disease detection on uploaded leaf image. Uses real CNN model only (no mock)."""
    model, class_names = _load_model()
    X = _preprocess_image(image_bytes)

    preds = model.predict(X, verbose=0)[0]
    idx = int(np.argmax(preds))
    confidence = float(preds[idx])

    if class_names is not None and idx < len(class_names):
        disease_name = class_names[idx]
    else:
        disease_name = f"Class_{idx}"

    return DiseaseDetectionOutput(
        disease=disease_name,
        confidence=round(confidence, 2),
        explanation=None,
        treatment=None,
        prevention=None,
        warnings=None,
    )
