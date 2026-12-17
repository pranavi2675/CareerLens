import { it, expect, vi, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Resume from "./Resume";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
function upload(file: File) {
  render(
    <MemoryRouter>
      <Resume />
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText("Résumé PDF"), {
    target: { files: [file] },
  });
  fireEvent.click(screen.getByText("Analyze résumé"));
}
it("rejects invalid inputs before sending", async () => {
  const send = vi.fn();
  vi.stubGlobal("fetch", send);
  upload(new File(["hello"], "cv.txt"));
  await screen.findByRole("alert");
  expect(send).not.toHaveBeenCalled();
});
it("surfaces parser errors", async () => {
  vi.stubGlobal("fetch", async () => ({
    ok: false,
    json: async () => ({ detail: "Password required" }),
  }));
  upload(new File(["pdf"], "cv.pdf"));
  await screen.findByText("Password required");
});
it("reviews, deduplicates and clears skills", async () => {
  vi.stubGlobal("fetch", async () => ({
    ok: true,
    json: async () => ({
      pages: 1,
      text: "sample",
      education: [],
      projects: [],
      skills: ["Python"],
      unreadable_pages: [],
    }),
  }));
  upload(new File(["pdf"], "cv.pdf"));
  await screen.findByLabelText("Remove Python");
  const add = (value: string) => {
    fireEvent.change(screen.getByLabelText("Skill"), { target: { value } });
    fireEvent.click(screen.getByText("Add skill"));
  };
  add("python");
  screen.getByRole("alert");
  add("Spark");
  screen.getByLabelText("Remove Spark");
  fireEvent.click(screen.getByLabelText("Remove Python"));
  expect(screen.queryByLabelText("Remove Python")).toBeNull();
  fireEvent.click(screen.getByText("Clear & start over"));
  expect(screen.queryByText("sample")).toBeNull();
  screen.getByLabelText("Résumé PDF");
});
