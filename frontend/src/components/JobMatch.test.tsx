import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import JobMatch from "./JobMatch";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
function fill() {
  for (const [name, value] of [
    ["Company", "Example"],
    ["Job title", "Developer"],
    ["Job description", "Python SQL Docker"],
  ])
    fireEvent.change(screen.getByLabelText(name), { target: { value } });
}
const job = {
  required: ["Python", "SQL", "Docker"],
  optional: [],
  experience: [],
  qualifications: [],
};
it("previews requirements without a PDF", async () => {
  const send = vi.fn(async () => ({ ok: true, json: async () => job }));
  vi.stubGlobal("fetch", send);
  render(<JobMatch skills={[]} />);
  fill();
  fireEvent.click(screen.getByText("Analyze job"));
  await screen.findByText("Core skills (3)");
  expect(send).toHaveBeenCalledWith("/api/jobs/analyze", expect.anything());
});
it("sends reviewed skills and invalidates stale matches", async () => {
  const send = vi.fn(async () => ({
    ok: true,
    json: async () => ({
      ...job,
      matched: ["Python"],
      missing: ["Docker"],
      partial: { SQL: "MySQL" },
      coverage: 50,
      similarity: 100,
      score: 60,
    }),
  }));
  vi.stubGlobal("fetch", send);
  const view = render(
    <JobMatch text="Python SQL Docker" skills={["Python", "MySQL"]} />,
    { wrapper: MemoryRouter },
  );
  fill();
  fireEvent.click(screen.getByText("Calculate match"));
  await screen.findByText("60%");
  screen.getByText("SQL via MySQL");
  screen.getByText("Docker");
  screen.getByText("Python");
  expect(send).toHaveBeenCalledWith(
    "/api/matches",
    expect.objectContaining({
      body: expect.stringContaining('"skills":["Python","MySQL"]'),
    }),
  );
  view.rerender(<JobMatch text="Python SQL Docker" skills={["Python"]} />);
  expect(screen.queryByText("60%")).toBeNull();
  fireEvent.click(screen.getByText("Calculate match"));
  await screen.findByText("60%");
  fireEvent.change(screen.getByLabelText("Job title"), {
    target: { value: "Web developer" },
  });
  expect(screen.queryByText("60%")).toBeNull();
});
it("handles request failure", async () => {
  vi.stubGlobal("fetch", async () => ({ ok: false }));
  render(<JobMatch skills={[]} />);
  fill();
  fireEvent.click(screen.getByText("Analyze job"));
  await screen.findByRole("alert");
});

it("keeps Pages analysis local until the visitor chooses Render", async () => {
  vi.stubEnv("VITE_BROWSER_ONLY", "true");
  vi.stubEnv("VITE_RENDER_API", "https://example.onrender.com");
  const send = vi.fn(async () => ({ ok: true, json: async () => job }));
  vi.stubGlobal("fetch", send);
  render(<JobMatch skills={[]} />);
  fill();
  fireEvent.click(screen.getByText("Analyze job"));
  await screen.findByText("Core skills (3)");
  expect(send).not.toHaveBeenCalled();
  fireEvent.click(screen.getByLabelText(/Use Python analysis/));
  fireEvent.click(screen.getByText("Analyze job"));
  await screen.findByText("Core skills (3)");
  expect(send).toHaveBeenCalledWith(
    "https://example.onrender.com/api/jobs/analyze",
    expect.objectContaining({ credentials: "omit" }),
  );
});
