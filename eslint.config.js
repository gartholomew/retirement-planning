import comments from "@eslint-community/eslint-plugin-eslint-comments";
import eslintReact from "@eslint-react/eslint-plugin";
import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import jsxA11y from "eslint-plugin-jsx-a11y-x";
import reactHooks from "eslint-plugin-react-hooks";
import { reactRefresh } from "eslint-plugin-react-refresh";
import noUnneededEffect from "eslint-plugin-react-you-might-not-need-an-effect";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
  // Agent worktrees are other checkouts nested inside the main one.
  globalIgnores(["dist", ".claude/worktrees"]),
  {
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    plugins: { "@eslint-community/eslint-comments": comments },
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    linterOptions: { reportUnusedDisableDirectives: "error" },
    rules: {
      // TypeScript already reports unused code (noUnusedLocals, noUnusedParameters).
      "@typescript-eslint/no-unused-vars": "off",
      // `as` only with a reason: the reason is the description on the disable comment.
      "@typescript-eslint/consistent-type-assertions": [
        "error",
        { assertionStyle: "never" },
      ],
      "@eslint-community/eslint-comments/require-description": "error",
    },
  },
  {
    // Config files outside every TypeScript project.
    files: ["**/*.js"],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    // The UI. React rules stay off the engine so it stays fast and UI-free.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/engine/**"],
    extends: [
      reactHooks.configs.flat.recommended, // React Compiler's own checks
      eslintReact.configs["strict-type-checked"],
      jsxA11y.configs.recommended,
      reactRefresh.configs.vite(),
      noUnneededEffect.configs.recommended,
    ],
    languageOptions: { globals: globals.browser },
    settings: {
      // React Compiler is on, so rules that only matter without it stand down. MUI's polymorphic prop is `component`.
      "react-x": { compilationMode: "infer", polymorphicPropName: "component" },
      "jsx-a11y-x": {
        polymorphicPropName: "component",
        components: {
          Box: "div",
          Button: "button",
          IconButton: "button",
          Link: "a",
        },
      },
    },
    rules: {
      // react-hooks runs React Compiler's own checks; these are @eslint-react's copies of them.
      "@eslint-react/rules-of-hooks": "off",
      "@eslint-react/exhaustive-deps": "off",
      "@eslint-react/set-state-in-effect": "off",
      "@eslint-react/set-state-in-render": "off",
      "@eslint-react/purity": "off",
      "@eslint-react/static-components": "off",
      "@eslint-react/use-memo": "off",
      "@eslint-react/error-boundaries": "off",
      "@eslint-react/unsupported-syntax": "off",
      // Catches state and prop mutation that react-hooks misses.
      "@eslint-react/immutability": "error",
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "react",
              importNames: ["useMemo", "useCallback", "memo"],
              message:
                'React Compiler memoises. If it mishandles a component, opt out with "use no memo".',
            },
          ],
          patterns: [
            {
              regex: "^@mui/[^/]+$",
              message:
                "Import by path, e.g. @mui/material/Button, so the bundle holds only what's used.",
            },
          ],
        },
      ],
    },
  },
  {
    // A block of its own, so this no-restricted-imports doesn't replace the UI's.
    files: ["src/engine/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "react",
                "react-dom",
                "@mui/*",
                "@base-ui/*",
                "@emotion/*",
                "dayjs",
              ],
              message:
                "The engine is plain TypeScript; the UI imports it, never the reverse.",
            },
          ],
        },
      ],
    },
  },
]);
