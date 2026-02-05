"""MongoDB connection — optional; used when MONGODB_URI is set in .env."""
from typing import Any

from app.config import settings

_client: Any = None


def get_client():
    """Return MongoDB client (lazy connect). None if MONGODB_URI not set."""
    global _client
    if not getattr(settings, "mongodb_uri", "").strip():
        return None
    if _client is None:
        try:
            from pymongo import MongoClient
            _client = MongoClient(
                settings.mongodb_uri,
                serverSelectionTimeoutMS=5000,
            )
            _client.admin.command("ping")
        except Exception:
            _client = None
    return _client


def get_database():
    """Return MongoDB database. None if not configured or connection failed."""
    client = get_client()
    if client is None:
        return None
    db_name = getattr(settings, "mongodb_db_name", "krishi_sahayak") or "krishi_sahayak"
    return client[db_name]


def get_collection(name: str):
    """Return collection. None if DB not available."""
    db = get_database()
    if db is None:
        return None
    return db[name]


def is_connected() -> bool:
    """True if MongoDB is configured and reachable."""
    return get_client() is not None
