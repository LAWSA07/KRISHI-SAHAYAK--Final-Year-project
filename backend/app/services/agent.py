"""Agentic planner: turn farmer history into next-best actions using LLM.

This is intentionally simple: it looks at existing advisories, ask history,
mandi logs and generic events, and asks the LLM to propose a small list of
concrete tasks. Tasks are then stored in MongoDB via advisory_repo.
"""

from __future__ import annotations

from typing import Any, List, Dict

from app.repositories import (
    get_farmer_summary_data,
    list_events,
    save_agent_tasks,
    list_agent_tasks,
)
from app.services import llm


def _build_planner_prompt() -> str:
    return (
        "You are a farm planner for Indian smallholder farmers.\n"
        "Given their recent activity (crop recommendations, disease advisories, Ask AI questions, "
        "mandi price lookups, and weather/events), propose a SHORT list of concrete tasks for the next 7 days.\n"
        "Each task must be specific and actionable, e.g. 'Irrigate wheat field in evening tomorrow if soil is dry', "
        "'Check for leaf rust in wheat and upload a photo if you see brown spots', "
        "'Compare mandi prices for soybean in your district before selling'.\n"
        "Return ONLY valid JSON: an array of objects with keys:\n"
        "{ \"title\": string, \"description\": string, \"priority\": \"low\"|\"medium\"|\"high\", \"due_days\": integer|null }.\n"
        "No markdown, no extra text, just JSON."
    )


def _plan_with_llm(context: str) -> List[Dict[str, Any]]:
    """Call LLM via existing llm._call_llm, expecting JSON. Fallback to empty list on parse errors."""
    system = _build_planner_prompt()
    raw = llm._call_llm(system, context)  # type: ignore[attr-defined]
    import json

    try:
        data = json.loads(raw)
    except Exception:
        # Try to extract JSON block if LLM wrapped it
        start = raw.find("[")
        end = raw.rfind("]")
        if start != -1 and end != -1 and end > start:
            try:
                data = json.loads(raw[start : end + 1])
            except Exception:
                return []
        else:
            return []

    if not isinstance(data, list):
        return []

    tasks: List[Dict[str, Any]] = []
    for item in data:
        if not isinstance(item, dict):
            continue
        title = str(item.get("title") or "").strip()
        desc = str(item.get("description") or "").strip()
        if not title and not desc:
            continue
        priority = str(item.get("priority") or "medium").lower()
        if priority not in ("low", "medium", "high"):
            priority = "medium"
        due_days = item.get("due_days")
        try:
            due_days_val = int(due_days) if due_days is not None else None
        except (TypeError, ValueError):
            due_days_val = None
        tasks.append(
            {
                "title": title or "Task",
                "description": desc,
                "priority": priority,
                "due_days": due_days_val,
                "status": "pending",
                "source": "agent_planner",
            }
        )
    return tasks


def compute_plan() -> int:
    """Compute next-best actions for the farmer (global for now) and store as agent_tasks.

    Returns number of tasks saved.
    """
    summary = get_farmer_summary_data(advisories_limit=50, ask_limit=50, mandi_limit=50)
    events = list_events(limit=100)

    parts: list[str] = []
    adv = summary.get("advisories") or []
    ask = summary.get("ask_history") or []
    mandi = summary.get("mandi_price_logs") or []
    ev = events or []

    if adv:
        parts.append(
            "Recent crop & disease advisories:\n"
            + "\n".join(f"- {a.get('summary', '')} (on {a.get('created_at', '')[:10]})" for a in adv[:15])
        )
    if ask:
        parts.append(
            "Recent questions & answers:\n"
            + "\n".join(
                f"- Q: {a.get('query', '')[:80]}... | A: {str(a.get('answer', ''))[:80]}..."
                for a in ask[:15]
            )
        )
    if mandi:
        parts.append(
            "Recent mandi price lookups:\n"
            + "\n".join(
                f"- {m.get('state', '')}, {m.get('district') or 'all'}, {m.get('crop_name') or 'all'} "
                f"({m.get('source', '')}, {m.get('count', 0)} entries)"
                for m in mandi[:15]
            )
        )
    if ev:
        parts.append(
            "Recent generic events:\n"
            + "\n".join(f"- {e.get('type', '')}: {str(e.get('payload', ''))[:80]}..." for e in ev[:20])
        )

    if not parts:
        # Nothing to plan from
        return 0

    context = "\n\n".join(parts)
    tasks = _plan_with_llm(context)
    if not tasks:
        return 0

    return save_agent_tasks(tasks)


def get_current_tasks(limit: int = 20) -> list[dict]:
    """Helper used by API to list tasks."""
    return list_agent_tasks(limit=limit, include_archived=False)

