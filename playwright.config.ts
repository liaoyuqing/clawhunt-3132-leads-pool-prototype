import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"], ["json", { outputFile: "docs/evidence/e2e-report.json" }]],
  use: {
    baseURL: "http://127.0.0.1:4312",
    viewport: { width: 1440, height: 1400 },
    deviceScaleFactor: 1.5,
    locale: "zh-CN",
    timezoneId: "Asia/Shanghai",
    trace: "off",
    video: "off"
  },
  webServer: {
    command: "node scripts/serve.mjs",
    url: "http://127.0.0.1:4312",
    reuseExistingServer: true,
    timeout: 30_000
  }
});
