import { afterEach, it, expect, vi } from "vitest";
import { render, fireEvent, screen, cleanup } from "@testing-library/react";
import LearningPlan, { type Recommendation } from "./LearningPlan";

const docker: Recommendation = {
  skill: "Docker",
  priority: "High",
  reason: "Core",
  learn: "Learn layers",
  exercise: "Write a Dockerfile",
  project: "Package an API",
};
const sql: Recommendation = {
  skill: "SQL",
  priority: "Medium",
  reason: "Partial",
  learn: "Read joins",
  exercise: "Join two tables",
  project: "Build a report",
};
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

it("retains progress across roles and resets only current skills", () => {
  const view = render(<LearningPlan plan={[sql]} recognized />);
  fireEvent.click(screen.getByText("Read joins"));
  view.unmount();
  const other = render(<LearningPlan plan={[docker, sql]} recognized />);
  screen.getByText("1 of 6 steps");
  fireEvent.click(screen.getByText("Learn layers"));
  screen.getByText("2 of 6 steps");
  other.rerender(<LearningPlan plan={[docker]} recognized />);
  fireEvent.click(screen.getByText("Reset plan progress"));
  fireEvent.click(screen.getByText("Clear steps"));
  screen.getByText("0 of 3 steps");
  other.unmount();
  render(<LearningPlan plan={[sql]} recognized />);
  screen.getByText("1 of 3 steps");
  expect(localStorage.getItem("careerlens.learning.v1")).toBe('["SQL/learn"]');
});
it("tracks completion and undo without storage", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw Error();
  });
  render(<LearningPlan plan={[docker]} recognized />);
  screen.getAllByRole("checkbox").forEach((el) => fireEvent.click(el));
  screen.getByText(/All activities complete/);
  screen.getByText(/Browser storage unavailable/);
  fireEvent.click(screen.getByText("Write a Dockerfile"));
  screen.getByText("2 of 3 steps");
});
it("distinguishes unrecognized postings from full coverage", () => {
  const view = render(<LearningPlan plan={[]} recognized={false} />);
  screen.getByText(/No skills recognized/);
  view.rerender(<LearningPlan plan={[]} recognized />);
  screen.getByText(/cover every recognized/);
});
