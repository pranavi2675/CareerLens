import { statuses, today, type Entry, type Application } from "./applications";
const storage = "careerlens.jobs.v1";
export function localRecords(path: string, method: string, body?: Entry) {
  const rows: Application[] = JSON.parse(localStorage.getItem(storage) ?? "[]");
  rows.sort((a, b) => b.applied.localeCompare(a.applied) || b.id - a.id);
  if (path === "dashboard") {
    const first = today();
    const interviews = rows
      .filter(
        (a) => a.status === "Interview" && a.interview && a.interview >= first,
      )
      .sort((a, b) => a.interview!.localeCompare(b.interview!));
    const scores = rows.flatMap((a) => (a.score === null ? [] : [a.score]));
    const activity: Record<string, number> = {};
    const d = new Date(first + "T00:00:00Z");
    for (let n = 0; n < 14; n++) {
      const key = d.toISOString().slice(0, 10);
      activity[key] = rows.filter((a) => a.applied === key).length;
      d.setUTCDate(d.getUTCDate() - 1);
    }
    return {
      activity,
      total: rows.length,
      recent: rows.slice(0, 3),
      upcoming: interviews.length,
      interviews: interviews.slice(0, 3),
      scored: scores.length,
      average: scores.length
        ? Math.round((scores.reduce((a, b) => a + b, 0) * 10) / scores.length) /
          10
        : null,
      statuses: Object.fromEntries(
        statuses.map((s) => [s, rows.filter((r) => r.status === s).length]),
      ),
    };
  }
  if (method === "GET") {
    const params = new URLSearchParams(path.split("?")[1]);
    const q = params.get("q")?.toLowerCase() ?? "",
      stage = params.get("status"),
      sort = params.get("sort");
    const list = rows.filter(
      (r) =>
        (!stage || r.status === stage) &&
        [r.company, r.role].some((t) => t.toLowerCase().includes(q)),
    );
    if (sort === "oldest")
      list.sort((a, b) => a.applied.localeCompare(b.applied));
    if (sort === "company" || sort === "role")
      list.sort((a, b) => a[sort].localeCompare(b[sort]));
    if (sort === "score")
      list.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
    return list;
  }
  const id = Number(path.split("/")[1]);
  const index = rows.findIndex((a) => a.id === id);
  if (method !== "POST" && index < 0)
    throw Error("This record no longer exists.");
  if (method === "DELETE") rows.splice(index, 1);
  else if (body) {
    if (body.link && !/^https?:\/\//i.test(body.link))
      throw Error("Use an HTTP or HTTPS job link.");
    if (body.interview && body.interview < body.applied)
      throw Error("Interview date must be on or after the application.");
    if (method === "POST") rows.push({ ...body, id: Date.now() });
    else rows[index] = { ...body, id };
  }
  localStorage.setItem(storage, JSON.stringify(rows));
}
