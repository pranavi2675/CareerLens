import { it, expect, vi } from "vitest";
import { render, fireEvent, screen, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Landing from "./Landing";
import Dashboard from "./Dashboard";
it("links the preview to the dashboard", () => {
  render(
    <MemoryRouter>
      <Landing />
    </MemoryRouter>,
  );
  expect(screen.getByText("Explore dashboard").getAttribute("href")).toBe(
    "/dashboard",
  );
  cleanup();
});
it("shows demo metrics and expands recent applications", async () => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("fetch", async () => ({
    json: async () => ({ status: "ok" }),
  }));
  render(
    <MemoryRouter>
      <Dashboard />
    </MemoryRouter>,
  );
  await screen.findByText("API online");
  expect(screen.getByText("77%")).toBeTruthy();
  expect(screen.queryByText(/Pine/)).toBeNull();
  fireEvent.click(screen.getByText("View all"));
  expect(screen.getByText(/Pine/)).toBeTruthy();
  cleanup();
  vi.unstubAllGlobals();
});
