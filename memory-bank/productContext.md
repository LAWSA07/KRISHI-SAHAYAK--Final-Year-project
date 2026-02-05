# Product Context

## Why This Exists

Indian farmers face: lack of real-time personalized advice, crop loss from diseases/poor nutrients, limited expert access, low digital literacy and language barriers, fragmented information. Existing solutions are often too complex or expensive.

## How It Should Work

- Farmer uses web app to get crop recommendation (N, P, K, pH, temp, humidity, rainfall, soil type, variety) and/or disease detection (leaf image).
- ML models produce structured predictions; rule engine validates; RAG retrieves relevant knowledge; LLM interprets and generates step-by-step, farmer-friendly advice.
- Ask AI allows text/voice questions with context from past interactions (vector store).

## User Experience Goals

- Clear, actionable, explainable recommendations. Low literacy support via voice. No blind trust: low-confidence cases trigger “get better data” instead of wrong advice.
