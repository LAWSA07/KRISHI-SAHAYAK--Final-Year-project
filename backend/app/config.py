"""Application configuration."""
from pathlib import Path

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings

# .env is in backend/ (parent of app/)
_BACKEND_ROOT = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    """Settings loaded from env and backend/.env file."""

    app_name: str = "Krishi Sahayak API"
    debug: bool = False

    # Paths: repo root / models (backend/app/config -> parent*3 = repo root)
    models_dir: Path = _BACKEND_ROOT.parent / "models"

    # LLM: Groq first, then Gemini fallback (or OpenAI if llm_provider=openai)
    llm_provider: str = "groq"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.0-flash"  # or gemini-2.5-flash, gemini-pro-latest, etc.
    groq_api_key: str = ""  # tried first when llm_provider is groq
    groq_model: str = "llama-3.1-8b-instant"  # or llama-3.1-70b-versatile, mixtral-8x7b-32768
    openai_api_key: str = ""
    # Cerebras (extra fallback; optional)
    cerebras_api_key: str = ""
    cerebras_model: str = "llama-3.3-70b"

    # MongoDB — set MONGODB_URI or MONGODB_URL in .env for persistent storage
    mongodb_uri: str = Field(default="", validation_alias=AliasChoices("MONGODB_URI", "MONGODB_URL"))
    mongodb_db_name: str = "krishi_sahayak"

    # RAG
    rag_index_path: str = ""
    embedding_model: str = "all-MiniLM-L6-v2"

    # AssemblyAI (voice: STT for farmer speech in native language)
    assemblyai_api_key: str = Field(default="", validation_alias=AliasChoices("ASSEMBLYAI_API_KEY", "ASSEMBLY_AI_API_KEY"))
    assemblyai_base_url: str = Field(
        default="https://api.assemblyai.com/v2",
        validation_alias=AliasChoices("ASSEMBLYAI_BASE_URL", "ASSEMBLY_AI_BASE_URL"),
    )

    # CORS
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    model_config = {
        "env_file": str(_BACKEND_ROOT / ".env"),
        "env_file_encoding": "utf-8",
        "extra": "ignore",
    }


settings = Settings()
