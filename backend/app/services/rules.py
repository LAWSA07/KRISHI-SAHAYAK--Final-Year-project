"""Rule engine: validates ML outputs against agricultural thresholds."""
from app.schemas import CropRecommendationOutput, DiseaseDetectionOutput


def validate_crop_output(
    input_npk: dict[str, float],
    output: CropRecommendationOutput,
) -> list[str]:
    """Return list of warning messages if rules are violated."""
    warnings: list[str] = []
    n = input_npk.get("Nitrogen")
    p = input_npk.get("Phosphorus")
    k = input_npk.get("Potassium")
    ph = input_npk.get("pH_Value")

    if n is not None and (n < 10 or n > 140):
        warnings.append("Nitrogen value is outside typical range (10–140 mg/kg). Please verify soil test.")
    if p is not None and (p < 5 or p > 145):
        warnings.append("Phosphorus value is outside typical range (5–145 mg/kg). Please verify soil test.")
    if k is not None and (k < 5 or k > 205):
        warnings.append("Potassium value is outside typical range (5–205 mg/kg). Please verify soil test.")
    if ph is not None and (ph < 4.5 or ph > 8.5):
        warnings.append("pH is outside recommended range (4.5–8.5). Soil amendment may be needed.")

    if output.confidence < 0.6:
        warnings.append("Prediction confidence is low. Consider providing more accurate or recent soil data.")

    return warnings


def validate_disease_output(output: DiseaseDetectionOutput) -> list[str]:
    """Return list of warning messages for disease prediction."""
    warnings: list[str] = []
    if output.confidence < 0.6:
        warnings.append("Disease detection confidence is low. Please upload a clearer leaf image or consult an expert.")
    return warnings
