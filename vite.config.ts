import babel from "@rolldown/plugin-babel";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  // Imports are absolute, from the `@/` paths in tsconfig.base.json.
  resolve: { tsconfigPaths: true },
  // In kB. It's well above the bundle's size, so a warning means it's time to load part of the bundle on demand. The
  // date picker is used on one setup step only, so it's the first candidate. CI's check job prints each chunk's size,
  // so main's last run gives the sizes before a change.
  build: { chunkSizeWarningLimit: 1_200 },
  test: {
    // Only this checkout's tests, never those of agent worktrees nested in .claude/worktrees.
    dir: "src",
    // Test helpers end in .test.ts so editors and tsconfig treat them as test code, but hold no tests.
    exclude: [...configDefaults.exclude, "**/*.helpers.test.ts"],
  },
});
