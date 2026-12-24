import { existsSync, readdirSync } from "node:fs";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Import restrictions. ESLint replaces (does not merge) a rule set by an earlier block, so each
// block below lists every restriction that applies to its files.

// Mock data is only reachable through queries and actions (the data boundary) — UI and pages
// receive it as props, so swapping mocks for the API never touches components.
const NO_MOCKS = {
  group: ["**/data/*.mock", "**/data/*.mock.ts"],
  message: "Import data through a query or action in features/<feature> instead of the mock.",
};

const NO_DEEP_RELATIVE = {
  regex: "^\\.\\./\\.\\./",
  message: "Use the @/ alias instead of climbing more than one folder.",
};

/** Other features are only reachable through their public index (`@/features/<name>`). */
const featureInternals = (ownFeature) => ({
  regex: ownFeature ? `^@/features/(?!${ownFeature}/)[^/]+/` : "^@/features/[^/]+/",
  message: "Import other features through their public index: @/features/<name>.",
});

const restrictImports = (...patterns) => ({
  "no-restricted-imports": ["error", { patterns }],
});

const TEST_FILES = ["**/__tests__/**", "**/*.test.*"];

const FEATURES_DIR = new URL("./src/features", import.meta.url);
const FEATURES = existsSync(FEATURES_DIR)
  ? readdirSync(FEATURES_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
  : [];

const importBoundaries = [
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/features/**", ...TEST_FILES],
    rules: restrictImports(NO_MOCKS, NO_DEEP_RELATIVE, featureInternals()),
  },
  {
    files: TEST_FILES.map((pattern) => `src/${pattern}`),
    ignores: ["src/features/**"],
    rules: restrictImports(NO_DEEP_RELATIVE, featureInternals()),
  },
  ...FEATURES.flatMap((feature) => {
    const dir = `src/features/${feature}`;
    const dataLayer = [
      `${dir}/queries/**`,
      `${dir}/actions/**`,
      `${dir}/data/**`,
      ...TEST_FILES.map((p) => `${dir}/${p}`),
    ];
    return [
      {
        files: [`${dir}/**/*.{ts,tsx}`],
        ignores: dataLayer,
        rules: restrictImports(NO_MOCKS, NO_DEEP_RELATIVE, featureInternals(feature)),
      },
      {
        files: dataLayer,
        rules: restrictImports(NO_DEEP_RELATIVE, featureInternals(feature)),
      },
    ];
  }),
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // TypeScript
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": "error",

      // React
      "react/self-closing-comp": "error",
      "react/jsx-no-useless-fragment": "error",

      // Next.js best practices
      "@next/next/no-img-element": "error",

      // General
      // Logging goes through lib/logger (single sink for monitoring)
      "no-console": "error",
      "prefer-const": "error",
    },
  },
  ...importBoundaries,
  {
    // The logger is the only place allowed to write to the console
    files: ["src/lib/logger.ts"],
    rules: { "no-console": "off" },
  },
  {
    files: ["**/*.test.ts", "**/*.test.tsx", "tests/**/*"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "test-results/**",
    "playwright-report/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
