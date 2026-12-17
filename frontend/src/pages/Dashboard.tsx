import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BriefcaseBusiness,
  CalendarDays,
  Target,
  LayoutDashboard,
  FileText,
  ListChecks,
} from "lucide-react";
import { Brand, Match } from "../components/Shared";
import { jobs, skills } from "../demo";

function Activity() {
  const [days, setDays] = useState(7);
  const series = Array.from({ length: days }, (_, i) => {
    const day = 15 - days + i;
    return {
      date: "Jun " + day,
      Applications: jobs.filter((j) => j[2] === day).length,
    };
  });
  return (
    <article>
      <div className="row justify-between mb-6">
        <h3>Application activity</h3>
        <select
          aria-label="Activity period"
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
        >
          <option value="7">7 days</option>
          <option value="14">14 days</option>
        </select>
      </div>
      <ResponsiveContainer width="100%" height={215}>
        <AreaChart data={series} margin={{ right: 20, top: 12 }}>
          <defs>
            <linearGradient id="area" x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="#8B7CF6" stopOpacity=".38" />
              <stop offset="100%" stopColor="#fff" />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} strokeDasharray="4 5" />
          <XAxis
            dataKey="date"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            width={24}
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip />
          <Area
            dataKey="Applications"
            type="monotone"
            stroke="#6558d3"
            strokeWidth={3}
            dot={{ r: 4, fill: "white" }}
            fill="url(#area)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </article>
  );
}
export default function Dashboard() {
  const [all, setAll] = useState(false);
  const [api, setApi] = useState("Checking API…");
  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => setApi(d.status === "ok" ? "API online" : "API unavailable"))
      .catch(() => setApi("API offline"));
  }, []);
  const stats = [
    [BriefcaseBusiness, "Applications", jobs.length],
    [
      CalendarDays,
      "Upcoming interviews",
      jobs.filter((j) => j[3] === "Interview").length,
    ],
    [
      Target,
      "Average match",
      Math.round(jobs.reduce((n, j) => n + j[4], 0) / jobs.length) + "%",
    ],
  ] as const;
  return (
    <div className="dash">
      <aside>
        <Brand />
        <nav>
          <a href="#overview">
            <LayoutDashboard />
            Overview
          </a>
          <a href="#jobs">
            <BriefcaseBusiness />
            Applications
          </a>
          <a href="/resume">
            <FileText />
            Résumé
          </a>
          <a href="#plan">
            <ListChecks />
            Next steps
          </a>
        </nav>
        <p>{api}</p>
      </aside>
      <main id="overview">
        <small>Demo data · June 14</small>
        <h2>Welcome back, Maya!</h2>
        <div className="stats">
          {stats.map(([Icon, name, value]) => (
            <article key={name}>
              <Icon />
              <p>{name}</p>
              <h2>{value}</h2>
            </article>
          ))}
        </div>
        <div className="columns">
          <div>
            <Activity />
            <article id="jobs">
              <div className="row justify-between">
                <h3>Recent applications</h3>
                <button onClick={() => setAll(!all)}>
                  {all ? "Show fewer" : "View all"}
                </button>
              </div>
              {jobs
                .slice(0, all ? jobs.length : 3)
                .map(([company, role, date, status]) => (
                  <div className="job" key={company}>
                    <i>{company[0]}</i>
                    <div className="grow">
                      <strong>{role}</strong>
                      <p>
                        {company} · Jun {date}
                      </p>
                    </div>
                    <small>{status}</small>
                  </div>
                ))}
            </article>
          </div>
          <div>
            <Match />
            <article id="resume">
              <h3>Demo résumé</h3>
              <p>maya_frontend.pdf</p>
              <a href="/resume">Analyze your PDF →</a>
              <p>{skills.join(" · ")}</p>
            </article>
            <article id="plan">
              <h3>Prepare for Forma</h3>
              <p>Interview · June 16</p>
              {[
                "Type a React form with TypeScript",
                "Test form errors with Testing Library",
              ].map((t) => (
                <label key={t}>
                  <input type="checkbox" /> {t}
                </label>
              ))}
            </article>
          </div>
        </div>
      </main>
    </div>
  );
}
