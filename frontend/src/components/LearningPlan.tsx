import { useState } from "react";
import { GraduationCap, ChevronDown } from "lucide-react";

const tasks = ["learn", "exercise", "project"] as const;
export type Recommendation = {
  skill: string;
  priority: "High" | "Medium" | "Low";
  reason: string;
} & Record<(typeof tasks)[number], string>;

const storageKey = "careerlens.learning.v1";
function restore() {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    return {
      done: new Set<string>(
        Array.isArray(saved) ? saved.filter((v) => typeof v === "string") : [],
      ),
      saved: true,
    };
  } catch {
    return { done: new Set<string>(), saved: false };
  }
}

export default function LearningPlan({
  plan,
  recognized,
}: {
  plan: Recommendation[];
  recognized: boolean;
}) {
  const [{ done, saved }, setProgress] = useState(restore);
  const [confirm, setConfirm] = useState(false);
  function save(next: Set<string>) {
    try {
      localStorage.setItem(storageKey, JSON.stringify([...next]));
      setProgress({ done: next, saved: true });
    } catch {
      setProgress({ done: next, saved: false });
    }
  }
  const count = (skill: string) =>
    tasks.filter((t) => done.has(skill + "/" + t)).length;
  const completed = plan.reduce((sum, r) => sum + count(r.skill), 0);
  const total = plan.length * tasks.length;
  const next = plan.find((r) => count(r.skill) < tasks.length);
  if (!total)
    return (
      <section className="plan">
        <h3>Learning plan</h3>
        <p>
          {recognized
            ? "Your reviewed skills cover every recognized skill in this posting."
            : "No skills recognized. Try a description that names specific tools."}
        </p>
      </section>
    );
  return (
    <section className="plan" aria-label="Learning plan">
      <div className="row justify-between gap-2">
        <h3 className="row gap-2">
          <GraduationCap />
          Learning plan
        </h3>
        <strong>
          {completed} of {total} steps
        </strong>
      </div>
      <progress aria-label="Learning progress" max={total} value={completed} />
      <p role="status">
        {next
          ? "Up next · " +
            next.skill +
            " · " +
            tasks.find((t) => !done.has(next.skill + "/" + t))
          : "All activities complete. Review your skills before recalculating your match."}
      </p>
      {plan.map((r, i) => (
        <details key={r.skill} open={i === 0}>
          <summary>
            <span className={"rank " + r.priority}>{r.priority}</span>
            <strong className="grow">{r.skill}</strong>
            <span>{count(r.skill)}/3</span>
            <ChevronDown size={17} />
          </summary>
          <p>{r.reason}</p>
          {tasks.map((task) => {
            const id = r.skill + "/" + task;
            return (
              <label key={id}>
                <input
                  type="checkbox"
                  checked={done.has(id)}
                  onChange={() => {
                    const copy = new Set(done);
                    if (!copy.delete(id)) copy.add(id);
                    save(copy);
                  }}
                />
                <span>
                  <strong className="block capitalize">{task}</strong>
                  {r[task]}
                </span>
              </label>
            );
          })}
        </details>
      ))}
      <p className="mt-5">
        {saved
          ? "Completed steps are saved by skill in this browser across roles."
          : "Browser storage unavailable. Changes may be lost when you leave."}{" "}
        Checking a step does not change your match score.
      </p>
      {completed > 0 &&
        (confirm ? (
          <div className="row gap-4 mt-3">
            <span>Clear progress for these skills across roles?</span>
            <button
              onClick={() => {
                const copy = new Set(done);
                plan.forEach((r) =>
                  tasks.forEach((t) => copy.delete(r.skill + "/" + t)),
                );
                save(copy);
                setConfirm(false);
              }}
            >
              Clear steps
            </button>
            <button onClick={() => setConfirm(false)}>Cancel</button>
          </div>
        ) : (
          <button className="mt-3" onClick={() => setConfirm(true)}>
            Reset plan progress
          </button>
        ))}
    </section>
  );
}
