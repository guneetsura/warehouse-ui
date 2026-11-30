import { mkdirSync } from "node:fs"
import { dirname, resolve } from "node:path"

import { defineConfig, devices } from "@playwright/test"

// The evaluator sets PLAYWRIGHT_JSON_OUTPUT_FILE; the default keeps local runs
// self-contained. The report is always written, not only on failure.
const jsonOutput = process.env.PLAYWRIGHT_JSON_OUTPUT_FILE ?? "test-results/results.json"
mkdirSync(dirname(resolve(jsonOutput)), { recursive: true })

const baseURL =
  process.env.UI_BASE_URL ?? process.env.BASE_URL ?? "http://127.0.0.1:5173"

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  globalSetup: "./e2e/global-setup.ts",
  reporter: [["list"], ["json", { outputFile: jsonOutput }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
})
