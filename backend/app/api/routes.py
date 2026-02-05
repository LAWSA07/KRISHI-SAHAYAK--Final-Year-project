"""API routes for Krishi Sahayak."""
from datetime import date
from typing import Optional

from fastapi import APIRouter, File, HTTPException, Query, UploadFile
from fastapi.responses import PlainTextResponse

from app.db import is_connected as db_connected
from app.repositories import (
    save_advisory,
    save_ask_entry,
    save_mandi_price_log,
    get_farmer_summary_data,
    append_event,
)
from app.schemas import CropRecommendationInput, CropRecommendationOutput, DiseaseDetectionOutput
from app.services import assemblyai_service, crop_service, disease_service, iot_csv, rules, rag, llm, weather, agent
from app.services.crop_price import get_crop_prices
from app.services.crop_price.mock_data_provider import BASE_CROP_PRICES, STATES_DISTRICTS

router = APIRouter(prefix="/api", tags=["api"])


@router.get("/health")
def health():
    return {
        "status": "ok",
        "app": "Krishi Sahayak API",
        "mongodb": db_connected(),
    }


# --- Crop recommendation ---

@router.get("/crop/options")
def crop_options():
    """Return valid Soil_Type and Variety for frontend dropdowns."""
    return {
        "soil_types": crop_service.get_valid_soil_types(),
        "varieties": crop_service.get_valid_varieties(),
    }


@router.post("/crop/recommend", response_model=CropRecommendationOutput)
def recommend_crop(body: CropRecommendationInput):
    """Real ML predict (no mock) → rules validate → RAG retrieve → LLM explain."""
    try:
        out = crop_service.predict_crop(body)
    except FileNotFoundError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    input_npk = body.model_dump()
    rule_warnings = rules.validate_crop_output(input_npk, out)
    if rule_warnings:
        out.warnings = (out.warnings or []) + rule_warnings

    # Optional: RAG + LLM
    rag_chunks = rag.retrieve(f"crop {out.crop} soil {body.Soil_Type}") if body else []
    expl, action_plan = llm.explain_crop_recommendation(out, str(body.model_dump()), rag_chunks)
    out.explanation = expl
    out.action_plan = action_plan

    # Persist to MongoDB when configured
    advisory_doc = {
        "type": "crop",
        "summary": f"Recommended crop: {out.crop} ({int(out.confidence * 100)}% confidence)",
        "crop": out.model_dump(),
        "input": input_npk,
    }
    save_advisory(advisory_doc)
    append_event("crop_recommendation", advisory_doc)

    return out


# --- Crop from IoT CSV (model + RAG + LLM per row) ---

@router.post("/crop/from-csv")
async def crop_from_csv(file: UploadFile = File(...), max_rows: int = 50):
    """
    Upload soil/IoT CSV. Supported: timestamp, farm_id, soil_nitrogen_mgkg, soil_phosphorus_mgkg,
    soil_potassium_mgkg, soil_ph, air_temperature_c, air_humidity_pct, rainfall_mm (or N,P,K,Temperature, etc.).
    Each row runs through the real crop ML model → RAG → LLM. Returns per-row results plus an LLM summary.
    """
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Upload a CSV file.")
    try:
        raw = await file.read()
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    if not raw:
        raise HTTPException(status_code=400, detail="CSV file is empty.")
    try:
        results = iot_csv.process_csv(raw, max_rows=max(1, min(max_rows, 200)))
    except FileNotFoundError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"CSV parse/process failed: {e}")
    summary = ""
    if results:
        try:
            summary = llm.summarize_csv_crop_results(results)
        except Exception:
            summary = f"Processed {len(results)} rows with the crop ML model. See per-row results below."
        # Log a bulk crop CSV event for the agentic planner
        first = results[0].model_dump() if hasattr(results[0], "model_dump") else {}
        append_event(
            "crop_from_csv",
            {
                "rows": len(results),
                "example": first,
            },
        )
    return {
        "rows_processed": len(results),
        "results": [r.model_dump() for r in results],
        "summary": summary,
    }


@router.get("/crop/sample-iot-csv", response_class=PlainTextResponse)
def sample_iot_csv(rows: int = 10):
    """Return sample IoT-style CSV (device_id, timestamp, sensor columns) for download."""
    n = max(1, min(rows, 100))
    return PlainTextResponse(
        iot_csv.generate_sample_iot_csv(rows=n),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=sample_iot_sensors.csv"},
    )


# --- Weather (Open-Meteo, no API key) ---

@router.get("/weather")
def get_weather(
    lat: float = Query(..., description="Latitude in degrees (-90 to 90)"),
    lon: float = Query(..., description="Longitude in degrees (-180 to 180)"),
):
    """Return current weather from Open-Meteo for the given coordinates."""
    if not (-90.0 <= lat <= 90.0 and -180.0 <= lon <= 180.0):
        raise HTTPException(status_code=400, detail="Invalid coordinates")
    data = weather.get_current_weather(lat, lon)
    if not data:
        raise HTTPException(status_code=503, detail="Weather data not available")
    doc = {"lat": lat, "lon": lon, "current": data}
    append_event("weather_snapshot", doc)
    return doc


# --- Disease detection ---

@router.post("/disease/detect", response_model=DiseaseDetectionOutput)
async def detect_disease(file: UploadFile = File(...)):
    """Upload leaf image → real CNN (no mock) → rules → RAG → LLM explain."""
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Upload an image file (e.g. JPEG, PNG).")
    try:
        raw = await file.read()
        out = disease_service.predict_disease(raw)
    except FileNotFoundError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    rule_warnings = rules.validate_disease_output(out)
    if rule_warnings:
        out.warnings = (out.warnings or []) + rule_warnings

    rag_chunks = rag.retrieve(f"disease {out.disease}")
    expl, treatment, prevention = llm.explain_disease(out, rag_chunks)
    out.explanation = expl
    out.treatment = treatment
    out.prevention = prevention

    # Persist to MongoDB when configured
    advisory_doc = {
        "type": "disease",
        "summary": f"Detected: {out.disease} ({int(out.confidence * 100)}% confidence)",
        "disease": out.model_dump(),
    }
    save_advisory(advisory_doc)
    append_event("disease_detection", advisory_doc)

    return out


# --- Ask AI (chat) ---

@router.post("/ask")
async def ask_ai(body: dict):
    """Farmer question → RAG retrieve → LLM answer. Query and answer saved to MongoDB for history and RAG."""
    text = (body.get("text") or "").strip()
    if not text:
        raise HTTPException(status_code=400, detail="Provide 'text' (question).")
    location_text = (body.get("location_text") or "").strip() or None
    lat = body.get("lat")
    lon = body.get("lon")
    lat_f = lon_f = None
    if lat is not None and lon is not None:
        try:
            lat_f = float(lat)
            lon_f = float(lon)
        except (TypeError, ValueError):
            lat_f = lon_f = None
    weather_ctx = None
    if lat_f is not None and lon_f is not None:
        weather_ctx = weather.get_current_weather(lat_f, lon_f) or None
    chunks = rag.retrieve(text, top_k=5)
    answer = llm.answer_farmer_question(
        text,
        rag_chunks=chunks if chunks else None,
        location_text=location_text,
        weather=weather_ctx,
    )
    save_ask_entry(text, answer)
    append_event(
        "ask_ai",
        {
            "query": text,
            "answer": answer,
            "location_text": location_text,
            "weather": weather_ctx,
        },
    )
    rag.add_to_index([f"Q: {text}\nA: {answer}"], [{"source": "ask_history"}])
    return {"answer": answer, "retrieved": len(chunks)}


# --- Voice Ask (AssemblyAI STT → LLM → text + language for TTS) ---

# --- Crop prices (live mandi prices) ---

@router.get("/crop-prices")
async def fetch_crop_prices(
    state: str = Query(..., description="State name (e.g., 'Delhi', 'Punjab')", min_length=1),
    district: Optional[str] = Query(None, description="District for filtering (optional)"),
    crop_name: Optional[str] = Query(None, description="Crop name or manual/custom crop (optional)"),
    price_date: Optional[date] = Query(None, description="Date for prices YYYY-MM-DD (default: today)"),
    use_mock_only: Optional[bool] = Query(False, description="Skip AGMARKNET and use mock data only (for dev)"),
):
    """Fetch live mandi crop prices for any location in India. Live results (data.gov.in/AGMARKNET) saved to MongoDB."""
    response = await get_crop_prices(
        state=state,
        district=district,
        crop_name=crop_name,
        price_date=price_date,
        use_mock_fallback=True,
        use_mock_only=use_mock_only,
    )
    data = response.model_dump(mode="json")
    if response.success and getattr(response, "source", None) in ("datagov", "agmarknet"):
        save_mandi_price_log(
            state=response.state,
            district=response.district,
            crop_name=response.crop_name,
            source=response.source,
            data=data.get("data", []) or [],
            count=data.get("count", 0),
        )
        append_event(
            "mandi_prices",
            {
                "state": response.state,
                "district": response.district,
                "crop_name": response.crop_name,
                "source": response.source,
                "count": data.get("count", 0),
            },
        )
    return data


@router.get("/crop-prices/states")
def list_crop_price_states():
    """List Indian states available for mandi prices."""
    return {"states": sorted(STATES_DISTRICTS.keys()), "count": len(STATES_DISTRICTS)}


@router.get("/crop-prices/districts")
def list_crop_price_districts(state: str = Query(..., description="State name")):
    """List districts for a state."""
    districts = STATES_DISTRICTS.get(state.strip().title(), [])
    return {"state": state, "districts": districts, "count": len(districts)}


@router.get("/crop-prices/crops")
def list_crop_price_crops():
    """List predefined crops. Manual/custom crop names are also supported in /crop-prices."""
    crops = sorted(BASE_CROP_PRICES.keys())
    return {"crops": crops, "count": len(crops)}


# --- Farmer summary (advisories + ask history + mandi logs from MongoDB) ---

@router.get("/farmer-summary")
def farmer_summary(
    advisories_limit: int = Query(50, ge=1, le=200),
    ask_limit: int = Query(50, ge=1, le=200),
    mandi_limit: int = Query(50, ge=1, le=200),
):
    """Return all farmer activity data from MongoDB: advisories, ask history, mandi price logs (live data only)."""
    data = get_farmer_summary_data(
        advisories_limit=advisories_limit,
        ask_limit=ask_limit,
        mandi_limit=mandi_limit,
    )
    data["mongodb_connected"] = db_connected()
    return data


@router.post("/farmer-summary/generate")
def generate_farmer_summary_endpoint():
    """Return farmer activity data plus an LLM-generated detailed summary."""
    data = get_farmer_summary_data()
    data["mongodb_connected"] = db_connected()
    summary = llm.generate_farmer_summary(
        data["advisories"],
        data["ask_history"],
        data["mandi_price_logs"],
    )
    return {"data": data, "summary": summary}


# --- Agent planner (next-best actions) ---

@router.get("/agent/tasks")
def get_agent_tasks(limit: int = Query(20, ge=1, le=50)):
    """List current agent tasks (auto-planned actions)."""
    return {"tasks": agent.get_current_tasks(limit=limit)}


@router.post("/agent/plan")
def plan_agent_tasks():
    """Recompute agent tasks from recent history and events using LLM planner."""
    created = agent.compute_plan()
    return {"created": created, "tasks": agent.get_current_tasks()}


# --- Voice Ask (AssemblyAI STT → LLM → text + language for TTS) ---

@router.post("/voice/ask")
async def voice_ask(file: UploadFile = File(...)):
    """
    Farmer speaks in native language → AssemblyAI transcribes → LLM answers in same language.
    Returns { answer, transcript, language_code } for text display + frontend TTS.
    """
    if not file.content_type or not file.content_type.startswith("audio/"):
        raise HTTPException(
            status_code=400,
            detail="Upload an audio file (e.g. audio/webm, audio/mpeg, audio/wav).",
        )
    try:
        raw = await file.read()
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
    if not raw:
        raise HTTPException(status_code=400, detail="Audio file is empty.")
    try:
        transcript, language_code = assemblyai_service.transcribe_audio(raw)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Transcription failed: {e}")
    if not transcript or transcript == "(no speech detected)":
        return {
            "answer": "No speech detected. Please try again with a clear voice recording.",
            "transcript": "",
            "language_code": language_code or "en_us",
        }
    chunks = rag.retrieve(transcript, top_k=5)
    answer = llm.answer_farmer_question(transcript, language_code, rag_chunks=chunks if chunks else None)
    save_ask_entry(transcript, answer, language_code)
    rag.add_to_index([f"Q: {transcript}\nA: {answer}"], [{"source": "ask_history"}])
    return {"answer": answer, "transcript": transcript, "language_code": language_code}
