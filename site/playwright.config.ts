import { defineConfig, devices } from "@playwright/test";
import { SITES } from "./tests/e2e/sites.ts";

const CI = Boolean(process.env.CI);

const chromium = { name: "chromium", use: devices["Desktop Chrome"] };
/** They take long to download, so only CI runs them. To run them locally, set CI=1. */
const otherBrowsers = [
  { name: "firefox", use: devices["Desktop Firefox"] },
  { name: "webkit", use: devices["Desktop Safari"] },
];

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  // A machine in GitHub Actions is slow and has few cores, but does nothing else.
  workers: CI ? "100%" : undefined,
  timeout: CI ? 60_000 : 30_000,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  reporter: CI ? "github" : "list",
  use: { trace: "retain-on-failure" },
  projects: CI ? [chromium, ...otherBrowsers] : [chromium],
  // Without --ignore-lock Astro runs one preview per project, and in the background when an agent starts it.
  webServer: Object.values(SITES).map(({ outDir, port, url }) => ({
    command: `npx astro preview --ignore-lock --outDir ${outDir} --port ${port}`,
    url: `${url}uk/`,
  })),
});
