import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  expect: {
    timeout: 5_000,
  },
  use: {
    // Next normalizes loopback rewrites to localhost. Serve requests on that same origin.
    baseURL: "http://localhost:3210",
    trace: "on-first-retry",
  },
  webServer: [
    {
      // Run through tsx: the server now imports the shared TypeScript fixture module
      // in src/fixtures/, so plain `node` can no longer load it.
      command: "npx tsx tests/e2e/mock-instructor-api.ts",
      url: "http://127.0.0.1:4010/health",
      reuseExistingServer: !process.env.CI,
      timeout: 15_000,
    },
    {
      command: "API_ENDPOINT=http://127.0.0.1:4010 yarn start --hostname localhost --port 3210",
      url: "http://localhost:3210/delete-account",
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
  ],
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
