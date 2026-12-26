import { defineConfig } from "@playwright/test";
import { E2E_CONSOLE_USERS } from "./tests/fixtures/console-users";

/** Session saved by tests/e2e/auth.setup.ts and reused by every spec (not committed). */
export const E2E_STORAGE_STATE = "tests/e2e/.auth/console.json";

// E2E runs against the console with the backend answered by MSW (API_MOCKING=enabled), so it
// never needs hml or production. Flows against hml come with the personas (F4+).
export default defineConfig({
  testDir: "./tests/e2e",
  use: {
    baseURL: "http://localhost:3000",
    screenshot: "only-on-failure",
    trace: "on-first-retry",
  },
  webServer: {
    command: "pnpm dev",
    port: 3000,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      API_MOCKING: "enabled",
      ADMIN_API_URL: "http://admin-api",
      CUSTOMER_API_URL: "http://customer-api",
      DRIVER_API_URL: "http://driver-api",
      BUSINESS_API_URL: "http://business-api",
      CONSOLE_ADMIN_EMAIL: "consola@topronto.ao",
      CONSOLE_ADMIN_PASSWORD: "Consola-Teste-2026",
      CONSOLE_ADMIN_TOTP_SECRET: "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ",
      // Test-only logins (tests/fixtures/console-users.ts)
      CONSOLE_USERS: [E2E_CONSOLE_USERS.backend, E2E_CONSOLE_USERS.customerTeam]
        .map((username) => `${username}:${E2E_CONSOLE_USERS.passwordHash}`)
        .join(","),
      CONSOLE_SESSION_SECRET: "e2e-session-secret-with-at-least-32-chars",
      NEXT_PUBLIC_ENVIRONMENT_LABEL: "E2E",
    },
  },
  projects: [
    // Logs in once; the other specs start with that session
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "chromium",
      use: { browserName: "chromium", storageState: E2E_STORAGE_STATE },
      dependencies: ["setup"],
    },
  ],
});
