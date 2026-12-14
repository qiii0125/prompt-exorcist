# PromptExorcist — LLM Prompt-Injection Simulation & Guardrail Scoring

Platform web *full-stack* untuk mensimulasikan serangan *prompt injection* terhadap LLM, mengevaluasi efektivitas lapisan *guardrail* (input sanitizer & output filter), dan menghitung skor ketahanan sistem berdasarkan [`API_CONTRACT.md`](API_CONTRACT.md).

---

## Arsitektur & Tech Stack
- **Backend (`backend/`):** Python, Flask `3.1.1`, `flask-cors`, `requests`, `python-dotenv`, integrasi `openrouter_client.py`, modul `attacks/`, `guardrails/`, dan `scoring.py`.
- **Frontend (`frontend/`):** React `19`, TypeScript, Vite, Tailwind CSS v4, ESLint.
- **API Contract:** Spesifikasi endpoint bersama terdokumentasi di [`API_CONTRACT.md`](API_CONTRACT.md).

---

## Quality Assurance & Automated Testing

Proyek ini dilengkapi pengujian otomatis di sisi **Backend** maupun **Frontend**:

### Backend Testing (`Pytest` & `Hypothesis`)
Menggunakan `pytest==8.3.5` dan `hypothesis==6.135.1` (*property-based testing*) pada direktori `backend/tests/`:
- `test_input_sanitizer.py` — Validasi sanitasi input berbahaya dan *edge-case* string acak.
- `test_output_filter.py` — Verifikasi penyaringan kebocoran informasi pada respons LLM.
- `test_scoring.py` — Validasi akurasi kalkulasi skor ketahanan guardrail.

Menjalankan backend tests:
```bash
cd backend
pip install -r requirements.txt
pytest -v
```

### Frontend Testing (`Vitest` & React Testing Library)
Menggunakan `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, dan `@testing-library/user-event`:
```bash
cd frontend
npm install
npx vitest run
npx vitest run --coverage
```
