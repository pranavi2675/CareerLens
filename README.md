# CareerLens

**See your potential. Build your future.**

[Try the live app](https://pranavi2675.github.io/CareerLens/) · [Sample résumé](docs/sample.pdf) · [Browser tests](../../actions/workflows/browser.yml) · [API and PostgreSQL tests](../../actions/workflows/api.yml)

A graduate can spend hours tailoring a résumé without knowing which requirements they already meet. CareerLens compares a PDF with a job posting, shows the evidence behind the score, and turns missing skills into practical exercises. Save the role to track the application through interviews and decisions.

![CareerLens landing page showing an illustrative role comparison](docs/landing.png)

## Try it in two minutes

1. Download the [synthetic résumé](docs/sample.pdf). Open [Match my résumé](https://pranavi2675.github.io/CareerLens/#/resume), select the PDF, then choose **Analyze résumé**.
2. Verify Python, PostgreSQL and Git. Enter **Sample Studio** and **Backend Engineer**. Paste the following posting.

   > Python SQL Docker. AWS preferred.

3. **Calculate match** should show Python as matched, SQL as partial through PostgreSQL, Docker as missing and AWS as optional. Expand Docker to see the exercise and project.
4. Choose **Track this application**, review the draft and save. Move the card in Kanban, then open Overview. The chart and stage totals come from saved records.

<details>
<summary>View the comparison and learning plan</summary>

![Comparison of the synthetic résumé with the sample backend role](docs/match.png)

</details>

## Two ways to run CareerLens

| | Public portfolio | Full stack |
|---|---|---|
| Interface | React 19, TypeScript, Tailwind CSS, Lucide, Recharts | Same React components |
| PDF reader | PDF.js in a browser worker | PyMuPDF in FastAPI |
| Comparison | TypeScript TF-IDF and cosine similarity | Python and scikit-learn |
| Applications | Browser local storage | SQLAlchemy 2 with SQLite or PostgreSQL |
| Hosting | GitHub Pages, hash routes | Local development or a single-owner Docker service |

The public edition processes documents on the device. Matching runs locally by default. Select **Use Python analysis on Render** to send job details and, for résumé comparisons, extracted text and reviewed skills to the [live FastAPI service](https://careerlens-matching-pranavi2675.onrender.com/docs). The PDF file stays in the browser. Its profile, checklist and applications persist in the current browser profile. Clearing site data removes them. Avoid shared browser profiles for private information. The public demo has no cloud account or cross-device sync.

In the full-stack edition, the API receives résumé bytes and the text used for comparison. It processes documents in memory and stores only explicitly saved application fields in the database. Profile preferences and learning progress remain in the browser in both editions. A saved role can prefill the next comparison, and importing saved skills is opt-in.

## Architecture

~~~mermaid
flowchart LR
    UI[React + TypeScript] -->|Full stack| API[FastAPI + Pydantic]
    API --> PDF[PyMuPDF]
    PDF --> Skills[Skill rules]
    API --> Skills
    Skills --> Match[scikit-learn + coverage]
    Match --> Plan[Learning activities]
    API --> ORM[SQLAlchemy]
    ORM --> DB[(SQLite or PostgreSQL)]
    UI -->|GitHub Pages| Browser[PDF.js + TypeScript scoring]
    Browser --> Local[(Browser storage)]
~~~

| Location | Purpose |
|---|---|
| [backend/app](backend/app) | Request validation, résumé parsing, matching, learning plans and transactional persistence |
| [backend/tests](backend/tests) | Generated PDFs, isolated databases, scoring and owner access tests |
| [frontend/src/pages](frontend/src/pages) | Landing, dashboard, résumé review and profile |
| [frontend/src/components](frontend/src/components) | Job form, learning checklist, tracker and application editor |
| [frontend/src/browserMatch.ts](frontend/src/browserMatch.ts) | Browser scoring using the exported skill catalog |
| [frontend/walkthrough.pw.ts](frontend/walkthrough.pw.ts) | Chromium walkthrough and screenshot generation |

## How scoring works

[The Python implementation](backend/app/matching.py) normalizes aliases, separates preferred requirements and compares unique core skills against the reviewed list. Each exact match earns one point. A general SQL requirement earns half a point for PostgreSQL, MySQL or SQLite if SQL itself is absent. Missing skills earn zero.

~~~
coverage = (exact matches + 0.5 × partial matches) / core skills
score    = 100 × (0.8 × coverage + 0.2 × cosine similarity)
~~~

The vectorizer fits the two original texts together, uses sublinear term frequency and discounts common English words. Editing skill chips changes coverage only. Optional skills can affect text similarity. No recognized core skills means no overall score. Education and experience excerpts are for review.

The 80/20 split is a design choice. The score describes overlap and cannot establish eligibility, proficiency or hiring odds. Tokenization and PDF reading order can produce small differences between editions.

**Learning priorities** follow the comparison. Missing core skills come first, followed by partial matches and missing optional skills. The [catalog](backend/app/activities.txt) provides a learning objective, exercise and project for each of 69 skills. Checking a task does not increase the match score.

### Evaluation

[The evaluation script](backend/evaluate.py) measures exact core skill overlap on hand-labeled synthetic pairs. It compares predicted and expected skill sets and repeats each comparison.

| Set | Pairs | First observed precision / recall / F1 | After fixes |
|---|---:|---|---|
| Original | 10 | 0.917 / 0.917 / 0.917 | 12 true positives, zero false positives or misses |
| Additional | 8 | 0.900 / 0.900 / 0.900 | 10 true positives, zero false positives or misses |

The first set revealed missing Spark aliases and confusion between Excel and the verb “excel.” The second caught missing Airflow terminology and “No Java required.” Both sets now serve as regression checks. All 18 results repeated consistently. These small examples were used during development and cannot estimate real-world accuracy.

## Run locally

Use Python 3.12 and Node.js 24. Exact versions are in [requirements.txt](backend/requirements.txt) and [package-lock.json](frontend/package-lock.json). Start from a fresh checkout.

~~~sh
git clone https://github.com/pranavi2675/CareerLens.git
cd CareerLens
~~~

**Terminal 1** — API

~~~sh
cd backend
python -m venv .venv
# Windows PowerShell
.venv\Scripts\Activate.ps1
# macOS or Linux instead
# source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
~~~

**Terminal 2** — web client

~~~sh
cd frontend
npm ci
npm run dev -- --host 127.0.0.1 --strictPort
~~~

Open [the app](http://127.0.0.1:5173) or [interactive API docs](http://127.0.0.1:8000/docs). Vite proxies /api to port 8000. Copy [frontend/.env.example](frontend/.env.example) to frontend/.env to change API_TARGET. The local development API has no authentication. Keep it on loopback.

SQLite initializes on first use at %LOCALAPPDATA%/CareerLens/applications.db on Windows or ~/CareerLens/applications.db elsewhere. Stop the API before copying the database for backup. Set CAREERLENS_DATABASE_URL in the API process environment for PostgreSQL. Existing SQLite data is not automatically migrated.

## API reference

| Method and path | Behavior |
|---|---|
| GET /api/health | Process health |
| POST /api/resumes/analyze | Raw application/pdf body, up to 5 MiB, 10 pages and 100,000 extracted characters |
| POST /api/jobs/analyze | JSON company, title and description |
| POST /api/skill-gaps | Job fields plus reviewed skills |
| POST /api/matches | Job fields, skills and resume_text |
| GET /api/applications | Search q, filter status, sort by newest, oldest, company, role or score |
| POST /api/applications | Save company, role, applied date and optional status, interview date, link and score |
| GET / PUT / DELETE /api/applications/{id} | Read, replace or permanently delete one record |
| GET /api/dashboard | Counts, recorded-score average, recent applications, upcoming interviews and daily activity |

## Verification and releases

From backend with the virtual environment activated:

~~~sh
python -m pytest -q
python evaluate.py
python export_catalog.py
~~~

Regenerate the browser catalog after changing aliases, exercises or stop words. From frontend:

~~~sh
npm test
npm run build
npm run pages
npx playwright install chromium
npm run walkthrough
~~~

The walkthrough uses synthetic data, tests persistence and checks layouts at 360, 768 and 1366 pixels. CI uploads screenshots. The browser edition is published from the root of the gh-pages branch using frontend/pages-dist and a .nojekyll file. Updates to main alone do not republish the site.

The [Dockerfile](Dockerfile) builds the React client and serves it through the owner-only app.production:app entrypoint. Set CAREERLENS_PASSWORD to a generated secret of at least 24 characters and sign in as owner. Use HTTPS. Only the health probe is public. The [private owner blueprint](render-owner.yaml) requests a free web service and free PostgreSQL instance. [Free Render databases expire after 30 days](https://render.com/docs/free). Export important data before expiry.

## Limitations and next steps

- Text-based PDFs only. Scans need OCR, and columns can change reading order.
- Keyword rules can miss unfamiliar tools, ambiguous wording or complex negation. Review extracted skills before relying on them.
- The Docker edition is a private single-owner workspace. Multi-user accounts, tenant isolation, migration tooling and password recovery would be needed before operating a shared service.
- The next evaluation should use an independently labeled collection of diverse postings and résumés with consent.


## Live Render matching service for Pages

The [health endpoint](https://careerlens-matching-pranavi2675.onrender.com/api/health) may take a minute to respond after idle periods. The default [blueprint](render.yaml) requests one free Docker web service. It uses Dockerfile.public and has no tracker routes, database or PDF upload. Use the URL shown in your own Render dashboard. From the repository root run `python backend/check_render.py https://YOUR-SERVICE.onrender.com` before building Pages. Set VITE_RENDER_API to that verified HTTPS origin without a trailing slash for the Pages build. Never place credentials in Vite variables.

With this setting visitors may opt into sending the posting and, for a comparison, extracted résumé text and reviewed skills to the Python service. Without opt-in, matching stays local. The service allows browser requests from https://pranavi2675.github.io. CORS does not authenticate callers. Keep private data routes out of this service.

