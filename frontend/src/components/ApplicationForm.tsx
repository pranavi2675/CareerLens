import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { statuses, today, type Entry, type Stage } from "../applications";

export default function ApplicationForm({
  initial,
  editing,
  close,
  save,
}: {
  initial: Entry;
  editing: boolean;
  close: () => void;
  save: (value: Entry) => Promise<void>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [stage, setStage] = useState(initial.status);
  const [busy, setBusy] = useState(false);
  const [error, warn] = useState("");
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      aria-labelledby="form-title"
      ref={ref}
      onCancel={(e) => (busy ? e.preventDefault() : close())}
    >
      <div className="row justify-between">
        <h3 id="form-title">
          {editing ? "Edit application" : "New application"}
        </h3>
        <button aria-label="Close" disabled={busy} onClick={close}>
          <X />
        </button>
      </div>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (busy) return;
          const data = new FormData(event.currentTarget);
          const value = (key: string) => String(data.get(key) ?? "").trim();
          if (!value("company") || !value("role"))
            return warn("Enter the company and role.");
          setBusy(true);
          warn("");
          try {
            await save({
              company: value("company"),
              role: value("role"),
              status: stage,
              applied: value("applied"),
              interview: value("interview") || null,
              link: value("link") || null,
              score: value("score") ? Number(value("score")) : null,
            });
          } catch (e) {
            warn(e instanceof Error ? e.message : "Unable to save.");
            setBusy(false);
          }
        }}
      >
        <fieldset disabled={busy}>
          <label>
            Company
            <input
              required
              autoFocus
              name="company"
              maxLength={120}
              defaultValue={initial.company}
            />
          </label>
          <label>
            Role
            <input
              required
              name="role"
              maxLength={120}
              defaultValue={initial.role}
            />
          </label>
          <div className="grid sm:grid-cols-2 gap-x-4">
            <label>
              Application date
              <input
                required
                name="applied"
                type="date"
                max={today()}
                defaultValue={initial.applied}
              />
            </label>
            <label>
              Status
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value as Stage)}
              >
                {statuses.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            {stage === "Interview" && (
              <label>
                Interview date (optional)
                <input
                  type="date"
                  name="interview"
                  defaultValue={initial.interview ?? ""}
                />
              </label>
            )}
            <label>
              Match % (optional)
              <input
                type="number"
                min="0"
                max="100"
                step="any"
                name="score"
                defaultValue={initial.score ?? ""}
              />
            </label>
          </div>
          <label>
            Job link (optional)
            <input
              type="url"
              name="link"
              placeholder="https://"
              maxLength={2083}
              defaultValue={initial.link ?? ""}
            />
          </label>
          <p>
            {import.meta.env.VITE_BROWSER_ONLY === "true"
              ? "Saved in this browser. Clearing site data removes these records."
              : "Only these fields are saved in the application database."}
          </p>
          {error && <p role="alert">{error}</p>}
          <div className="row gap-5 mt-6 justify-end">
            <button type="button" onClick={close}>
              Cancel
            </button>
            <button className="btn">
              {busy ? "Saving…" : "Save application"}
            </button>
          </div>
        </fieldset>
      </form>
    </dialog>
  );
}
