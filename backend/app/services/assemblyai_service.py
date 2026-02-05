"""AssemblyAI speech-to-text: transcribe farmer voice (any language) and return text + detected language."""
import logging
import time
from typing import Tuple

import httpx

from app.config import settings

logger = logging.getLogger(__name__)


def transcribe_audio(audio_bytes: bytes) -> Tuple[str, str]:
    """
    Upload audio to AssemblyAI, transcribe with language detection, poll until done.
    Returns (transcript_text, language_code) e.g. ("कब सिंचाई करें", "hi").
    Raises ValueError if no API key or transcription fails.
    """
    key = (getattr(settings, "assemblyai_api_key", "") or "").strip()
    if not key:
        raise ValueError("ASSEMBLY_AI_API_KEY (or ASSEMBLYAI_API_KEY) not set in backend/.env")

    base = (getattr(settings, "assemblyai_base_url", "") or "https://api.assemblyai.com/v2").rstrip("/")

    # 1. Upload file
    with httpx.Client(timeout=60.0) as client:
        upload_r = client.post(
            f"{base}/upload",
            headers={"Authorization": key, "Content-Type": "application/octet-stream"},
            content=audio_bytes,
        )
        upload_r.raise_for_status()
    upload_url = upload_r.json().get("upload_url")
    if not upload_url:
        raise ValueError("AssemblyAI upload did not return upload_url")

    # 2. Create transcript with language detection
    with httpx.Client(timeout=30.0) as client:
        create_r = client.post(
            f"{base}/transcript",
            headers={"Authorization": key, "Content-Type": "application/json"},
            json={
                "audio_url": upload_url,
                "language_detection": True,
            },
        )
        create_r.raise_for_status()
    transcript_id = create_r.json().get("id")
    if not transcript_id:
        raise ValueError("AssemblyAI transcript create did not return id")

    # 3. Poll until completed (or error)
    for _ in range(120):  # up to ~2 min
        with httpx.Client(timeout=30.0) as client:
            get_r = client.get(
                f"{base}/transcript/{transcript_id}",
                headers={"Authorization": key},
            )
            get_r.raise_for_status()
        data = get_r.json()
        status = data.get("status")
        if status == "completed":
            text = (data.get("text") or "").strip()
            language_code = (data.get("language_code") or "en_us").replace("_", "-")
            return text or "(no speech detected)", language_code
        if status == "error":
            raise ValueError(data.get("error") or "AssemblyAI transcription failed")
        time.sleep(1)

    raise ValueError("AssemblyAI transcription timed out")
