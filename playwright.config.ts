import { defineConfig, devices } from "@playwright/test";

// The e2e tests run against the production image, so they see Caddy's real headers.
// Chromium and Firefox only: Safari and iPhone browsers are unsupported.
// CI runs them in one job per project, each with 2 workers. See docs/adr/0007-e2e-tests-split-across-jobs.md.
// Locally, 4 workers filled an 8 GB WSL machine's swap, and Firefox tests timed out.
export default defineConfig({
  testDir: "e2e",
  workers: 2,
  // Tests in the same file run side by side too, so one long file doesn't keep a single worker busy at the end.
  fullyParallel: true,
  // Its `paths` resolve the `@e2e/` imports; the solution tsconfig.json has none.
  tsconfig: "./tsconfig.e2e.json",
  forbidOnly: !!process.env.CI,
  // In CI, each failure is also annotated on the pull request.
  reporter: process.env.CI
    ? [["github"], ["dot"], ["./e2e/stepTimesReporter.ts"]]
    : "list",
  use: { baseURL: "http://localhost:8080", trace: "retain-on-failure" },
  // CI runs a project only if an e2e job in .github/workflows/ci.yml names it.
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
  // CI's e2e jobs start the site themselves, in the "Start the site" step of .github/workflows/ci.yml, which says why.
  webServer: process.env.CI
    ? undefined
    : {
        // Runs the image .image-id names: the one this checkout's `npm run image` built last, even if another checkout
        // has built since. Never reuses a server already on the port, which could be another checkout's build.
        command: "npm run serve",
        url: "http://localhost:8080",
        // Playwright otherwise kills the docker CLI outright, which leaves the container holding the port.
        gracefulShutdown: { signal: "SIGTERM", timeout: 10_000 },
      },
});
