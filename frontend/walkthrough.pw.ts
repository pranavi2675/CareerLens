import { test, expect } from "@playwright/test";
import { resolve } from "node:path";

test("portfolio walkthrough with a synthetic PDF", async ({ page }) => {
  const root = "http://127.0.0.1:4173/CareerLens/";
  const captures = resolve("../docs");
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto(root);
  await expect(page.getByText(/See your potential/)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: captures + "/landing.png",
    fullPage: true,
    animations: "disabled",
  });
  await page.getByText(/Match my résumé/).click();
  await page
    .getByLabel("Résumé PDF")
    .setInputFiles(resolve("../docs/sample.pdf"));
  await page.getByRole("button", { name: "Analyze résumé" }).click();
  await expect(page.getByLabel("Remove Python")).toBeVisible();
  await page.getByLabel("Company", { exact: true }).fill("Sample Studio");
  await page.getByLabel("Job title", { exact: true }).fill("Backend Engineer");
  await page
    .getByLabel("Job description", { exact: true })
    .fill("Python SQL Docker. AWS preferred.");
  await page.getByText("Calculate match").click();
  await expect(page.getByText("SQL via PostgreSQL")).toBeVisible();
  await expect(page.getByText("Learning plan")).toBeVisible();
  await page
    .locator("#compare")
    .screenshot({ path: captures + "/match.png", animations: "disabled" });
  await page.getByText(/Track this application/).click();
  await page.getByText("Save application").click();
  await expect(
    page.getByText("Backend Engineer", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await page.getByText("Kanban", { exact: true }).click();
  await page
    .getByLabel(/Status for Backend Engineer/)
    .selectOption("Assessment");
  await expect(page.getByText(/moved to Assessment/)).toBeVisible();
  await page.getByText("Overview", { exact: true }).click();
  await expect(page.getByText("1 scored")).toBeVisible();
  for (const width of [360, 768, 1366]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of [
      "dashboard",
      "applications",
      "profile",
      "resume",
      "",
    ]) {
      await page.goto(root + "#/" + route);
      await expect(page.locator("main")).toBeVisible();
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        )
        .toBe(true);
    }
  }
});
