# Project Brief: Krishi Sahayak (कृषि सहायक)

## Core Requirements & Goals

- **Product**: AI-driven smart agriculture decision-support platform for Indian farmers.
- **Stack**: React Web App + FastAPI + ML (Random Forest crop, CNN disease) + RAG (FAISS) + LLM orchestration + Voice (AssemblyAI).
- **Phase 1**: Web-first with dummy IoT simulation; no physical sensors. Architecture IoT-ready for future integration.
- **Principle**: ML predicts → Rules validate → RAG provides knowledge → LLM reasons → Farmer gets clear, explainable action.

## Scope

- Landing, auth-ready (Phase 2), dashboard, crop recommendation, disease detection, Ask AI (chat + voice).
- Backend: crop prediction API, disease detection API, rule engine, RAG, LLM orchestration.
- Frontend: glassy/frosted UI, large cards/icons, color-coded insights, farmer-first UX.

## Out of Scope (Current Phase)

- Real IoT hardware; mobile app; market price prediction; government scheme integration.
