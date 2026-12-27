import {
  ArrowRight,
  FileSearch,
  ChartNoAxesCombined,
  PanelsTopLeft,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Brand, Match } from "../components/Shared";
const steps = [
  [
    FileSearch,
    "Read your résumé",
    "Check which skills come through in your PDF, including those from coursework and personal projects.",
  ],
  [
    ChartNoAxesCombined,
    "Compare a role",
    "See where you meet a job description and pick one missing skill to practice next.",
  ],
  [
    PanelsTopLeft,
    "Track applications",
    "Keep roles, assessments and upcoming interviews together as your search grows.",
  ],
] as const;
export default function Landing() {
  return (
    <div className="landing">
      <header>
        <Brand />
        <a
          className="hidden sm:block ml-auto mr-8"
          href="#how"
          onClick={(event) => {
            event.preventDefault();
            document.getElementById("how")?.scrollIntoView();
          }}
        >
          How it works
        </a>
        <Link className="btn" to="/dashboard">
          Dashboard <ArrowRight size={17} />
        </Link>
      </header>
      <main>
        {import.meta.env.VITE_BROWSER_ONLY === "true" && (
          <p className="edition">
            Browser edition · Optional Python matching on Render. Applications
            and preferences are saved in this browser.
          </p>
        )}
        <section className="hero">
          <div>
            <div className="label">EARLY CAREER INTELLIGENCE</div>
            <h1>
              See your potential.
              <br />
              <em>Build your future.</em>
            </h1>
            <p>
              Unsure which jobs fit your experience? Compare your résumé with a
              role, spot missing skills and plan your next application.
            </p>
            <div className="row flex-wrap gap-6 mt-8">
              <Link className="btn" to="/dashboard">
                Explore dashboard <ArrowRight size={19} />
              </Link>
              <Link to="/resume">Match my résumé →</Link>
            </div>
          </div>
          <div className="stage">
            <Match />
          </div>
        </section>
        <section id="how">
          <div className="label">HOW IT WORKS</div>
          <h2>From your first résumé to your next interview</h2>
          <div className="grid md:grid-cols-3 gap-5">
            {steps.map(([Icon, title, copy], i) => (
              <article key={title}>
                <div className="row justify-between">
                  <Icon />0{i + 1}
                </div>
                <h3 className="mt-5">{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
      <footer>
        <Brand />
        <Link to="/applications">Track applications →</Link>
      </footer>
    </div>
  );
}
