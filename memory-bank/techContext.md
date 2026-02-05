# Tech Context

## Technologies

- **Frontend**: React (Vite), modern CSS (glass/frosted UI).
- **Backend**: Python 3.10+, FastAPI, Uvicorn.
- **ML**: scikit-learn (crop), TensorFlow/Keras (disease .h5), joblib for pkl.
- **RAG**: FAISS, sentence-transformers or similar for embeddings.
- **LLM**: Gemini or OpenAI API (configurable).
- **Voice**: AssemblyAI (Phase 1 ready; integration point).

## Development Setup

- Backend: `cd backend && pip install -r requirements.txt && uvicorn app.main:app --reload`
- Frontend: `cd frontend && npm i && npm run dev`
- Models live in `models/` (crop_prediction_model.pkl, crop_disease_model.h5). Encoders: label_encoder_crop.pkl, label_encoder_soil.pkl, label_encoder_variety.pkl (same directory or bundled).

## Constraints

- Crop model expects 9 features in fixed order; Soil_Type and Variety must be from training vocabulary. pH and numeric ranges should match training.
