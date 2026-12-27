import { profile } from "./Profile";
import { UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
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
} from "lucide-react";
import { Brand } from "../components/Shared";
import Tracker from "../components/Tracker";
import { request, formatDate, statuses, type Summary } from "../applications";

function Activity({ activity }: { activity: Summary["activity"] }) {
  const [days, setDays] = useState(7);
  const series = Object.entries(activity)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-days)
    .map(([day, count]) => ({
      date: formatDate(day).slice(0, 6),
      Applications: count,
    }));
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
function Overview() {
  const [info, setInfo] = useState<Summary>();
  const [failed, setFailed] = useState(false);
  const [revision, refresh] = useState(0);
  useEffect(() => {
    let live = true;
    setFailed(false);
    request<Summary>("dashboard")
      .then((data) => {
        if (live) setInfo(data);
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [revision]);
  if (failed)
    return (
      <p role="alert">
        Dashboard unavailable.{" "}
        <button onClick={() => refresh((n) => n + 1)}>Retry</button>
      </p>
    );
  if (!info) return <p role="status">Loading dashboard…</p>;
  const stats = [
    [BriefcaseBusiness, "Applications", info.total, "All stages"],
    [CalendarDays, "Upcoming interviews", info.upcoming, "Today or later"],
    [
      Target,
      "Average match",
      info.average === null ? "—" : info.average + "%",
      info.scored + " scored",
    ],
  ] as const;
  return (
    <>
      <div className="label">CAREER OVERVIEW</div>
      <div className="row flex-wrap justify-between gap-4 mb-6 mt-3">
        <h2 style={{ margin: 0 }}>
          {profile().name.trim()
            ? "Welcome, " + profile().name.trim()
            : "Your job search"}
        </h2>
        <Link className="btn" to="/applications">
          Manage applications →
        </Link>
      </div>
      <div className="stats">
        {stats.map(([Icon, title, value, caption]) => (
          <article key={title}>
            <Icon />
            <p>{title}</p>
            <h2>{value}</h2>
            <p>{caption}</p>
          </article>
        ))}
      </div>
      <div className="columns">
        <div>
          <Activity activity={info.activity} />
          <article>
            <div className="row justify-between gap-2">
              <h3>Recent applications</h3>
              <Link to="/applications">View all</Link>
            </div>
            {info.recent.length ? (
              info.recent.map((a) => (
                <div className="job" key={a.id}>
                  <i>{a.company[0]}</i>
                  <div className="grow min-w-0">
                    <strong>{a.role}</strong>
                    <p>
                      {a.company} · {formatDate(a.applied)}
                    </p>
                  </div>
                  <small>{a.status}</small>
                </div>
              ))
            ) : (
              <p>Add your first application to see your recent activity.</p>
            )}
          </article>
        </div>
        <div>
          <article>
            <h3>Application stages</h3>
            {statuses.map((s) => (
              <section className="mt-4" key={s}>
                <div className="row justify-between">
                  <span>{s}</span>
                  <strong>{info.statuses[s]}</strong>
                </div>
                <progress
                  aria-label={s}
                  className="w-full h-2 accent-indigo-600"
                  max={info.total || 1}
                  value={info.statuses[s]}
                />
              </section>
            ))}
          </article>
          <article>
            <h3>Interview schedule</h3>
            {info.interviews.length ? (
              info.interviews.map((a) => (
                <div className="job" key={a.id}>
                  <CalendarDays />
                  <div>
                    <strong>
                      {a.company} · {a.role}
                    </strong>
                    <p>{formatDate(a.interview!)}</p>
                  </div>
                </div>
              ))
            ) : (
              <p>
                No upcoming dates. Set an interview date when you edit an
                application.
              </p>
            )}
          </article>
          <article>
            <h3>Compare a new role</h3>
            <p>
              Review skills, build a learning plan and save your match score
              with an application.
            </p>
            <Link to="/resume">Open résumé analyzer →</Link>
          </article>
        </div>
      </div>
    </>
  );
}
export default function Dashboard({ tracker = false }: { tracker?: boolean }) {
  return (
    <div className="dash">
      <aside>
        <Brand />
        <nav>
          <NavLink to="/dashboard">
            <LayoutDashboard />
            Overview
          </NavLink>
          <NavLink to="/applications">
            <BriefcaseBusiness />
            Applications
          </NavLink>
          <NavLink to="/resume">
            <FileText />
            Résumé analyzer
          </NavLink>
          <NavLink to="/profile">
            <UserRound />
            Profile & settings
          </NavLink>
        </nav>
      </aside>
      <main>{tracker ? <Tracker /> : <Overview />}</main>
    </div>
  );
}
