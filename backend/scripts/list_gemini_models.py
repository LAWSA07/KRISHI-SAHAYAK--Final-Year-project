"""
List Gemini models available for your API key.
Run from backend/:  python scripts/list_gemini_models.py
Set GEMINI_MODEL in .env to one of the listed model names if the default fails.
"""
import sys
from pathlib import Path

_backend = Path(__file__).resolve().parent.parent
if str(_backend) not in sys.path:
    sys.path.insert(0, str(_backend))

def main():
    from app.config import settings
    key = (getattr(settings, "gemini_api_key", "") or "").strip()
    if not key:
        print("GEMINI_API_KEY not set in backend/.env")
        return
    try:
        import google.generativeai as genai
        genai.configure(api_key=key)
        for m in genai.list_models():
            if "generateContent" in (m.supported_generation_methods or []):
                print(m.name)
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    main()
