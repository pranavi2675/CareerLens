import { it, expect, vi, afterEach } from "vitest";
import {
  render,
  screen,
  cleanup,
  fireEvent,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Landing from "./Landing";
import Dashboard from "./Dashboard";
import { type Application } from "../applications";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const row: Application = {
  id: 1,
  company: "Example",
  role: "Developer",
  applied: "2025-01-10",
  status: "Applied",
  interview: null,
  score: 0,
  link: null,
};
it("links to the dashboard", () => {
  render(
    <MemoryRouter>
      <Landing />
    </MemoryRouter>,
  );
  expect(screen.getByText("Explore dashboard").getAttribute("href")).toBe(
    "/dashboard",
  );
});
it("renders API statistics and real records", async () => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("fetch", async () => ({
    ok: true,
    json: async () => ({
      total: 1,
      upcoming: 0,
      average: 0,
      scored: 1,
      recent: [row],
      interviews: [],
      activity: { "2025-01-10": 1 },
      statuses: {
        Applied: 1,
        Interview: 0,
        Assessment: 0,
        Selected: 0,
        Rejected: 0,
      },
    }),
  }));
  render(
    <MemoryRouter>
      <Dashboard />
    </MemoryRouter>,
  );
  await screen.findByText("Developer");
  screen.getByText("0%");
  screen.getByText("1 scored");
  expect(screen.queryByText(/Maya/)).toBeNull();
});
function tracker() {
  let rows = [row];
  const send = vi.fn(async (path: string, options: RequestInit) => {
    const payload = options.body ? JSON.parse(String(options.body)) : null;
    if (options.method === "PUT") rows = [{ ...payload, id: 1 }];
    if (options.method === "POST") rows = [...rows, { ...payload, id: 2 }];
    if (options.method === "DELETE") rows = [];
    return {
      ok: true,
      status: options.method === "DELETE" ? 204 : 200,
      json: async () => rows,
    };
  });
  vi.stubGlobal("fetch", send);
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.open = true;
    },
  });
  render(
    <MemoryRouter>
      <Dashboard tracker />
    </MemoryRouter>,
  );
  return send;
}
it("creates a record from form fields", async () => {
  const send = tracker();
  await screen.findByText("Developer");
  fireEvent.click(screen.getByText("Add application"));
  fireEvent.change(screen.getByLabelText("Company"), {
    target: { value: "Orbit" },
  });
  fireEvent.change(screen.getByLabelText("Role"), {
    target: { value: "Engineer" },
  });
  fireEvent.click(screen.getByText("Save application"));
  await screen.findByText("Engineer");
  expect(send).toHaveBeenCalledWith(
    "/api/applications",
    expect.objectContaining({
      method: "POST",
      body: expect.stringContaining('"company":"Orbit"'),
    }),
  );
});
it("edits, moves and confirms deletion in Kanban", async () => {
  const send = tracker();
  await screen.findByText("Developer");
  fireEvent.click(screen.getByLabelText("Edit Developer at Example"));
  fireEvent.change(screen.getByLabelText("Role"), {
    target: { value: "Analyst" },
  });
  fireEvent.click(screen.getByText("Save application"));
  await screen.findByText("Analyst");
  fireEvent.click(screen.getByText("Kanban"));
  fireEvent.change(screen.getByLabelText("Status for Analyst at Example"), {
    target: { value: "Assessment" },
  });
  await screen.findByText(/moved to Assessment/);
  expect(
    (
      (await screen.findByLabelText(
        "Status for Analyst at Example",
      )) as HTMLSelectElement
    ).value,
  ).toBe("Assessment");
  const confirm = vi
    .spyOn(window, "confirm")
    .mockReturnValueOnce(false)
    .mockReturnValueOnce(true);
  fireEvent.click(screen.getByLabelText("Delete Analyst at Example"));
  expect(confirm).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByLabelText("Delete Analyst at Example"));
  await screen.findByText("Track your first application");
  expect(send).toHaveBeenCalledWith(
    "/api/applications/1",
    expect.objectContaining({ method: "DELETE" }),
  );
});
it("combines search, sort and status filter", async () => {
  const send = tracker();
  await screen.findByText("Developer");
  fireEvent.change(screen.getByLabelText("Search applications"), {
    target: { value: "dev" },
  });
  fireEvent.change(screen.getByLabelText("Filter status"), {
    target: { value: "Applied" },
  });
  fireEvent.change(screen.getByLabelText("Sort applications"), {
    target: { value: "score" },
  });
  await waitFor(() =>
    expect(send).toHaveBeenCalledWith(
      "/api/applications?sort=score&q=dev&status=Applied",
      expect.anything(),
    ),
  );
});

it("moves a dragged card to the target stage", async () => {
  const send = tracker();
  await screen.findByText("Developer");
  fireEvent.click(screen.getByText("Kanban"));
  const transfer = new Map<string, string>();
  const dataTransfer = {
    setData: (k: string, v: string) => transfer.set(k, v),
    getData: (k: string) => transfer.get(k),
  };
  fireEvent.dragStart(screen.getByText("Developer"), { dataTransfer });
  fireEvent.drop(screen.getByText("Interview", { selector: "strong" }), {
    dataTransfer,
  });
  await screen.findByText(/moved to Interview/);
  expect(send).toHaveBeenCalledWith(
    "/api/applications/1",
    expect.objectContaining({
      method: "PUT",
      body: expect.stringContaining('"status":"Interview"'),
    }),
  );
});
