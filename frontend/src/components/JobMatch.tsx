import { profile } from "../pages/Profile";
import { Link } from "react-router-dom";
import LearningPlan, { type Recommendation } from "./LearningPlan";
import { useState } from "react";
import { BriefcaseBusiness, ArrowRight } from "lucide-react";

type Requirements = {
  required: string[];
  optional: string[];
  experience: string[];
  qualifications: string[];
};
type Comparison = Requirements & {
  plan: Recommendation[];
  score: number | null;
  coverage: number | null;
  similarity: number;
  matched: string[];
  missing: string[];
  partial: Record<string, string>;
};
type Props = { text?: string; skills: string[] };

function Group({
  title,
  items,
  tone = "",
}: {
  title: string;
  items: string[];
  tone?: string;
}) {
  return (
    <section className={"mt-5 " + tone}>
      <strong>
        {title} ({items.length})
      </strong>
      <div className="flex flex-wrap gap-2 mt-2">
        {items.length ? (
          items.map((item) => (
            <span className="pill" key={item}>
              {item}
            </span>
          ))
        ) : (
          <p>None identified</p>
        )}
      </div>
    </section>
  );
}
function isComparison(data: Requirements): data is Comparison {
  return (
    "score" in data &&
    "matched" in data &&
    "missing" in data &&
    "partial" in data &&
    "coverage" in data &&
    "similarity" in data
  );
}
function Scores({ data }: { data: Comparison }) {
  return (
    <>
      <div className="row gap-5 my-6">
        {data.score !== null ? (
          <div
            className="ring"
            style={{
              background:
                "conic-gradient(#6558d3 " + data.score + "%,#eeeafa 0)",
            }}
          >
            <b>{data.score}%</b>
          </div>
        ) : null}
        <div className="grow min-w-0">
          <h3>{data.score === null ? "No overall score" : "Overall match"}</h3>
          {data.coverage === null ? (
            <p>
              No core skills recognized. Include specific technologies in the
              description.
            </p>
          ) : (
            <p>Skill coverage · {data.coverage}%</p>
          )}
          <p>TF-IDF text similarity · {data.similarity}%</p>
        </div>
      </div>
      <Group title="Matched skills" items={data.matched} />
      <Group
        title="Partial matches"
        tone="partial"
        items={Object.entries(data.partial).map(
          ([skill, evidence]) => skill + " via " + evidence,
        )}
      />
      <Group title="Missing skills" tone="missing" items={data.missing} />
      <details>
        <summary>How the score works</summary>
        <p>
          80% comes from reviewed skill coverage. Each core skill earns one
          point for a match, half for related evidence, or zero if missing.
          Divide by the number of core skills. MySQL, PostgreSQL or SQLite give
          partial credit for SQL.
        </p>
        <p>
          20% comes from cosine similarity between the original résumé and
          entire posting using TF-IDF. Editing skills changes coverage only.
          Optional skills are excluded from coverage but their words can affect
          similarity.
        </p>
      </details>
      <p>This comparison does not predict selection or verify eligibility.</p>
    </>
  );
}

export default function JobMatch({ text, skills }: Props) {
  const [job, setJob] = useState({
    title: profile().role,
    company: "",
    description: "",
  });
  const [response, setResponse] = useState<{
    key: string;
    data: Requirements | Comparison;
  }>();
  const server = import.meta.env.VITE_RENDER_API || "";
  const [online, setOnline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const key = JSON.stringify([job, skills, !!text, online]);
  const data = response?.key === key ? response.data : null;
  function update(field: keyof typeof job, value: string) {
    setJob({ ...job, [field]: value });
    setError("");
    setResponse(undefined);
  }
  async function run() {
    if (Object.values(job).some((v) => !v.trim()))
      return setError("Enter the company, job title and description.");
    setBusy(true);
    setError("");
    setResponse(undefined);
    try {
      if (import.meta.env.VITE_BROWSER_ONLY === "true" && !online) {
        const { compare } = await import("../browserMatch");
        setResponse({ key, data: compare(job.description, skills, text) });
        return;
      }
      const r = await fetch(
        (online ? server : "") + (text ? "/api/matches" : "/api/jobs/analyze"),
        {
          credentials: "omit",
          signal: AbortSignal.timeout(90000),
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify(
            text ? { ...job, resume_text: text, skills } : job,
          ),
        },
      );
      if (!r.ok) throw Error();
      setResponse({ key, data: await r.json() });
    } catch {
      setError(
        online
          ? "Render is unavailable or rejected the input. Retry or uncheck Python analysis to use this device."
          : "Could not analyze this posting. Check your entries, then retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <article id="compare" className="matcher mt-5">
      <div className="row gap-3">
        <BriefcaseBusiness />
        <h3>{text ? "Compare a job" : "Explore a job description"}</h3>
      </div>
      <p>
        {text
          ? "Compare your reviewed skills and original résumé text with a role."
          : "Preview job requirements here. Upload a résumé above to calculate a match."}
      </p>
      {server && (
        <label className="optin">
          <input
            type="checkbox"
            disabled={busy}
            checked={online}
            onChange={(e) => {
              setOnline(e.target.checked);
              setResponse(undefined);
              setError("");
            }}
          />
          Use Python analysis on Render. Sends job details
          {text ? " plus extracted résumé text and reviewed skills" : ""}. The
          first request may take a minute.
        </label>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run();
        }}
      >
        <div className="grid sm:grid-cols-2 gap-x-4">
          <label>
            Company
            <input
              value={job.company}
              maxLength={120}
              required
              placeholder="Company name"
              onChange={(e) => update("company", e.target.value)}
            />
          </label>
          <label>
            Job title
            <input
              value={job.title}
              maxLength={120}
              required
              placeholder="e.g. Software Engineer"
              onChange={(e) => update("title", e.target.value)}
            />
          </label>
        </div>
        <label>
          Job description
          <textarea
            value={job.description}
            rows={6}
            required
            maxLength={30000}
            placeholder="Paste the full posting, including required and preferred skills…"
            onChange={(e) => update("description", e.target.value)}
          />
        </label>
        <button className="btn mt-4 disabled:opacity-60" disabled={busy}>
          {busy ? "Analyzing…" : text ? "Calculate match" : "Analyze job"}
          <ArrowRight size={17} />
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      <div aria-live="polite">
        {data && (
          <section className="border-t border-indigo-100 pt-6 mt-6">
            <div className="label mb-2">ROLE ANALYSIS</div>
            <h3>
              {job.title} · {job.company}
            </h3>
            {isComparison(data) ? (
              <>
                <Scores data={data} />
                <Link
                  className="btn mt-4 w-fit"
                  to="/applications"
                  state={{
                    draft: {
                      company: job.company,
                      role: job.title,
                      score: data.score,
                    },
                  }}
                >
                  Track this application →
                </Link>
              </>
            ) : (
              <Group title="Core skills" items={data.required} />
            )}
            <Group
              title="Optional skills"
              items={data.optional}
              tone="optional"
            />
            <p>
              Recognized skills count as core unless the wording marks them as
              optional. Check the posting for exceptions.
            </p>
            {isComparison(data) && data.plan && (
              <LearningPlan
                plan={data.plan}
                recognized={!!(data.required.length + data.optional.length)}
              />
            )}
            <h3 className="mt-6">Experience & qualifications</h3>
            {data.experience.length + data.qualifications.length ? (
              [...new Set([...data.experience, ...data.qualifications])].map(
                (line) => <p key={line}>{line}</p>,
              )
            ) : (
              <p>No explicit requirements detected.</p>
            )}
          </section>
        )}
      </div>
    </article>
  );
}
