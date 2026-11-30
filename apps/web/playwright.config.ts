import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 90_000,
  expect: { timeout: 8000 },
  use: {
    actionTimeout: 12000,
    baseURL: process.env.PRACTICX_TEST_URL || "http://127.0.0.1:3000",
    launchOptions: process.env.PRACTICX_CHROME
      ? { executablePath: process.env.PRACTICX_CHROME }
      : undefined,
  },
});
