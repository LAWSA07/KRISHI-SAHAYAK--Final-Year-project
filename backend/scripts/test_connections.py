"""
Test MongoDB and Gemini API using backend/.env.
Run from backend/:  python scripts/test_connections.py
"""
import sys
from pathlib import Path

# Ensure backend is on path when run as script
_backend = Path(__file__).resolve().parent.parent
if str(_backend) not in sys.path:
    sys.path.insert(0, str(_backend))


def test_mongodb():
    from app.config import settings

    uri = (getattr(settings, "mongodb_uri", "") or "").strip()
    if not uri:
        return "SKIP (MONGODB_URI not set in .env)"
    try:
        from pymongo import MongoClient
        client = MongoClient(uri, serverSelectionTimeoutMS=5000)
        client.admin.command("ping")
        return "OK"
    except Exception as e:
        return f"FAIL ({type(e).__name__}: {e})"


def test_gemini():
    from app.config import settings

    key = (getattr(settings, "gemini_api_key", "") or "").strip()
    if not key:
        return "SKIP (GEMINI_API_KEY not set in .env)"
    try:
        import google.generativeai as genai
        from app.config import settings as s
        genai.configure(api_key=key)
        model_name = getattr(s, "gemini_model", "gemini-2.0-flash") or "gemini-2.0-flash"
        model = genai.GenerativeModel(model_name)
        r = model.generate_content("Reply with exactly: OK")
        response = (r.text if r and hasattr(r, "text") else "") or ""
        if response and "OK" in response:
            return "OK"
        return f"UNEXPECTED (got: {repr(response)[:80]})"
    except Exception as e:
        err = str(e)
        if "429" in err or "quota" in err.lower() or "ResourceExhausted" in type(e).__name__:
            return "OK (key & model work; quota exceeded — wait or check billing)"
        return f"FAIL ({type(e).__name__}: {e})"


def main():
    from app.config import settings

    env_path = _backend / ".env"
    print("Config:")
    print(f"  backend/.env exists: {env_path.exists()}")
    print(f"  GEMINI_API_KEY set:  {bool((getattr(settings, 'gemini_api_key', '') or '').strip())}")
    print(f"  MONGODB_URI set:     {bool((getattr(settings, 'mongodb_uri', '') or '').strip())}")
    print()

    mongo_result = test_mongodb()
    print(f"MongoDB:  {mongo_result}")

    gemini_result = test_gemini()
    print(f"Gemini:   {gemini_result}")

    print()
    gemini_ok = gemini_result == "OK" or gemini_result.startswith("OK (")
    if mongo_result == "OK" and gemini_ok:
        print("Both connections OK.")
    elif mongo_result == "OK" and not gemini_ok:
        print("MongoDB OK. Fix Gemini (see above).")
    elif gemini_ok and mongo_result != "OK":
        print("Gemini OK. Fix MongoDB (see above — check MONGODB_URI and cluster hostname).")
    elif "SKIP" in mongo_result and "SKIP" in gemini_result:
        print("Set GEMINI_API_KEY and/or MONGODB_URI in backend/.env to test.")
    else:
        print("Check the messages above and your .env file.")


if __name__ == "__main__":
    main()
