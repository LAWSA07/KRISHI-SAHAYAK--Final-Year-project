"""RAG: Real knowledge ingestion and retrieval with FAISS + SentenceTransformers."""
from pathlib import Path
from typing import Any

import logging

logger = logging.getLogger(__name__)

# Lazy init to avoid loading heavy libs at import
_faiss_index = None
_embedder = None
_stored_chunks: list[dict[str, Any]] = []
_index_loaded = False


def _get_embedder():
    global _embedder
    if _embedder is None:
        try:
            from sentence_transformers import SentenceTransformer
            from app.config import settings
            model = getattr(settings, "embedding_model", "all-MiniLM-L6-v2")
            _embedder = SentenceTransformer(model)
            logger.info("RAG embedder loaded: %s", model)
        except Exception as e:
            logger.warning("RAG embedder not available: %s", e)
            _embedder = None
    return _embedder


def _chunk_text(text: str, source: str, max_chars: int = 400) -> list[dict[str, Any]]:
    """Split text into overlapping chunks for embedding."""
    chunks: list[dict[str, Any]] = []
    lines = [l.strip() for l in text.split("\n") if l.strip()]
    current = []
    current_len = 0

    for line in lines:
        if line.startswith("#"):
            # Flush current
            if current:
                content = " ".join(current)
                if content.strip():
                    chunks.append({"text": content.strip(), "source": source})
                current = []
                current_len = 0
        if len(line) + current_len > max_chars and current:
            content = " ".join(current)
            if content.strip():
                chunks.append({"text": content.strip(), "source": source})
            current = [line]
            current_len = len(line)
        else:
            current.append(line)
            current_len += len(line)

    if current:
        content = " ".join(current)
        if content.strip():
            chunks.append({"text": content.strip(), "source": source})

    return chunks


def _load_knowledge_base() -> list[dict[str, Any]]:
    """Load and chunk knowledge base from backend/knowledge/."""
    base = Path(__file__).resolve().parent.parent.parent / "knowledge"
    if not base.exists():
        logger.warning("Knowledge base directory not found: %s", base)
        return []

    all_chunks: list[dict[str, Any]] = []
    for p in sorted(base.glob("*.txt")):
        try:
            text = p.read_text(encoding="utf-8", errors="ignore")
            source = p.stem
            chunks = _chunk_text(text, source)
            all_chunks.extend(chunks)
            logger.info("Loaded %d chunks from %s", len(chunks), p.name)
        except Exception as e:
            logger.warning("Failed to load %s: %s", p, e)

    return all_chunks


def _ensure_index() -> bool:
    """Load knowledge base and build FAISS index if not yet done."""
    global _faiss_index, _embedder, _stored_chunks, _index_loaded
    if _index_loaded:
        return _faiss_index is not None

    _index_loaded = True
    emb = _get_embedder()
    if emb is None:
        logger.warning("RAG: Embedder unavailable, skipping index build")
        return False

    chunks = _load_knowledge_base()
    if not chunks:
        logger.warning("RAG: No knowledge chunks, index empty")
        return False

    try:
        import faiss
        import numpy as np

        texts = [c["text"] for c in chunks]
        vecs = emb.encode(texts)
        vecs = np.array(vecs).astype("float32")
        d = vecs.shape[1]

        _faiss_index = faiss.IndexFlatL2(d)
        _faiss_index.add(vecs)
        _stored_chunks = chunks
        logger.info("RAG index built: %d chunks", len(_stored_chunks))
        return True
    except Exception as e:
        logger.warning("RAG index build failed: %s", e)
        return False


def embed(text: str) -> list[float] | None:
    """Return embedding for text, or None if RAG not available."""
    emb = _get_embedder()
    if emb is None:
        return None
    return emb.encode(text).tolist()


def retrieve(query: str, top_k: int = 5) -> list[dict[str, Any]]:
    """Retrieve relevant chunks for query. Uses ingested knowledge base."""
    _ensure_index()
    if _faiss_index is None or not _stored_chunks:
        return []

    emb = _get_embedder()
    if emb is None:
        return []

    try:
        import faiss
        import numpy as np

        q = emb.encode([query])
        q = np.array(q).astype("float32")
        k = min(top_k, len(_stored_chunks))
        scores, indices = _faiss_index.search(q, k)

        results: list[dict[str, Any]] = []
        for i, idx in enumerate(indices[0]):
            if idx < 0 or idx >= len(_stored_chunks):
                continue
            chunk = _stored_chunks[int(idx)].copy()
            chunk["score"] = float(scores[0][i]) if scores is not None else 0.0
            results.append(chunk)
        return results
    except Exception as e:
        logger.warning("RAG retrieve failed: %s", e)
        return []


def add_to_index(texts: list[str], metadata: list[dict] | None = None) -> None:
    """Add texts to FAISS index (optional runtime extension)."""
    global _faiss_index, _stored_chunks
    emb = _get_embedder()
    if emb is None:
        return
    try:
        import faiss
        import numpy as np
        vecs = emb.encode(texts)
        vecs = np.array(vecs).astype("float32")
        d = vecs.shape[1]
        if _faiss_index is None:
            _faiss_index = faiss.IndexFlatL2(d)
        _faiss_index.add(vecs)
        meta = metadata or [{}] * len(texts)
        for i, t in enumerate(texts):
            m = meta[i] if i < len(meta) else {}
            _stored_chunks.append({"text": t, "source": m.get("source", "user"), **m})
        logger.info("RAG: added %d chunks to index", len(texts))
    except Exception as e:
        logger.warning("RAG add_to_index failed: %s", e)
