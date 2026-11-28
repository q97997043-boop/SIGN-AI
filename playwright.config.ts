import { defineConfig, devices } from "@playwright/test";

const PORT = 3200;
const chrome = process.env.PLAYWRIGHT_CHROME_PATH || (process.platform === "linux" ? "/usr/bin/google-chrome" : undefined);

/**
 * Browser tests against the PRODUCTION build (run `npm run build` first).
 * Chrome's fake camera/microphone devices are used for permission tests.
 */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45_000,
  fullyParallel: false,
  workers: 2,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    serviceWorkers: "block",
    trace: "retain-on-failure",
    launchOptions: {
      executablePath: chrome,
      args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"],
    },
  },
  projects: [
    { name: "narrow-320", use: { ...devices["Desktop Chrome"], viewport: { width: 320, height: 640 }, isMobile: false, hasTouch: true } },
    { name: "android-360", use: { ...devices["Desktop Chrome"], viewport: { width: 360, height: 800 }, hasTouch: true } },
    { name: "iphone-390", use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, hasTouch: true } },
    { name: "tablet-768", use: { ...devices["Desktop Chrome"], viewport: { width: 768, height: 1024 }, hasTouch: true } },
    { name: "desktop-1366", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 900 } } },
  ],
  webServer: [
    { command: "node tests/mock-stt-server.mjs", port: 3299, reuseExistingServer: false },
    {
      command: `npx next start -p ${PORT}`,
      port: PORT,
      reuseExistingServer: false,
      env: { STT_API_URL: "http://127.0.0.1:3299/v1", STT_API_KEY: "test-key", STT_MODEL: "test-model" },
    },
  ],
});
