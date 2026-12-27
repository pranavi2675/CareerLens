import catalog from "./catalog.json";
import type { Recommendation } from "./components/LearningPlan";
const stop = new Set<string>(catalog.stop);
const aliases = new Map<string, string>();
const rules = catalog.groups.map((group) => {
  const terms = group.split("|");
  terms.forEach((t) => aliases.set(t.toLowerCase(), terms[0]));
  const pattern = terms
    .map((t) => t.replace(/[.*+?^$()|[\]{}\\]/g, "\\$&"))
    .join("|");
  return {
    name: terms[0],
    pattern: new RegExp("(?<![\\w.])(?:" + pattern + ")(?!\\w)", "i"),
  };
});
export function detect(text: string) {
  const clean = text.replace(/\bexcel\s+(at|in)\b/gi, "");
  return rules
    .filter((r) => r.pattern.test(clean))
    .map((r) => r.name)
    .sort();
}
function frequencies(text: string) {
  const counts = new Map<string, number>();
  for (const word of text.toLowerCase().match(/c\+\+|c#|\b\w\w+\b/g) ?? []) {
    if (!stop.has(word)) counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return counts;
}
// Smoothed inverse document frequency for a corpus of two documents.
export function similarity(left: string, right: string) {
  const a = frequencies(left),
    b = frequencies(right);
  let dot = 0,
    aa = 0,
    bb = 0;
  for (const word of new Set([...a.keys(), ...b.keys()])) {
    const idf =
      1 + Math.log(3 / (1 + Number(a.has(word)) + Number(b.has(word))));
    const weight = (n = 0) => (n ? (1 + Math.log(n)) * idf : 0);
    const x = weight(a.get(word)),
      y = weight(b.get(word));
    dot += x * y;
    aa += x * x;
    bb += y * y;
  }
  return aa && bb ? Math.min(1, dot / Math.sqrt(aa * bb)) : 0;
}
export function compare(description: string, skills: string[], text?: string) {
  const lines = description
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const core = new Set<string>(),
    extra = new Set<string>();
  let preferred = false;
  for (const line of lines) {
    for (const clause of line.split(
      /;|(?<=\.)\s+|,\s*(?=(?:preferred|optional|required)\b|[^,;]{1,50}\s+(?:is |are )?(?:preferred|optional|a plus)\b)|\s+(?:but|and)\s+(?=[^,;]{1,40}\s+(?:is |are )?(?:preferred|optional|a plus)\b)/i,
    )) {
      if (
        /^\s*(?:no\s+[\w+#. -]{1,45}|[\w+#. -]{1,45}\s+not)\s+(?:required|needed)[.!]?\s*$/i.test(
          clause,
        )
      )
        continue;
      const cue = clause.match(
        /\b(preferred|optional|bonus|nice[ -]to[ -]have|a plus|desirable|required|must[ -]have|essential|requirements|mandatory|responsibilities)\b/i,
      );
      const opt: boolean = cue
        ? /^(pref|opt|bon|nice|a plus|des)/i.test(cue[0])
        : preferred;
      const names = detect(clause);
      if (cue && !names.length && clause.length < 60) preferred = opt;
      names.forEach((n) => (opt ? extra : core).add(n));
    }
  }
  const required = [...core].sort(),
    optional = [...extra].filter((s) => !core.has(s)).sort();
  const job = {
    required,
    optional,
    experience: lines
      .filter((l) => /\b(experience|years?|fresher|entry.level)\b/i.test(l))
      .slice(0, 5),
    qualifications: lines
      .filter((l) =>
        /\b(degree|diploma|bachelor|master|phd|b\.?tech|m\.?tech|b\.?sc|certification)\b/i.test(
          l,
        ),
      )
      .slice(0, 5),
  };
  if (!text) return job;
  const reviewed = new Set(
    skills.map((s) => aliases.get(s.toLowerCase()) ?? s),
  );
  const matched = required.filter((s) => reviewed.has(s));
  const partial: Record<string, string> = {};
  const related = ["MySQL", "PostgreSQL", "SQLite"].find((s) =>
    reviewed.has(s),
  );
  if (core.has("SQL") && !reviewed.has("SQL") && related) partial.SQL = related;
  const missing = required.filter((s) => !reviewed.has(s) && !partial[s]);
  const plan: Recommendation[] = [];
  function add(
    skill: string,
    priority: Recommendation["priority"],
    reason: string,
  ) {
    plan.push({
      skill,
      priority,
      reason,
      ...catalog.activities[skill as keyof typeof catalog.activities],
    });
  }
  missing.forEach((s) => add(s, "High", "Missing core skill"));
  if (partial.SQL) add("SQL", "Medium", "Related experience in " + partial.SQL);
  optional
    .filter((s) => !reviewed.has(s))
    .forEach((s) => add(s, "Low", "Optional in this posting"));
  const fraction =
    (matched.length + Object.keys(partial).length / 2) / required.length;
  const sim = similarity(text, description),
    round = (v: number) => Math.round(v * 10) / 10;
  return {
    ...job,
    matched,
    missing,
    partial,
    plan,
    coverage: core.size ? round(fraction * 100) : null,
    similarity: round(sim * 100),
    score: core.size ? round(fraction * 80 + sim * 20) : null,
  };
}
