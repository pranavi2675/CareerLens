# CareerLens

See your potential. Build your future.

Graduates often have experience from coursework but struggle to map it to job requirements. CareerLens aims to make that comparison explicit and turn gaps into practical next steps.

## Phase 2

Open /resume and choose a text-based PDF. Analyze sends the PDF bytes as application/pdf to POST /api/resumes/analyze. The browser keeps the original filename local. The server reads the request in memory, closes the document after extraction and sets Cache-Control to no-store. The response includes the full extracted text, so use this local app on a trusted computer. Skill edits live in React state until you clear them or leave the screen.

The endpoint returns 413 above 5 MiB, 10 pages or 100,000 extracted characters, 415 for incorrect type or signature and 422 for unreadable, password-protected or textless documents. Scanned pages need OCR elsewhere. Complex layouts may change reading order. These limits are intended for local use. Public deployment would require additional resource isolation and request controls.

Follow frontend/src/pages/Resume.tsx → frontend/src/analyze.ts → backend/app/main.py → backend/app/resume.py → backend/app/skills.py. PyMuPDF reads each page in sorted order. Regular expressions match known aliases and return one label per skill. For example, React.js maps to React while JS alone maps to JavaScript. A mention does not establish proficiency. Abbreviations may create false positives, unknown skills may be missed, and education and project snippets are keyword hints. The tests in backend/tests/test_resume.py generate PDFs in memory. frontend/src/pages/Resume.test.tsx tests the review flow with mocked responses.

## Phase 5 — application tracker

Visit /applications to add or edit applications. After a comparison, Track this application opens a draft with company, role and score. Save explicitly to persist it. The landing page keeps a labeled example. The dashboard at /dashboard uses only saved records.

Use List or Kanban. Drag cards between stages or choose a status from the menu. Edit an interview to set its date. Leaving Interview clears that date. Deletion requires confirmation and is permanent. Search matches company or role, and combines with the status filter and sorting.

### Storage and API

    React → frontend/src/applications.ts → Vite proxy → FastAPI
        → backend/app/applications.py → SQLAlchemy session → SQLite
        → GET /api/dashboard → summary cards and Recharts

The single-user database is created on first use at %LOCALAPPDATA%\CareerLens\applications.db on Windows. Other systems default to ~/CareerLens/applications.db. Back up the file with the server stopped. Set CAREERLENS_DATABASE_URL in the backend process environment to override the SQLAlchemy URL. Only SQLite has been tested. The app creates missing tables but does not migrate existing schemas. Keep the unauthenticated API on localhost.

- POST /api/applications accepts company, role, applied (YYYY-MM-DD), status, optional interview date, HTTP(S) link and score from 0 through 100. The tracker never stores PDF contents or job descriptions.
- GET /api/applications?q=engineer&status=Applied&sort=newest lists results. Other sort keys are oldest, company, role and score.
- GET, PUT and DELETE /api/applications/{id} read, replace or delete one record.
- GET /api/dashboard counts all stages, averages recorded scores including zero, lists up to three recent records and the next three interviews, and returns daily activity for 14 days. Upcoming means Interview with a date today or later on the server. Reopen the overview to refresh it.
- Run the backend and frontend tests below. Tracker tests use isolated temporary SQLite files and mocked browser requests.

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

Job description processing and matching are planned for Phase 3.


## Phase 3 — job comparison

Open /resume. Paste a posting to preview it, or upload a PDF and review your skills first. Edits invalidate the previous comparison. The tracker receives a draft only when you choose Track this application.

- POST /api/jobs/analyze accepts title, company and description. The response separates core and optional skills and includes experience and qualification excerpts.
- POST /api/matches also takes resume_text and a reviewed skills array. See /docs for JSON schemas. Neither route saves the comparison.
- backend/app/matching.py computes 80% reviewed coverage plus 20% cosine similarity between TF-IDF vectors fitted on the two original documents. These weights are design choices. Each core skill counts once. SQL earns half credit for PostgreSQL, SQLite or MySQL if SQL is absent. Optional mentions affect only the full-text component. Without recognized core skills the overall score is null.
- frontend/src/components/JobMatch.tsx displays the breakdown. Skills are dictionary-based. Ambiguous keywords, optional clauses, abbreviations and unsupported skills can lead to errors. Experience and education are informational. The score cannot establish eligibility or predict an offer.
- From backend run .venv\Scripts\python evaluate.py for ten hand-labeled synthetic pairs. Exact core match micro precision, recall and F1 each measured 0.917 (11 true positives, one false positive and one missed skill). Ten repeat runs agreed. The dictionary missed Spark and treated the verb excel as a tool. This small diagnostic set does not validate the overall score or real-world performance.

## Phase 4 — learning plan

At /resume upload a PDF, review the skills and calculate a match. Expand a skill in Learning plan and check off learning, exercise and project steps. The next unfinished activity appears above the list. Recalculating for another posting reuses completed activities by skill. The first unfinished skill in priority order comes first in the suggestion, with alphabetical ordering within each priority.

POST /api/matches includes the plan. POST /api/skill-gaps accepts company, title, description and reviewed skills without résumé text. Both use gaps() in backend/app/matching.py. The recommend() function in backend/app/learning.py assigns high priority to absent core skills, medium to partial matches and low to absent optional skills. Exact matches are excluded. The catalog in backend/app/activities.txt contains one pipe-delimited row per skill with a learning objective, exercise and project. Backend tests enforce catalog coverage. Priorities depend on the keyword classifier and can be wrong for ambiguous requirements.

frontend/src/components/LearningPlan.tsx stores only checked step identifiers in localStorage under careerlens.learning.v1. This browser profile shares that progress across roles. Reset plan progress clears steps for the displayed skills across roles after confirmation. Clearing the résumé does not delete progress. If storage is blocked, progress may disappear when the component closes. Match scores still use reviewed skills and résumé text. No account or cloud sync is involved.

