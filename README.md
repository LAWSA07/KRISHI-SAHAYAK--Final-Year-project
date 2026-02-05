# Krishi Sahayak (कृषि सहायक)

AI-driven smart agriculture decision-support platform for Indian farmers: **React Web App + FastAPI + ML (crop + disease) + RAG + LLM**.

## Quick start

### Backend (FastAPI)

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate   # Windows
# source .venv/bin/activate  # Linux/macOS
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

API docs: http://127.0.0.1:8000/docs

### Frontend (React + Vite + Tailwind + PWA)

- **Stack**: React 18, TypeScript, Vite, Tailwind CSS, TanStack Query, PWA (vite-plugin-pwa).
- **Design**: Tokenized design system (earthy greens, glass cards), WCAG AA (44px targets, focus-visible, motion-safe), bento dashboard, micro-interactions (40–150ms).

```bash
cd frontend
npm install
npm run dev
```

App: http://localhost:5173. PWA: installable, offline-ready (Workbox caches API and assets).

### Models

Place in repo root `models/`:

- `crop_prediction_model.pkl` – Random Forest crop recommendation (already present)
- `crop_disease_model.h5` – CNN disease detection (already present)
- Optional encoders for crop model: `label_encoder_crop.pkl`, `label_encoder_soil.pkl`, `label_encoder_variety.pkl` (if not bundled in the main pkl)

If encoder pkl files are missing, the backend uses fallback soil types and varieties; ensure your training used the same categorical values or add the encoder files.

### Environment (backend/.env)

Create `backend/.env` (copy from `backend/.env.example`) and set:

| Variable | Required | Description |
|----------|----------|-------------|
| `GROQ_API_KEY` | For LLM (tried first) | Groq API key — used first for AI explanations. |
| `GEMINI_API_KEY` | Optional fallback | Gemini API key — used when Groq fails (e.g. quota). |
| `MONGODB_URI` or `MONGODB_URL` | Optional | MongoDB connection string. When set, advisories are stored. |
| `MONGODB_DB_NAME` | Optional | Database name (default: `krishi_sahayak`). |
| `LLM_PROVIDER` | Optional | `groq` (default), `gemini`, or `openai`. |
| `OPENAI_API_KEY` | If using OpenAI | Set when `LLM_PROVIDER=openai`. |
| `CROP_PRICE_DEV_MODE` | Optional | `1` = mock mandi data only; `0` = try AGMARKNET first, mock fallback. |
| `ASSEMBLYAI_API_KEY` | Optional | For voice input in Ask AI. |

- **LLM**: Groq is tried first, then Gemini fallback. Without keys, fallback message is shown.
- **MongoDB**: If `MONGODB_URI` (or `MONGODB_URL`) is not set, the app runs without persistence; advisories are only returned in the API response (frontend can still store them in localStorage). Install: `pip install pymongo`.

**Test connections (from `backend/`):**
```bash
python scripts/test_connections.py
```
- If Gemini returns 404 for the default model, run `python scripts/list_gemini_models.py` and set `GEMINI_MODEL=<name>` in `.env` to one of the listed models.
- If MongoDB fails, check that the URI is correct and the server is reachable (e.g. Atlas IP allowlist, local MongoDB running).

## Architecture

```
Frontend (React) → API (FastAPI) → ML (crop + disease)
                        → Rule engine → RAG (FAISS) → LLM → Response
```

- **Crop recommendation**: form inputs (N, P, K, pH, temp, humidity, rainfall, soil type, variety) → Random Forest → rules → LLM explanation.
- **Disease detection**: leaf image upload → CNN → rules → LLM explanation + treatment/prevention.
- **Ask AI**: text question → RAG (when index exists) → LLM answer.

## Project layout

- `memory-bank/` – project context and progress
- `backend/` – FastAPI app, services (crop, disease, rules, rag, llm), schemas
- `frontend/` – React (Vite), pages: Landing, Dashboard, Crop, Disease, Ask AI, Login/SignUp (Phase 2)
- `models/` – ML artifacts (pkl, h5)

## Future

- Real IoT sensor integration
- Mobile app
- AssemblyAI voice in Ask AI
- Market price prediction, scheme integration
