# Active Context

## Current Focus

System created per project report. Ready for local run and optional encoder/LLM configuration.

## Recent Changes

- AGMARKNET scraping implemented for live mandi prices. Tries agmarknet.gov.in first, falls back to mock on failure (403/timeout/parse errors).

## Next Steps

- Run backend (`uvicorn app.main:app --reload`) and frontend (`npm run dev`). Add encoder pkls to `models/` if crop model used separate encoders. Set GEMINI_API_KEY or OPENAI_API_KEY in backend .env for AI explanations.
