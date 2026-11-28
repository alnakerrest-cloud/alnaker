import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  timeout: 120000,
  expect: { timeout: 15000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:3000",
    headless: false,
    launchOptions: { slowMo: 500 },
    trace: "retain-on-failure",
    screenshot: "on",
    video: "on",
  },
  projects: [{ name: "chromium", use: { browserName: "chromium", headless: false } }],
});