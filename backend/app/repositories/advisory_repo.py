"""Persist advisories, ask history, and mandi price logs to MongoDB when configured."""
from datetime import datetime, timezone
from typing import Any

from app.db import get_collection


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def save_advisory(entry: dict[str, Any]) -> bool:
    """Save one advisory (crop or disease) to MongoDB. Returns True if saved."""
    coll = get_collection("advisories")
    if coll is None:
        return False
    try:
        doc = {**entry, "created_at": _now_iso()}
        coll.insert_one(doc)
        return True
    except Exception:
        return False


def list_advisories(limit: int = 100) -> list[dict]:
    """List recent advisories from MongoDB. Empty if DB not configured."""
    coll = get_collection("advisories")
    if coll is None:
        return []
    try:
        cursor = coll.find().sort("created_at", -1).limit(limit)
        return [{"id": str(d.get("_id", "")), **{k: v for k, v in d.items() if k != "_id"}} for d in cursor]
    except Exception:
        return []


def save_ask_entry(query: str, answer: str, language_code: str | None = None) -> bool:
    """Save Ask AI Q&A to MongoDB for RAG and chat history. Returns True if saved."""
    coll = get_collection("ask_history")
    if coll is None:
        return False
    try:
        doc = {
            "query": query,
            "answer": answer,
            "language_code": language_code or None,
            "created_at": _now_iso(),
        }
        coll.insert_one(doc)
        return True
    except Exception:
        return False


def list_ask_history(limit: int = 100) -> list[dict]:
    """List recent Ask AI Q&A from MongoDB."""
    coll = get_collection("ask_history")
    if coll is None:
        return []
    try:
        cursor = coll.find().sort("created_at", -1).limit(limit)
        return [{"id": str(d.get("_id", "")), **{k: v for k, v in d.items() if k != "_id"}} for d in cursor]
    except Exception:
        return []


def save_mandi_price_log(
    state: str,
    district: str | None,
    crop_name: str | None,
    source: str,
    data: list[dict],
    count: int,
) -> bool:
    """Save mandi price fetch to MongoDB when source is datagov or agmarknet (not mock). Returns True if saved."""
    if source not in ("datagov", "agmarknet"):
        return False
    coll = get_collection("mandi_price_logs")
    if coll is None:
        return False
    try:
        doc = {
            "state": state,
            "district": district,
            "crop_name": crop_name,
            "source": source,
            "count": count,
            "data": data[:50],  # Store up to 50 price entries per log
            "created_at": _now_iso(),
        }
        coll.insert_one(doc)
        return True
    except Exception:
        return False


def list_mandi_price_logs(limit: int = 100) -> list[dict]:
    """List recent mandi price fetches (live data only) from MongoDB."""
    coll = get_collection("mandi_price_logs")
    if coll is None:
        return []
    try:
        cursor = coll.find().sort("created_at", -1).limit(limit)
        return [{"id": str(d.get("_id", "")), **{k: v for k, v in d.items() if k != "_id"}} for d in cursor]
    except Exception:
        return []


def get_farmer_summary_data(advisories_limit: int = 50, ask_limit: int = 50, mandi_limit: int = 50) -> dict:
    """Return all farmer activity data for summary: advisories, ask history, mandi price logs."""
    return {
        "advisories": list_advisories(advisories_limit),
        "ask_history": list_ask_history(ask_limit),
        "mandi_price_logs": list_mandi_price_logs(mandi_limit),
    }


# --- Generic events & agent tasks (for agentic system) ---

def append_event(event_type: str, payload: dict[str, Any]) -> bool:
    """
    Append a generic farmer event to MongoDB.

    Event schema is intentionally flexible so we can link crop recs, disease detections,
    Ask AI queries, mandi lookups, weather snapshots, etc. over time.
    """
    coll = get_collection("events")
    if coll is None:
        return False
    try:
        doc = {
            "type": event_type,
            "payload": payload,
            "created_at": _now_iso(),
        }
        coll.insert_one(doc)
        return True
    except Exception:
        return False


def list_events(limit: int = 200) -> list[dict]:
    """List recent events for debugging or planner input."""
    coll = get_collection("events")
    if coll is None:
        return []
    try:
        cursor = coll.find().sort("created_at", -1).limit(limit)
        return [{"id": str(d.get("_id", "")), **{k: v for k, v in d.items() if k != "_id"}} for d in cursor]
    except Exception:
        return []


def save_agent_tasks(tasks: list[dict[str, Any]]) -> int:
    """
    Save (upsert) agent tasks. Existing open tasks can be superseded by new plan.

    For simplicity we mark previous tasks as 'archived' and insert fresh ones.
    """
    coll = get_collection("agent_tasks")
    if coll is None:
        return 0
    try:
        # Soft-archive previous open tasks
        coll.update_many(
            {"status": {"$in": [None, "pending", "in_progress"]}},
            {"$set": {"status": "archived"}},
        )
        docs = []
        now = _now_iso()
        for t in tasks:
            doc = {
                "title": t.get("title") or "Task",
                "description": t.get("description") or "",
                "priority": t.get("priority") or "medium",
                "status": t.get("status") or "pending",
                "due_days": t.get("due_days"),
                "source": t.get("source") or "agent",
                "created_at": now,
            }
            docs.append(doc)
        if not docs:
            return 0
        coll.insert_many(docs)
        return len(docs)
    except Exception:
        return 0


def list_agent_tasks(limit: int = 20, include_archived: bool = False) -> list[dict]:
    """List current agent tasks (optionally including archived ones)."""
    coll = get_collection("agent_tasks")
    if coll is None:
        return []
    try:
        query: dict[str, Any] = {}
        if not include_archived:
            query["status"] = {"$ne": "archived"}
        cursor = coll.find(query).sort("created_at", -1).limit(limit)
        return [{"id": str(d.get("_id", "")), **{k: v for k, v in d.items() if k != "_id"}} for d in cursor]
    except Exception:
        return []


def update_agent_task_status(task_id: str, status: str) -> bool:
    """Update a single agent task status (pending, in_progress, done, archived)."""
    from bson import ObjectId  # local import to avoid hard dependency if Mongo not used

    coll = get_collection("agent_tasks")
    if coll is None:
        return False
    try:
        coll.update_one({"_id": ObjectId(task_id)}, {"$set": {"status": status}})
        return True
    except Exception:
        return False
