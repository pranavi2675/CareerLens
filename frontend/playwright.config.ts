import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/*.pw.ts",
  timeout: 60000,
  webServer: {
    command: "npm run preview:pages",
    url: "http://127.0.0.1:4173/CareerLens/",
    reuseExistingServer: true,
  },
});
