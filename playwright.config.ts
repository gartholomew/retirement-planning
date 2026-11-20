import { defineConfig, devices } from "@playwright/test";

// The journeys run against the production image, so they see Caddy's real headers (#14).
// Chromium and Firefox only: Safari and iPhone browsers are unsupported.
export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  use: { baseURL: "http://localhost:8080", trace: "retain-on-failure" },
  projects: [
    { name: "chromium", use: devices["Desktop Chrome"] },
    { name: "firefox", use: devices["Desktop Firefox"] },
    { name: "chromium phone", use: devices["Pixel 7"] },
    // Firefox can't emulate a mobile device, only its screen size.
    {
      name: "firefox phone",
      use: {
        ...devices["Desktop Firefox"],
        viewport: devices["Pixel 7"].viewport,
      },
    },
  ],
  webServer: {
    // Never reuses a server already on the port, which could be another checkout's build.
    command: "scripts/serve-image.sh",
    url: "http://localhost:8080",
    timeout: 300_000,
    // Playwright otherwise kills the docker CLI outright, which leaves the container holding the port.
    gracefulShutdown: { signal: "SIGTERM", timeout: 10_000 },
  },
});
