# Progress

## What Works

- Backend: FastAPI, crop/disease APIs, AGMARKNET scraping (mock fallback), Groq→Gemini LLM, Ask AI, mandi prices, voice (AssemblyAI when key set).
- Frontend: React (Vite), glass UI, Landing (hero), Dashboard (bento + Mandi Prices card), mobile nav, Crop/Disease/Ask AI, Farm Logs, Settings. Error boundary. PWA.
- Market-ready polish: meta tags, 404, data source badge (AGMARKNET vs mock), removed Phase 2 stubs.

## What's Left

- Auth wiring (backend OTP, JWT).
- Real RAG index and knowledge ingestion.
- Privacy/Terms placeholder pages.

## Known Issues

- Crop model may require separate encoder pkl files (label_encoder_crop.pkl, label_encoder_soil.pkl, label_encoder_variety.pkl); backend uses fallback soil/variety lists if missing.
- Disease model expects 224×224 images; TensorFlow required for disease endpoint.
