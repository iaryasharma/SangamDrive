import { defineConfig, devices } from "@playwright/test";

/**
 * E2E scope: flows that need no Google Drive OAuth and no database — auth
 * guards, the signup terms gate, and public/legal pages. Real Drive behaviour
 * stays in docs/MANUAL_TEST_PASS.md, where a human uses a real Google account.
 *
 * Set PLAYWRIGHT_BASE_URL or TEST_BASE_URL to test an already-running server
 * (CI does this); otherwise Playwright starts `next start` itself.
 */
const externalBaseUrl =
  process.env.PLAYWRIGHT_BASE_URL ?? process.env.TEST_BASE_URL;
const baseURL = (externalBaseUrl ?? "http://localhost:3000").replace(/\/$/, "");

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI
    ? [["github"], ["html", { open: "never" }]]
    : [["list"]],
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: externalBaseUrl
    ? undefined
    : {
        command: "npm run start",
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});
