import { defineConfig, devices } from "@playwright/test";

// The e2e tests run against the production image, so they see Caddy's real headers.
// Chromium and Firefox only: Safari and iPhone browsers are unsupported.
// On CI, workers stay at Playwright's default, which is 1 on its 2 cores, because 2 ran no faster there.
// See docs/adr/0003-image-job-builds-without-a-layer-cache.md.
// Locally, the default of half the cores (4 on 8) filled an 8 GB WSL machine's swap, and Firefox tests timed out.
export default defineConfig({
  testDir: "e2e",
  workers: process.env.CI ? undefined : 2,
  // Its `paths` resolve the `@e2e/` imports; the solution tsconfig.json has none.
  tsconfig: "./tsconfig.e2e.json",
  forbidOnly: !!process.env.CI,
  // In CI, each failure is also annotated on the pull request.
  reporter: process.env.CI ? [["github"], ["dot"]] : "list",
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
    // Runs the image this checkout's `npm run image` built last, even if another checkout has built
    // since. Never reuses a server already on the port, which could be another checkout's build.
    command: "npm run serve",
    url: "http://localhost:8080",
    // Playwright otherwise kills the docker CLI outright, which leaves the container holding the port.
    gracefulShutdown: { signal: "SIGTERM", timeout: 10_000 },
  },
});
