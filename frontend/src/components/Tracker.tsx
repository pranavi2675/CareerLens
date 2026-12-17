import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Plus,
  Columns3,
  List,
  ExternalLink,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  request,
  statuses,
  today,
  formatDate,
  type Entry,
  type Application,
  type Stage,
} from "../applications";
import ApplicationForm from "./ApplicationForm";

function blank(): Entry {
  return {
    company: "",
    role: "",
    status: "Applied",
    link: null,
    interview: null,
    score: null,
    applied: today(),
  };
}

export default function Tracker() {
  const location = useLocation();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<{ id?: number; entry: Entry } | null>(
    () =>
      location.state?.draft
        ? { entry: { ...blank(), ...location.state.draft } }
        : null,
  );
  const [board, setBoard] = useState(false);
  const [q, search] = useState("");
  const [status, filter] = useState("");
  const [sort, order] = useState("newest");
  const [revision, reload] = useState(0);
  const [items, setItems] = useState<Application[]>([]);
  const [loading, load] = useState(true);
  const [error, warn] = useState("");
  const [busy, lock] = useState(false);
  const [notice, say] = useState("");
  useEffect(() => {
    let live = true;
    load(true);
    warn("");
    const params = new URLSearchParams({
      sort,
      ...(q.trim() ? { q: q.trim() } : {}),
      ...(status ? { status } : {}),
    });
    const timer = setTimeout(
      () =>
        request<Application[]>("applications?" + params)
          .then((data) => {
            if (live) setItems(data);
          })
          .catch(() => {
            if (live) warn("Could not load applications.");
          })
          .finally(() => {
            if (live) load(false);
          }),
      q ? 180 : 0,
    );
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [revision, q, sort, status]);
  function close() {
    setDraft(null);
    if (location.state?.draft)
      navigate("/applications", { replace: true, state: null });
  }
  function refresh(message: string) {
    load(true);
    say(message);
    reload((n) => n + 1);
  }
  async function change(item: Application, stage?: Stage) {
    if (busy || item.status === stage) return;
    if (
      !stage &&
      !window.confirm(
        "Delete " +
          item.role +
          " at " +
          item.company +
          "? This cannot be undone.",
      )
    )
      return;
    if (
      stage &&
      item.interview &&
      !window.confirm(
        "Changing status will clear the scheduled interview date. Continue?",
      )
    )
      return;
    const { id, ...entry } = item;
    lock(true);
    warn("");
    try {
      if (stage)
        await request("applications/" + id, "PUT", {
          ...entry,
          status: stage,
          interview: null,
        });
      else await request("applications/" + id, "DELETE");
      refresh(
        stage
          ? item.company + " moved to " + stage + "."
          : "Application deleted.",
      );
    } catch {
      warn("Could not update the record. Refresh and try again.");
    } finally {
      lock(false);
    }
  }
  function card(item: Application) {
    const { id, ...entry } = item;
    return (
      <article
        key={id}
        className="track-card"
        draggable={!busy}
        onDragStart={(e) => e.dataTransfer.setData("text/plain", String(id))}
      >
        <div className="grow min-w-0">
          <h3>{item.role}</h3>
          <p>
            {item.company} · {formatDate(item.applied)}
          </p>
          {item.interview && <p>Interview · {formatDate(item.interview)}</p>}
          {item.link && (
            <a
              className="row gap-1"
              target="_blank"
              rel="noreferrer"
              href={item.link}
            >
              Job posting <ExternalLink size={14} />
            </a>
          )}
        </div>
        <div className="row gap-3 flex-wrap">
          {item.score !== null && <small>{item.score}% match</small>}
          <select
            className={"stage-select " + item.status}
            disabled={busy}
            aria-label={"Status for " + item.role + " at " + item.company}
            value={item.status}
            onChange={(e) => change(item, e.target.value as Stage)}
          >
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <button
            disabled={busy}
            aria-label={"Edit " + item.role + " at " + item.company}
            onClick={() => setDraft({ id, entry })}
          >
            <Pencil size={17} />
          </button>
          <button
            disabled={busy}
            aria-label={"Delete " + item.role + " at " + item.company}
            onClick={() => change(item)}
          >
            <Trash2 size={17} />
          </button>
        </div>
      </article>
    );
  }
  return (
    <section className="tracker">
      <div className="row justify-between flex-wrap gap-4 mb-6">
        <h2 className="m-0">Applications</h2>
        <button className="btn" onClick={() => setDraft({ entry: blank() })}>
          <Plus size={18} />
          Add application
        </button>
      </div>
      <article className="tools">
        <input
          type="search"
          aria-label="Search applications"
          placeholder="Search company or role"
          maxLength={120}
          value={q}
          onChange={(e) => {
            search(e.target.value);
            say("");
          }}
        />
        <select
          aria-label="Filter status"
          value={status}
          onChange={(e) => {
            filter(e.target.value);
            say("");
          }}
        >
          <option value="">All statuses</option>
          {statuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          aria-label="Sort applications"
          value={sort}
          onChange={(e) => order(e.target.value)}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="company">Company A–Z</option>
          <option value="role">Role A–Z</option>
          <option value="score">Highest match</option>
        </select>
        <button aria-pressed={!board} onClick={() => setBoard(false)}>
          <List size={16} />
          List
        </button>
        <button aria-pressed={board} onClick={() => setBoard(true)}>
          <Columns3 size={16} />
          Kanban
        </button>
      </article>
      <div className="row justify-between flex-wrap gap-3 my-4">
        <p role="status">
          {loading ? "Loading…" : notice + " " + items.length + " shown"}
        </p>
        {(q || status) && (
          <button
            onClick={() => {
              search("");
              filter("");
              say("");
            }}
          >
            Clear filters
          </button>
        )}
      </div>
      {error ? (
        <p role="alert">
          {error} <button onClick={() => reload((n) => n + 1)}>Retry</button>
        </p>
      ) : (
        !loading && (
          <>
            {!items.length && (
              <article>
                <h3>
                  {q || status
                    ? "No matching applications"
                    : "Track your first application"}
                </h3>
                <p>
                  {q || status
                    ? "Try another company, role or status."
                    : "Add an application here or carry a score over from the résumé analyzer."}
                </p>
                <Link to="/resume">Compare a résumé →</Link>
              </article>
            )}
            {board ? (
              <>
                <p className="mb-4">
                  Drag a card or use its status menu. Edit an interview to
                  schedule a date.
                </p>
                <div className="board">
                  {statuses
                    .filter((s) => !status || s === status)
                    .map((s) => {
                      const rows = items.filter((item) => item.status === s);
                      return (
                        <section
                          className="lane"
                          key={s}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => {
                            e.preventDefault();
                            const item = items.find(
                              (a) =>
                                String(a.id) ===
                                e.dataTransfer.getData("text/plain"),
                            );
                            if (item) change(item, s);
                          }}
                        >
                          <div className="row justify-between">
                            <strong>{s}</strong>
                            <small>{rows.length}</small>
                          </div>
                          {rows.length ? (
                            rows.map(card)
                          ) : (
                            <p className="drop">No applications</p>
                          )}
                        </section>
                      );
                    })}
                </div>
              </>
            ) : (
              items.map(card)
            )}
          </>
        )
      )}
      {draft && (
        <ApplicationForm
          editing={!!draft.id}
          initial={draft.entry}
          close={close}
          save={async (entry) => {
            await request(
              draft.id ? "applications/" + draft.id : "applications",
              draft.id ? "PUT" : "POST",
              entry,
            );
            close();
            search("");
            filter("");
            refresh("Application saved.");
          }}
        />
      )}
    </section>
  );
}
