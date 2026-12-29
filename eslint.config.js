import comments from "@eslint-community/eslint-plugin-eslint-comments";
import eslintReact from "@eslint-react/eslint-plugin";
import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import jsxA11y from "eslint-plugin-jsx-a11y-x";
import perfectionist from "eslint-plugin-perfectionist";
import promise from "eslint-plugin-promise";
import reactHooks from "eslint-plugin-react-hooks";
import { reactRefresh } from "eslint-plugin-react-refresh";
import noUnneededEffect from "eslint-plugin-react-you-might-not-need-an-effect";
import boundaries from "eslint-plugin-boundaries";
import vitest from "@vitest/eslint-plugin";
import { globSync } from "node:fs";
import { basename, dirname } from "node:path";
import ts from "typescript";
import tseslint from "typescript-eslint";

// ESLint replaces a rule's options block by block, so every block that sets no-restricted-imports or
// no-restricted-syntax repeats these.
const relativeImport = {
  regex: "^\\.\\.?/",
  message:
    "Import from @/ (or @e2e/ in the e2e tests), never by a relative path.",
};
const zodImport = {
  name: "zod",
  message:
    "Import z from @/engine (@/engine/zod inside the engine), where it's configured for the page's CSP.",
};
const uiLibraries = {
  group: ["react", "react-dom", "@mui/*", "@base-ui/*", "@emotion/*", "dayjs"],
  message:
    "The engine is plain TypeScript; the UI imports it, never the reverse.",
};
// Each of the engine's modules imports only the ones before it here.
const engineModulesInImportOrder = [
  "rules",
  "tax",
  "householdProfile",
  "benefits",
  "scenario",
  "projection",
];
const zodConfigCall = {
  selector:
    "CallExpression[callee.object.name='z'][callee.property.name='config']",
  message: "Zod is configured once, in src/engine/zod.ts.",
};
// `private` says what it does, and a reader who has never met # has to look it up.
const hashPrivateMember = {
  selector:
    ":matches(PropertyDefinition, MethodDefinition, AccessorProperty) > PrivateIdentifier.key",
  message: "Mark a class's private member with `private`, not #.",
};

// The verbs that start a yes/no question in English. Grammar fixes the list, so new vocabulary never adds to it.
const questionVerbs = new Set(
  (
    "am is are was were have has had do does did " +
    "can could will would shall should may might must"
  ).split(" "),
);
const booleanFunctionNamesRule = {
  create(context) {
    const { parserServices } = context.sourceCode;
    const checker = parserServices.program.getTypeChecker();
    const isBooleanFunction = (nameNode) =>
      checker
        .getNonNullableType(parserServices.getTypeAtLocation(nameNode))
        .getCallSignatures()
        .some(
          (signature) =>
            signature.getReturnType().flags & ts.TypeFlags.BooleanLike,
        );
    const isQuestion = (name) => {
      const words = name.split(/(?=[A-Z0-9])/);
      // A hook's name starts with `use`, before the question: `useIsPhone`.
      const firstWord = words[0] === "use" ? words[1] : words[0];
      return questionVerbs.has(firstWord?.toLowerCase());
    };
    return {
      // An object literal's keys go unchecked, because a library's type may name them.
      ":matches(FunctionDeclaration, VariableDeclarator) > Identifier.id, :matches(MethodDefinition, PropertyDefinition, AccessorProperty, TSAbstractMethodDefinition, TSAbstractPropertyDefinition, TSAbstractAccessorProperty, TSMethodSignature, TSPropertySignature) > Identifier.key"(
        node,
      ) {
        if (isBooleanFunction(node) && !isQuestion(node.name))
          context.report({
            node,
            message:
              "Name a function that returns a boolean as a yes/no question, such as haveAccountsChanged.",
          });
      },
    };
  },
};

const upgradeImportsMessage =
  "An upgrade writes out the shapes it reads. It imports only z from @/engine and the Upgrade type from @/storedPlan/migrations.";

// A module is a directory with an index.ts. src is the root module, so main.tsx is checked too.
// Sorted, so every module comes after the modules around it.
const modules = [
  "src",
  ...globSync("src/**/index.ts", { cwd: import.meta.dirname }).map(dirname),
].sort();
// The plugin finds a module's parents by matching the path between it and the next one up, so each module is
// declared by its path inside the nearest module around it, anchored there by basePattern.
const moduleElements = modules.map((path) => {
  const moduleAround = modules.findLast((other) =>
    path.startsWith(`${other}/`),
  );
  return moduleAround
    ? {
        type: "module",
        pattern: path.slice(moduleAround.length + 1),
        basePattern: moduleAround,
      }
    : { type: "module", pattern: path };
});

// An engine module left off the import order could import any other, and be imported by any, with no check.
const engineModulesMissingFromImportOrder = modules
  .filter((path) => dirname(path) === "src/engine")
  .map((path) => basename(path))
  .filter((module) => !engineModulesInImportOrder.includes(module));
if (engineModulesMissingFromImportOrder.length > 0)
  throw new Error(
    `Add ${engineModulesMissingFromImportOrder.join(", ")} to engineModulesInImportOrder in eslint.config.js.`,
  );

export default defineConfig([
  // Agent worktrees are other checkouts nested inside the main one. The Playwright MCP's folder holds throwaway
  // scripts and screenshots, and Stryker's holds copies of the code while `npm run mutate` runs.
  globalIgnores([
    "dist",
    ".claude/worktrees",
    ".playwright-mcp",
    ".stryker-tmp",
  ]),
  {
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    plugins: {
      "@eslint-community/eslint-comments": comments,
      perfectionist,
      promise,
    },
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
      "no-restricted-imports": [
        "error",
        { paths: [zodImport], patterns: [relativeImport] },
      ],
      "no-restricted-syntax": ["error", zodConfigCall, hashPrivateMember],
      "no-nested-ternary": "error",
      // Strict, so `await x.then()` in a function is refused too. The rule never checks code outside functions.
      "promise/prefer-await-to-then": ["error", { strict: true }],
      // What a file exports comes before what it keeps private, each in any order. The rule never moves code past a
      // statement or a value that isn't an arrow function, so it checks only the code between two of them.
      "perfectionist/sort-modules": [
        "error",
        {
          type: "unsorted",
          sortArrowFunctions: true,
          groups: [
            [
              "export-interface",
              "export-type",
              "export-enum",
              "export-class",
              "export-function",
            ],
            "unknown",
          ],
        },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}", "e2e/**/*.ts"],
    plugins: {
      local: { rules: { "boolean-function-names": booleanFunctionNamesRule } },
    },
    rules: { "local/boolean-function-names": "error" },
  },
  {
    // No tsconfig includes these files, so type-aware rules can't run on them.
    files: ["eslint.config.js", "stryker.config.js"],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    // A module's files are its own. From outside, only its index.ts may be imported, and a module nested in
    // another is reached only from inside that one.
    files: ["src/**/*.{ts,tsx}"],
    plugins: { boundaries },
    settings: {
      "boundaries/root-path": import.meta.dirname,
      "boundaries/elements": moduleElements,
      "import/resolver": {
        typescript: { project: "tsconfig.base.json" },
      },
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          message:
            "Import a module through its index.ts, and a nested module only from inside the one around it.",
          policies: [
            // A module's index.ts, from inside the module around it.
            {
              allow: {
                to: { fileInternalPath: "index.ts" },
                dependency: {
                  relationship: { to: ["child", "sibling", "uncle"] },
                },
              },
            },
            // Any file of a module around the importing file.
            {
              allow: {
                dependency: { relationship: { to: ["parent", "ancestor"] } },
              },
            },
            // Any test helpers, from any test. tsc -b keeps them out of app code.
            {
              allow: {
                from: { fileInternalPath: "**/*.test.ts" },
                to: { fileInternalPath: "**/*.helpers.test.ts" },
              },
            },
          ],
        },
      ],
    },
  },
  {
    // The UI. React rules stay off the engine so it stays fast and UI-free.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/engine/**"],
    extends: [
      reactHooks.configs.flat.recommended,
      eslintReact.configs["strict-type-checked"],
      jsxA11y.configs.recommended,
      reactRefresh.configs.vite(),
      noUnneededEffect.configs.recommended,
    ],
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
      // React Compiler silently skips a component holding syntax it can't compile yet, such as `finally`. Memoising by
      // hand is banned below, so nothing would memoise that component.
      "react-hooks/todo": "error",
      "no-restricted-syntax": [
        "error",
        zodConfigCall,
        hashPrivateMember,
        // Entities for quotes are a habit from eslint-plugin-react's no-unescaped-entities, which this repo doesn't use.
        {
          selector:
            ":matches(JSXText, JSXAttribute > Literal)[raw=/&(apos|quot);/]",
          message:
            "Write ' and \" as themselves: JSX needs no entity for them.",
        },
      ],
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
            zodImport,
          ],
          patterns: [
            relativeImport,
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
    files: ["src/engine/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        { paths: [zodImport], patterns: [relativeImport, uiLibraries] },
      ],
    },
  },
  // After the engine's block, because ESLint takes the options of the last block that matches.
  ...engineModulesInImportOrder.slice(0, -1).map((module, index) => ({
    files: [`src/engine/${module}/**/*.{ts,tsx}`],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [zodImport],
          patterns: [
            relativeImport,
            uiLibraries,
            {
              // @/engine itself passes on every module.
              regex: `^@/engine(/(${engineModulesInImportOrder.slice(index + 1).join("|")})(/.*)?)?$`,
              message: `The engine's modules import one way: each imports only the ones before it in ${engineModulesInImportOrder.join(", ")}.`,
            },
          ],
        },
      ],
    },
  })),
  {
    // An upgrade gives the same result for good, so it imports nothing that can change its result except Zod, whose
    // version is exact in package.json. It imports no engine type either, so the engine can rename its types. The
    // pattern refuses every other path, so this block doesn't repeat `zodImport` or `relativeImport`.
    files: ["src/storedPlan/versions/*/upgrade.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@/engine",
              allowImportNames: ["z"],
              message: upgradeImportsMessage,
            },
            {
              name: "@/storedPlan/migrations",
              allowImportNames: ["Upgrade"],
              message: upgradeImportsMessage,
            },
          ],
          patterns: [
            {
              regex: "^(?!@/engine$|@/storedPlan/migrations$)",
              message: upgradeImportsMessage,
            },
          ],
        },
      ],
      "no-restricted-syntax": [
        "error",
        zodConfigCall,
        hashPrivateMember,
        // `import("@/engine")`, as a value or a type, which no-restricted-imports doesn't check.
        {
          selector: ":matches(ImportExpression, TSImportType)",
          message: upgradeImportsMessage,
        },
      ],
    },
  },
  {
    // Vitest's tests, not Playwright's: a table of cases runs as test.each, each case its own test, every test
    // sits in a describe block named for what it tests, and a toThrow names the error it expects, since a bare one
    // passes on any error.
    files: ["src/**/*.test.ts"],
    plugins: { vitest },
    rules: {
      "vitest/prefer-each": "error",
      "vitest/require-top-level-describe": "error",
      "vitest/require-to-throw-message": "error",
    },
  },
  {
    // The one file that imports Zod itself and configures it.
    files: ["src/engine/zod.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [relativeImport, uiLibraries] },
      ],
      "no-restricted-syntax": ["error", hashPrivateMember],
    },
  },
]);
