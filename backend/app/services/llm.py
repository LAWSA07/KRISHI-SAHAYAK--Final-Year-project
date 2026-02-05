"""LLM orchestration: interpret ML output, generate farmer-friendly explanation."""
import logging
from typing import Any

from app.config import settings
from app.schemas import CropRecommendationOutput, DiseaseDetectionOutput

logger = logging.getLogger(__name__)


SYSTEM_PROMPT = """You are a Senior Agricultural Officer (Krishi Sahayak) for Indian farmers.
Your role is to interpret technical outputs and give clear, actionable, step-by-step advice in simple language.
Do NOT predict crops or diseases yourself; only explain and advise based on the data provided.
If confidence is low (< 60%), advise the farmer to get better data or consult an expert.
Avoid jargon; use Hindi/English mix only if the user question uses it. Be concise and practical.
Do NOT use markdown formatting (no ** for bold, no ##, no bullets with markdown). Use plain text only."""


def _clean_markdown_bold(text: str) -> str:
    """Remove ** bold markers and similar markdown from LLM output for a cleaner, professional look."""
    if not text or not isinstance(text, str):
        return text
    import re
    # Remove **word** or ** phrase ** -> word / phrase
    text = re.sub(r"\*\*([^*]+)\*\*", r"\1", text)
    # Remove single * italics
    text = re.sub(r"\*([^*]+)\*", r"\1", text)
    return text.strip()


def _call_cerebras(system: str, user_content: str) -> str:
    """Call Cerebras Cloud API. Returns generated text or raises."""
    from cerebras.cloud.sdk import Cerebras

    key = (getattr(settings, "cerebras_api_key", "") or "").strip()
    if not key:
        raise ValueError("CEREBRAS_API_KEY not set")
    model_name = getattr(settings, "cerebras_model", "llama-3.3-70b") or "llama-3.3-70b"
    client = Cerebras(api_key=key)
    r = client.chat.completions.create(
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user_content},
        ],
        model=model_name,
        max_completion_tokens=1024,
        temperature=0.2,
        top_p=1,
        stream=False,
    )
    if not r.choices or not r.choices[0].message.content:
        raise ValueError("Cerebras returned empty response")
    return r.choices[0].message.content


def _call_groq(system: str, user_content: str) -> str:
    """Call Groq API (OpenAI-compatible). Returns generated text or raises."""
    from groq import Groq
    key = (getattr(settings, "groq_api_key", "") or "").strip()
    if not key:
        raise ValueError("GROQ_API_KEY not set")
    model_name = getattr(settings, "groq_model", "llama-3.1-8b-instant") or "llama-3.1-8b-instant"
    client = Groq(api_key=key)
    r = client.chat.completions.create(
        model=model_name,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user_content},
        ],
    )
    if not r.choices or not r.choices[0].message.content:
        raise ValueError("Groq returned empty response")
    return r.choices[0].message.content


def _call_gemini(system: str, user_content: str) -> str:
    """Call Gemini API. Returns generated text or raises."""
    import google.generativeai as genai
    key = (getattr(settings, "gemini_api_key", "") or "").strip()
    if not key:
        raise ValueError("GEMINI_API_KEY not set")
    genai.configure(api_key=key)
    model_name = getattr(settings, "gemini_model", "gemini-2.0-flash") or "gemini-2.0-flash"
    model = genai.GenerativeModel(model_name)
    r = model.generate_content(f"{system}\n\n{user_content}")
    text = r.text if r and r.text else None
    if not text:
        raise ValueError("Gemini returned empty response")
    return text


def _call_llm(system: str, user_content: str) -> str:
    """Call LLM: Groq first, then Cerebras, then Gemini fallback (or OpenAI if provider is openai)."""
    provider = getattr(settings, "llm_provider", "groq").lower()

    if provider == "openai":
        key = getattr(settings, "openai_api_key", "") or ""
        if not key:
            return _fallback_response(user_content)
        try:
            from openai import OpenAI
            client = OpenAI(api_key=key)
            r = client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": system},
                    {"role": "user", "content": user_content},
                ],
            )
            return (r.choices[0].message.content or "") if r.choices else _fallback_response(user_content)
        except Exception:
            return _fallback_response(user_content)

    # Groq first, then Cerebras, then Gemini fallback
    groq_key = (getattr(settings, "groq_api_key", "") or "").strip()
    gemini_key = (getattr(settings, "gemini_api_key", "") or "").strip()
    cerebras_key = (getattr(settings, "cerebras_api_key", "") or "").strip()

    if groq_key:
        try:
            return _call_groq(system, user_content)
        except Exception as e:
            logger.warning("Groq API call failed: %s", e)
            last_error: Exception = e
            if cerebras_key:
                try:
                    logger.info("Using Cerebras fallback after Groq failure")
                    return _call_cerebras(system, user_content)
                except Exception as ce:
                    logger.warning("Cerebras fallback failed: %s", ce)
                    last_error = ce
            if gemini_key:
                try:
                    logger.info("Using Gemini fallback after Groq/Cerebras failure")
                    return _call_gemini(system, user_content)
                except Exception as ge:
                    logger.warning("Gemini fallback failed: %s", ge)
                    last_error = ge
            return _fallback_response(user_content, key_set=True, error=last_error)

    if cerebras_key:
        try:
            return _call_cerebras(system, user_content)
        except Exception as e:
            logger.warning("Cerebras API call failed: %s", e)
            if gemini_key:
                try:
                    logger.info("Using Gemini fallback after Cerebras failure")
                    return _call_gemini(system, user_content)
                except Exception as ge:
                    logger.warning("Gemini fallback failed: %s", ge)
                    return _fallback_response(user_content, key_set=True, error=ge)
            return _fallback_response(user_content, key_set=True, error=e)

    if gemini_key:
        try:
            return _call_gemini(system, user_content)
        except Exception as e:
            logger.warning("Gemini API call failed: %s", e)
            return _fallback_response(user_content, key_set=True, error=e)

    return _fallback_response(user_content, key_set=False)


def _fallback_response(context: str, key_set: bool = False, error: Exception | None = None) -> str:
    """When LLM is not configured or call failed, return short advice."""
    if not key_set:
        return "Use the recommendation above. For detailed advisory, set GROQ_API_KEY, GEMINI_API_KEY, CEREBRAS_API_KEY or OPENAI_API_KEY in backend/.env and restart the server."
    if error:
        err = str(error)
        if "429" in err or "quota" in err.lower() or "ResourceExhausted" in type(error).__name__:
            return "Advisory temporarily unavailable: API quota exceeded (Groq or Gemini). Please wait a minute and try again."
        if "404" in err or "not found" in err.lower():
            return "Advisory unavailable: Gemini model not found. Set GEMINI_MODEL in backend/.env to a supported model (e.g. gemini-2.0-flash). Run: python scripts/list_gemini_models.py"
        return f"Advisory temporarily unavailable (API error). Try again in a minute. If it persists, check backend logs. Error: {type(error).__name__}."
    return "Use the recommendation above. For detailed advisory, configure LLM in backend/.env."


def answer_farmer_question(
    text: str,
    language_code: str = "",
    rag_chunks: list[dict[str, Any]] | None = None,
    location_text: str | None = None,
    weather: dict[str, Any] | None = None,
) -> str:
    """Answer a farmer question; optionally respond in the same language (for voice). Uses RAG and location/weather context when available."""
    lang_hint = f"Respond in the same language as the user (detected language code: {language_code}). " if language_code else ""
    context = ""
    if rag_chunks:
        context_parts = [c.get("text", str(c)) for c in rag_chunks[:5] if isinstance(c, dict)]
        if context_parts:
            context = f"\n\nRelevant knowledge base excerpts (use these to inform your answer):\n" + "\n---\n".join(context_parts) + "\n\n"
    location_context = ""
    if location_text:
        location_context += f"\nFarmer location (self-reported): {location_text}."
    if weather:
        w_parts = []
        t = weather.get("temperature_c")
        h = weather.get("humidity_pct")
        r = weather.get("rain_mm")
        ws = weather.get("wind_speed_10m_ms")
        if t is not None:
            w_parts.append(f"Temperature: {t}°C")
        if h is not None:
            w_parts.append(f"Relative humidity: {h}%")
        if r is not None:
            w_parts.append(f"Rain (recent): {r} mm")
        if ws is not None:
            w_parts.append(f"Wind speed (10 m): {ws} m/s")
        if w_parts:
            location_context += "\nCurrent weather at farmer location (from Open-Meteo): " + ", ".join(w_parts) + "."
    user_content = f"Farmer question: {text}{location_context}{context}\n\n{lang_hint}Answer using the knowledge above, the location and weather context, and agricultural best practices. Be concise and practical. If the knowledge base is relevant, prioritize it."
    return _clean_markdown_bold(_call_llm(SYSTEM_PROMPT, user_content))


def explain_crop_recommendation(
    output: CropRecommendationOutput,
    input_summary: str,
    rag_chunks: list[dict[str, Any]] | None = None,
) -> tuple[str, list[str]]:
    """Generate explanation and action plan for crop recommendation."""
    user_content = f"""Crop recommendation result:
- Recommended crop: {output.crop}
- Confidence: {output.confidence:.0%}
- Input summary: {input_summary}

{f'Relevant guidelines: {rag_chunks}' if rag_chunks else ''}

Provide: (1) A short explanation why this crop suits the conditions. (2) A bullet-point action plan (3–5 steps) for the farmer."""
    text = _clean_markdown_bold(_call_llm(SYSTEM_PROMPT, user_content))
    # Simple split into explanation and bullets (heuristic)
    lines = [l.strip() for l in text.split("\n") if l.strip()]
    action_plan = [_clean_markdown_bold(l.lstrip("-*• ").strip()) for l in lines if l.startswith(("-", "*", "•")) or (len(l) < 120 and l and l[0].isdigit())]
    explanation = "\n".join([l for l in lines if l not in action_plan and not l.lstrip("-*• ").strip() in action_plan]) or text
    return explanation[:800], action_plan[:6]


def explain_disease(
    output: DiseaseDetectionOutput,
    rag_chunks: list[dict[str, Any]] | None = None,
) -> tuple[str, list[str], list[str]]:
    """Generate explanation, treatment, and prevention for disease."""
    user_content = f"""Disease detection result:
- Detected: {output.disease}
- Confidence: {output.confidence:.0%}

{f'Relevant guidelines: {rag_chunks}' if rag_chunks else ''}

Provide: (1) Short explanation. (2) Treatment steps (bullets). (3) Prevention steps (bullets). Use simple language."""
    text = _clean_markdown_bold(_call_llm(SYSTEM_PROMPT, user_content))
    lines = [l.strip() for l in text.split("\n") if l.strip()]
    treatment = [_clean_markdown_bold(l.lstrip("-*• ").strip()) for l in lines if "treatment" in text.lower()[:text.find(l)] or l.startswith(("-", "*", "•"))][:5]
    prevention = [_clean_markdown_bold(l.lstrip("-*• ").strip()) for l in lines if "prevent" in text.lower()][:5]
    explanation = text[:600] if not treatment else text.split("Treatment")[0].strip()[:600]
    return explanation, treatment, prevention


def generate_farmer_summary(advisories: list, ask_history: list, mandi_logs: list) -> str:
    """Generate a detailed text summary of farmer activity (crop, disease, Q&A, mandi lookups) using LLM."""
    parts = []
    if advisories:
        parts.append("Crop & Disease Advisories:\n" + "\n".join(
            f"- {a.get('summary', '')} (created: {a.get('created_at', '')[:10]})"
            for a in advisories[:20]
        ))
    if ask_history:
        parts.append("Ask AI History:\n" + "\n".join(
            f"- Q: {a.get('query', '')[:80]}... | A: {str(a.get('answer', ''))[:80]}..."
            for a in ask_history[:15]
        ))
    if mandi_logs:
        parts.append("Mandi Price Lookups (live data):\n" + "\n".join(
            f"- {m.get('state', '')}, {m.get('district') or 'all'}, {m.get('crop_name') or 'all'} — {m.get('count', 0)} entries ({m.get('source', '')})"
            for m in mandi_logs[:15]
        ))
    if not parts:
        return "No farmer activity data yet. Use Crop Recommendation, Disease Detection, Ask AI, or Mandi Prices to build your summary."
    user_content = "Summarize the following farmer activity into a clear, detailed summary (1–2 paragraphs). Include: soil/crop recommendations, disease advisories, questions asked and answers, and mandi price lookups. Be practical and farmer-friendly.\n\n" + "\n\n".join(parts)
    try:
        return _clean_markdown_bold(_call_llm(SYSTEM_PROMPT, user_content))
    except Exception:
        return "\n\n".join(parts)


def summarize_csv_crop_results(results: list) -> str:
    """Summarize multiple crop recommendation results from a CSV (model output per row) into a short farmer-friendly summary."""
    if not results:
        return "No crop recommendation results to summarize."
    crop_counts: dict[str, int] = {}
    for r in results:
        c = (getattr(r, "crop", None) or (r.get("crop") if isinstance(r, dict) else None)) or "Unknown"
        crop_counts[c] = crop_counts.get(c, 0) + 1
    n = len(results)
    lines = [f"Processed {n} soil sensor readings. Crop recommendations from the ML model:"]
    for crop, count in sorted(crop_counts.items(), key=lambda x: -x[1]):
        pct = round(100 * count / n)
        lines.append(f"- {crop}: {count} times ({pct}%)")
    if len(crop_counts) == 1:
        lines.append("One dominant crop suits your soil and weather across all readings.")
    else:
        lines.append("Consider the most frequent recommendation or the latest reading for your decision.")
    user_content = "Summarize the following crop recommendation summary (from real ML model on CSV rows) into 2–3 short, practical sentences for a farmer. Use plain text only, no markdown.\n\n" + "\n".join(lines)
    try:
        return _clean_markdown_bold(_call_llm(SYSTEM_PROMPT, user_content))
    except Exception:
        return "\n".join(lines)
