import { profile } from "./Profile";
import { useState } from "react";
import { Link } from "react-router-dom";
import { FileUp, ShieldCheck, X } from "lucide-react";
import JobMatch from "../components/JobMatch";
import { Brand } from "../components/Shared";
import { analyze, type Analysis } from "../analyze";

export default function Resume() {
  const [file, choose] = useState<File>();
  const [busy, setBusy] = useState(false);
  const [error, warn] = useState("");
  const [result, setResult] = useState<Analysis>();
  const [skills, edit] = useState<string[]>([]);
  const [draft, type] = useState("");
  const [resetId, reset] = useState(0);
  function clear() {
    reset((n) => n + 1);
    choose(undefined);
    setResult(undefined);
    edit([]);
    type("");
    warn("");
  }
  async function submit() {
    if (!file || busy) return;
    setBusy(true);
    warn("");
    try {
      const data = await analyze(file);
      setResult(data);
      const saved = profile();
      const additions = saved.useSkills
        ? saved.skills
            .split(",")
            .map((s) => s.trim())
            .filter((s) => s && s.length <= 60)
        : [];
      edit(
        [
          ...new Map(
            [...additions, ...data.skills].map((s) => [s.toLowerCase(), s]),
          ).values(),
        ].slice(0, 250),
      );
      choose(undefined);
    } catch (e) {
      warn(e instanceof Error ? e.message : "Try another PDF.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="reader">
      <header>
        <Brand />
        <Link to="/dashboard">Dashboard →</Link>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-10">
        <div className="label">RÉSUMÉ ANALYZER</div>
        <h2>
          {result ? "Review your skills" : "Compare your résumé with a job"}
        </h2>
        {!result ? (
          <article aria-busy={busy}>
            <div className="rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/50 text-center p-7">
              <FileUp className="mx-auto mb-4" size={38} />
              <h3>Select a text-based PDF</h3>
              <p>Up to 5 MiB · 10 pages · No password</p>
              <input
                type="file"
                aria-label="Résumé PDF"
                accept=".pdf,application/pdf"
                disabled={busy}
                className="mt-5 max-w-full file:cursor-pointer file:rounded-lg file:bg-white file:px-4 file:py-2 file:mr-3 file:text-indigo-800"
                onChange={(e) => {
                  choose(e.target.files?.[0]);
                  warn("");
                }}
              />
            </div>
            <p className="flex gap-2 py-4">
              <ShieldCheck className="shrink-0" />
              {import.meta.env.VITE_BROWSER_ONLY === "true"
                ? "The PDF stays on this device. Optional Render matching sends extracted text only if you choose it. The reader"
                : "Your PDF and comparison inputs are sent to the CareerLens API. The server"}
              processes the file in memory. Results and edits clear when you
              leave this page.
            </p>
            <button
              className="btn disabled:opacity-50"
              disabled={!file || busy}
              onClick={submit}
            >
              {busy ? "Reading PDF…" : "Analyze résumé"}
            </button>
          </article>
        ) : (
          <>
            <article>
              <div className="row justify-between">
                <h3>Technical skills ({skills.length})</h3>
                <button onClick={clear}>Clear & start over</button>
              </div>
              <p>
                Review detected skills and any enabled profile skills. Remove
                incorrect suggestions and add anything we missed.
              </p>
              <div className="flex flex-wrap gap-2 my-5">
                {skills.length === 0 && (
                  <p>No skills listed yet. Add your first skill below.</p>
                )}
                {skills.map((s) => (
                  <button
                    key={s}
                    className="pill"
                    aria-label={"Remove " + s}
                    onClick={() => {
                      edit(skills.filter((x) => x !== s));
                      warn("");
                    }}
                  >
                    {s}
                    <X size={15} />
                  </button>
                ))}
              </div>
              <form
                className="flex gap-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  const s = draft.trim();
                  if (!s) return warn("Enter a skill.");
                  if (skills.some((x) => x.toLowerCase() === s.toLowerCase()))
                    return warn("That skill is already listed.");
                  edit([...skills, s]);
                  type("");
                  warn("");
                }}
              >
                <input
                  className="border rounded-xl px-3 grow min-w-0"
                  aria-label="Skill"
                  placeholder="e.g. Apache Spark"
                  maxLength={60}
                  value={draft}
                  onChange={(e) => type(e.target.value)}
                />
                <button className="btn">Add skill</button>
              </form>
              {error && <p role="alert">{error}</p>}
            </article>
            <article className="mt-5">
              <h3>Résumé evidence · {result.pages} page(s)</h3>
              {!!result.unreadable_pages.length && (
                <p role="alert">
                  No text found on pages {result.unreadable_pages.join(", ")}.
                  Try OCR for those pages.
                </p>
              )}
              {(["education", "projects"] as const).map((key) => (
                <section key={key} className="mt-5">
                  <strong className="capitalize">
                    {key} · possible mentions
                  </strong>
                  {result[key].length ? (
                    result[key].map((line, i) => <p key={i}>{line}</p>)
                  ) : (
                    <p>No clear mentions found.</p>
                  )}
                </section>
              ))}
              <details>
                <summary>Review extracted text</summary>
                <p className="whitespace-pre-wrap max-h-96 overflow-auto">
                  {result.text}
                </p>
              </details>
            </article>
          </>
        )}
        {!result && error && <p role="alert">{error}</p>}
        <JobMatch text={result?.text} skills={skills} key={resetId} />
      </main>
    </div>
  );
}
