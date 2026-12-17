# CareerLens

See your potential. Build your future.

Graduates often have experience from coursework but struggle to map it to job requirements. CareerLens aims to make that comparison explicit and turn gaps into practical next steps.

## Phase 1

Explore the landing page at / and the interactive demo at /dashboard. Try changing the chart period, expanding the application list and checking off interview preparation. The fictional June snapshot assumes every interview is upcoming. Scores are examples and convey no hiring probability. Refreshing resets the checklist. No account, upload, matching, database or external service is active.

## Data flow

    Browser → React Router → Landing or Dashboard
                               ├─ demo.ts → aggregate counts and Recharts
                               └─ GET /api/health → Vite proxy → FastAPI → Pydantic JSON

The same-origin development proxy avoids opening cross-origin access. FastAPI exposes interactive documentation at http://127.0.0.1:8000/docs. The health response is {"status":"ok"}. It only indicates that the process can answer requests.

In later phases, FastAPI will send extracted PDF text and job descriptions to Python matching functions. SQLAlchemy will handle application records independently, using SQLite first. Keeping scoring separate allows tests without HTTP or a database.

## Run locally

Tested with Node 24.21 and Python 3.12. Exact dependencies are in frontend/package-lock.json and backend/requirements.txt. In a fresh checkout on Windows use two PowerShell terminals from the repository root.

Backend

    cd backend
    python -m venv .venv
    .venv\Scripts\python -m pip install -r requirements.txt
    .venv\Scripts\python -m pytest -q
    .venv\Scripts\python -m uvicorn app.main:app --port 8000

Frontend

    cd frontend
    npm.cmd ci
    npm.cmd test
    npm.cmd run build
    npm.cmd run dev -- --host 127.0.0.1 --strictPort

Visit http://127.0.0.1:5173. For repeat starts use only the last command in each directory. The optional frontend/.env.example shows the API_TARGET setting for changing the proxy destination. No API keys are needed.

## Code map

- frontend/src/main.tsx routes pages and loads Dashboard on demand.
- frontend/src/components/Shared.tsx provides branding and a reusable role preview.
- frontend/src/pages contains both screens and React Testing Library tests.
- frontend/src/demo.ts holds sample data. The chart groups applications by day and includes zero-count days.
- frontend/src/style.css defines typography, layout and responsive rules alongside Tailwind utilities.
- backend/app/main.py defines the API contract. backend/tests checks its status and JSON.

Next up is PDF validation, in-memory extraction and skill review. Matching, recommendations, persistence and deployment follow in separate phases.
