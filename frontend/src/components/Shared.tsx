import { ScanSearch, Check } from "lucide-react";
import { Link } from "react-router-dom";
import { jobs, skills } from "../demo";
export function Brand() {
  return (
    <Link className="brand" to="/">
      <ScanSearch size={36} />
      CareerLens
    </Link>
  );
}
export function Match() {
  const [company, role, , , score] = jobs[0];
  return (
    <article className="match">
      <div className="row justify-between">
        <strong>Role match</strong>
        <small>Demo data</small>
      </div>
      <div className="job">
        <i>F</i>
        <div>
          <h3>{role}</h3>
          {company} · Remote
        </div>
      </div>
      <div className="row gap-5 my-6">
        <div
          className="ring"
          style={{
            background: "conic-gradient(#6558d3 " + score + "%,#eeeafa 0)",
          }}
        >
          <b>{score}%</b>
        </div>
        <div>
          <h3>Skill match</h3>
          <p>{skills.length} skills in common</p>
          <p>2 skills to develop</p>
        </div>
      </div>
      <div className="row flex-wrap gap-2">
        {skills.slice(0, 3).map((s) => (
          <span className="pill" key={s}>
            <Check size={14} />
            {s}
          </span>
        ))}
      </div>
      <details>
        <summary>Explore skill gaps</summary>TypeScript · Testing Library
        <p>Illustrative score only. It does not predict hiring outcomes.</p>
      </details>
    </article>
  );
}
