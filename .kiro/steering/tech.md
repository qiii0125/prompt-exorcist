# Technical Stack & Standards
- **Backend:** Python 3.11+, Flask, flask-cors, requests/openai SDK pointing to OpenRouter API.
- **Frontend:** React, Vite, Tailwind CSS.
- **Security Rules:**
  - Never hardcode API keys; always read `OPENROUTER_API_KEY` from `.env`.
  - All LLM outputs returned by the API must support HTML/XSS escaping when guardrails are enabled.
  - Guardrails must have deterministic unit tests in `backend/tests/` runnable via `pytest`.
- **Reliability:** Include a graceful fallback/timeout handler if the OpenRouter API rate-limits during judging.