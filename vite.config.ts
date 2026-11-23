import babel from "@rolldown/plugin-babel";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  // Imports are absolute, from the `@/` paths in tsconfig.base.json.
  resolve: { tsconfigPaths: true },
  test: {
    // Only this checkout's tests, never those of agent worktrees nested in .claude/worktrees.
    dir: "src",
    // Test helpers end in .test.ts so editors and tsconfig treat them as test code, but hold no tests.
    exclude: [...configDefaults.exclude, "**/*.helpers.test.ts"],
  },
});
