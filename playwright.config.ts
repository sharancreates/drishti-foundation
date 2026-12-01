import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  use: {
    baseURL: "http://127.0.0.1:4173",
    viewport: { width: 1280, height: 800 },
  },
  webServer: {
    command: "npm run preview -- --port 4173 --host 127.0.0.1",
    port: 4173,
    reuseExistingServer: !process.env.CI,
  },
});
