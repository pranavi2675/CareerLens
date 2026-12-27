import { useState } from "react";
import { Link } from "react-router-dom";
import { Brand } from "../components/Shared";

const key = "careerlens.profile.v1";
const empty = {
  name: "",
  education: "",
  skills: "",
  role: "",
  locations: "",
  work: "No preference",
  useSkills: false,
};
export function profile() {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "{}");
    return Object.keys(empty).every(
      (k) => typeof data[k] === typeof empty[k as keyof typeof empty],
    )
      ? (data as typeof empty)
      : empty;
  } catch {
    return empty;
  }
}
export default function Profile() {
  const [person, set] = useState(profile);
  const [message, say] = useState("");
  const fields = {
    name: "Display name",
    education: "Education",
    skills: "Skills (comma separated)",
    role: "Preferred role",
    locations: "Preferred locations",
  };
  return (
    <div className="reader">
      <header>
        <Brand />
        <Link to="/dashboard">Dashboard →</Link>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-8">
        <div className="label">PERSONAL SETTINGS</div>
        <h2>Profile & preferences</h2>
        <article className="matcher">
          <h3>Candidate profile</h3>
          <p>
            This profile stays in this browser. Anyone using this browser
            profile can see it.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              try {
                localStorage.setItem(key, JSON.stringify(person));
                say("Profile saved.");
              } catch {
                say("Unable to save. Check browser storage.");
              }
            }}
          >
            {Object.entries(fields).map(([k, title]) => (
              <label key={k}>
                {title}
                <input
                  maxLength={k === "skills" ? 700 : 120}
                  value={person[k as keyof typeof fields]}
                  onChange={(e) => {
                    set({ ...person, [k]: e.target.value });
                    say("");
                  }}
                />
              </label>
            ))}
            <label>
              Work arrangement
              <select
                className="block mt-2 p-3 w-full"
                value={person.work}
                onChange={(e) => {
                  set({ ...person, work: e.target.value });
                  say("");
                }}
              >
                {["No preference", "Remote", "Hybrid", "On-site"].map((w) => (
                  <option key={w}>{w}</option>
                ))}
              </select>
            </label>
            <label className="optin">
              <input
                type="checkbox"
                checked={person.useSkills}
                onChange={(e) => {
                  set({ ...person, useSkills: e.target.checked });
                  say("");
                }}
              />
              Include saved skills when I review a new résumé
            </label>
            <div className="row gap-5 mt-6">
              <button className="btn">Save profile</button>
              <button
                type="button"
                onClick={() => {
                  if (
                    confirm(
                      "Remove this profile from this browser? Applications and learning progress will stay.",
                    )
                  ) {
                    try {
                      localStorage.removeItem(key);
                      set(empty);
                      say("Profile cleared.");
                    } catch {
                      say("Could not clear profile.");
                    }
                  }
                }}
              >
                Clear profile
              </button>
            </div>
            <p role="status">{message}</p>
          </form>
        </article>
      </main>
    </div>
  );
}
