# System Patterns

## Architecture

```
Frontend (React) → API (FastAPI) → ML Services (Crop + Disease)
                                        → Rule Engine
                                        → RAG (FAISS)
                                        → LLM
                                        → Response
```

## Key Decisions

- **Backend**: FastAPI; modular services (crop, disease, rules, rag, llm).
- **Crop model**: Random Forest; inputs N, P, K, pH, Temp, Humidity, Rainfall, Soil_Type, Variety; encoders for categoricals.
- **Disease model**: CNN (e.g. MobileNetV2); image 300×300 or 224×224; output disease + confidence.
- **LLM**: Interprets and explains; does not predict. Senior Agricultural Officer persona.
- **RAG**: FAISS + knowledge chunks; past Q&A and advisories for context.
- **Dummy IoT**: Form inputs in React simulate sensor payloads; same API as future real IoT.

## Component Relationships

- Crop/Disease APIs return structured output → Rule engine validates → RAG retrieves → LLM generates final text → API returns to frontend.
