"""Parse IoT-style CSV and run rows through crop model + RAG + LLM."""
import csv
import io
import random
from datetime import datetime, timedelta
from typing import Any

from app.schemas import CropRecommendationInput, CropFromCsvRowResult
from app.services import crop_service, rules, rag, llm


# Flexible column names (IoT-style or standard)
COLUMN_ALIASES = {
    "n": "Nitrogen",
    "nitrogen": "Nitrogen",
    "p": "Phosphorus",
    "phosphorus": "Phosphorus",
    "k": "Potassium",
    "potassium": "Potassium",
    "temp": "Temperature",
    "temperature": "Temperature",
    "humidity": "Humidity",
    "ph": "pH_Value",
    "ph_value": "pH_Value",
    "rainfall": "Rainfall",
    "soil_type": "Soil_Type",
    "soil": "Soil_Type",
    "variety": "Variety",
    "device_id": "device_id",
    "device": "device_id",
    "timestamp": "timestamp",
    "time": "timestamp",
}


def _normalize_key(name: str) -> str:
    return (name or "").strip().lower().replace(" ", "_").replace("-", "_")


def _row_to_input(row: dict[str, Any], _headers: list[str]) -> tuple[CropRecommendationInput | None, str | None, str | None]:
    """Map CSV row to CropRecommendationInput. Returns (input, device_id, timestamp) or (None, _, _) on error."""
    normalized = {_normalize_key(k): v for k, v in row.items() if k}
    device_id = normalized.get("device_id") or normalized.get("device")
    if device_id is not None:
        device_id = str(device_id).strip()
    ts = normalized.get("timestamp") or normalized.get("time")
    if ts is not None:
        ts = str(ts).strip()

    def get_float(key_aliases: list[str], default: float = 0.0) -> float:
        for a in key_aliases:
            v = normalized.get(a)
            if v is not None and v != "":
                try:
                    return float(v)
                except (TypeError, ValueError):
                    pass
        return default

    def get_str(key_aliases: list[str], default: str = "") -> str:
        for a in key_aliases:
            v = normalized.get(a)
            if v is not None and v != "":
                return str(v).strip()
        return default

    device_id = device_id or get_str(["farm_id"])

    try:
        # Support both IoT (N,P,K) and soil-sensor (soil_nitrogen_mgkg, etc.) column names
        nitrogen = get_float(["n", "nitrogen", "soil_nitrogen_mgkg"], 80.0)
        phosphorus = get_float(["p", "phosphorus", "soil_phosphorus_mgkg"], 40.0)
        potassium = get_float(["k", "potassium", "soil_potassium_mgkg"], 50.0)
        # Temperature: air_temperature_c or soil_temperature_c or temp
        temperature = get_float(["air_temperature_c", "soil_temperature_c", "temp", "temperature"], 25.0)
        humidity = get_float(["air_humidity_pct", "soil_moisture_pct", "humidity"], 70.0)
        ph = get_float(["soil_ph", "ph", "ph_value"], 6.5)
        rainfall = get_float(["rainfall_mm", "rainfall"], 150.0)
        soil = get_str(["soil_type", "soil"], "Loamy")
        variety = get_str(["variety"], "Local")
        if not soil:
            soil = "Loamy"
        if not variety:
            variety = "Local"
        return (
            CropRecommendationInput(
                Nitrogen=nitrogen,
                Phosphorus=phosphorus,
                Potassium=potassium,
                Temperature=temperature,
                Humidity=min(100, max(0, humidity)),
                pH_Value=min(9.5, max(3.5, ph)),
                Rainfall=max(0, rainfall),
                Soil_Type=soil,
                Variety=variety,
            ),
            device_id,
            ts,
        )
    except Exception:
        return None, device_id, ts


def process_csv(csv_bytes: bytes, max_rows: int = 50) -> list[CropFromCsvRowResult]:
    """Parse CSV and run each row through model + RAG + LLM. Returns list of detailed results."""
    text = csv_bytes.decode("utf-8-sig").strip()
    reader = csv.reader(io.StringIO(text))
    rows = list(reader)
    if not rows:
        return []
    headers = [h.strip() for h in rows[0]]
    results: list[CropFromCsvRowResult] = []
    for i, row in enumerate(rows[1 : 1 + max_rows], start=1):
        if len(row) < len(headers):
            row = row + [""] * (len(headers) - len(row))
        inp, device_id, timestamp = _row_to_input(dict(zip(headers, row, strict=False)), headers)
        if inp is None:
            continue
        try:
            out = crop_service.predict_crop(inp)
            input_npk = inp.model_dump()
            rule_warnings = rules.validate_crop_output(input_npk, out)
            if rule_warnings:
                out.warnings = (out.warnings or []) + rule_warnings
            rag_chunks = rag.retrieve(f"crop {out.crop} soil {inp.Soil_Type}")
            expl, action_plan = llm.explain_crop_recommendation(out, str(input_npk), rag_chunks)
            out.explanation = expl
            out.action_plan = action_plan
            results.append(
                CropFromCsvRowResult(
                    row_index=i,
                    device_id=device_id,
                    timestamp=timestamp,
                    input=input_npk,
                    crop=out.crop,
                    confidence=out.confidence,
                    explanation=out.explanation,
                    action_plan=out.action_plan,
                    warnings=out.warnings,
                )
            )
        except Exception:
            continue
    return results


def generate_sample_iot_csv(rows: int = 10) -> str:
    """Generate IoT-style CSV with device_id, timestamp, and sensor columns (random but valid)."""
    soil_types = crop_service.get_valid_soil_types()
    varieties = crop_service.get_valid_varieties()
    lines = [
        "device_id,timestamp,N,P,K,Temperature,Humidity,pH,Rainfall,Soil_Type,Variety",
    ]
    base_time = datetime.utcnow() - timedelta(days=1)
    for i in range(rows):
        device_id = f"farm_sensor_{random.randint(1000, 9999)}"
        ts = (base_time + timedelta(minutes=i * 15)).strftime("%Y-%m-%dT%H:%M:%SZ")
        n = random.randint(50, 120)
        p = random.randint(20, 80)
        k = random.randint(30, 100)
        temp = round(random.uniform(22, 32), 1)
        humidity = random.randint(60, 95)
        ph = round(random.uniform(5.5, 7.5), 1)
        rainfall = random.randint(80, 300)
        soil = random.choice(soil_types)
        variety = random.choice(varieties)
        lines.append(f"{device_id},{ts},{n},{p},{k},{temp},{humidity},{ph},{rainfall},{soil},{variety}")
    return "\n".join(lines)
