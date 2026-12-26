import { configDefaults, defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    pool: "forks",
    environment: "jsdom",
    globals: true,
    setupFiles: ["./tests/setup.ts"],
    // Keep the defaults (node_modules anywhere): .next/standalone carries a copy of next with its own tests
    exclude: [...configDefaults.exclude, "tests/e2e/**", ".next/**"],
    // Valid values for src/lib/env.ts; the backend itself is answered by MSW (tests/mocks)
    env: {
      ADMIN_API_URL: "http://admin-api",
      CUSTOMER_API_URL: "http://customer-api",
      DRIVER_API_URL: "http://driver-api",
      BUSINESS_API_URL: "http://business-api",
      CONSOLE_ADMIN_EMAIL: "consola@topronto.ao",
      CONSOLE_ADMIN_PASSWORD: "Consola-Teste-2026",
      CONSOLE_ADMIN_TOTP_SECRET: "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",
      // Test-only login `backend` (tests/fixtures/console-users.ts)
      CONSOLE_USERS:
        "backend:scrypt.geG-7ppyqecW2CqXUt1NVw.UpBB6cA8LOGOPdR92JUoyYjoqoY_mwoEpouJbKuBoQA",
      CONSOLE_SESSION_SECRET: "test-session-secret-with-at-least-32-chars",
      API_MOCKING: "disabled",
      NEXT_PUBLIC_ENVIRONMENT_LABEL: "TEST",
    },
    coverage: {
      provider: "v8",
      thresholds: { lines: 80, branches: 70, functions: 80 },
      // Application code only
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        // No runtime code: type-only modules, barrels and mock datasets
        "**/types.ts",
        "**/*.types.ts",
        "src/types/**",
        "**/index.ts",
        "**/data/*.mock.ts",
        "**/__tests__/**",
        "src/components/ui/**", // primitives copied from the enterprise, tested there
        "src/app/**", // routing files
        "src/instrumentation*.ts", // server start hooks
        "**/*.config.*",
        "**/*.d.ts",
        "tests/**",
        ".next/**",
      ],
    },
  },
  resolve: {
    alias: {
      "@/tests": path.resolve(__dirname, "./tests"),
      "@": path.resolve(__dirname, "./src"),
      // `server-only` throws outside React Server Components; tests run server modules directly
      "server-only": path.resolve(__dirname, "./tests/mocks/server-only.ts"),
    },
  },
});
