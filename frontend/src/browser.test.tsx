import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Profile, { profile } from "./pages/Profile";
import { detect, compare, similarity } from "./browserMatch";
import { localRecords } from "./browserStore";
import { today, type Entry, type Application } from "./applications";

afterEach(() => {
  cleanup();
  localStorage.clear();
});
it("detects Spark while ignoring the verb excel", () => {
  expect(detect("We excel at React.js and PySpark")).toEqual([
    "Apache Spark",
    "React",
  ]);
  expect(detect("Excel VBA and JavaScript")).toEqual(["Excel", "JavaScript"]);
});
it("matches exact, partial and optional skills in browser mode", () => {
  const data = compare(
    "Python SQL Docker. AWS preferred.",
    ["Python3", "PostgreSQL"],
    "Python SQL Docker. AWS preferred.",
  );
  expect(data).toMatchObject({
    score: 60,
    coverage: 50,
    matched: ["Python"],
    missing: ["Docker"],
    partial: { SQL: "PostgreSQL" },
    optional: ["AWS"],
  });
  expect(similarity("the", "and")).toBe(0);
  expect(similarity("C#", "C++")).toBe(0);
  expect(compare("AWS preferred.", [], "Python")).toMatchObject({
    score: null,
  });
});
const base: Entry = {
  company: "Example",
  role: "QA",
  status: "Applied",
  score: 0,
  applied: today(),
  interview: null,
  link: null,
};
it("persists browser records and computes date and score stats", () => {
  localRecords("applications", "POST", base);
  const [item] = localRecords("applications?q=qa", "GET") as Application[];
  localRecords("applications/" + item.id, "PUT", {
    ...base,
    status: "Interview",
    interview: today(),
  });
  expect(localRecords("dashboard", "GET")).toMatchObject({
    total: 1,
    upcoming: 1,
    average: 0,
  });
  localRecords("applications/" + item.id, "DELETE");
  expect(localRecords("dashboard", "GET")).toMatchObject({
    total: 0,
    average: null,
  });
});
it("rejects unsafe job links", () => {
  expect(() =>
    localRecords("applications", "POST", {
      ...base,
      link: "javascript:void(0)",
    }),
  ).toThrow();
});
it("saves preferences only after an explicit submit", () => {
  render(
    <MemoryRouter>
      <Profile />
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText("Preferred role"), {
    target: { value: "Data Analyst" },
  });
  expect(profile().role).toBe("");
  fireEvent.click(screen.getByText("Save profile"));
  expect(profile().role).toBe("Data Analyst");
  expect(profile().useSkills).toBe(false);
});
it("ignores standalone negated requirements", () => {
  expect(compare("No Java required. Airflow", []).required).toEqual([
    "Apache Airflow",
  ]);
});
