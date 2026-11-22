import babel from "@rolldown/plugin-babel";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  // Imports are absolute, from the `@/` paths in tsconfig.base.json.
  resolve: { tsconfigPaths: true },
  // Only this checkout's tests, never those of agent worktrees nested in .claude/worktrees.
  test: { dir: "src" },
});
