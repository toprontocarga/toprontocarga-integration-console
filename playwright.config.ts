import { defineConfig } from "@playwright/test";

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
      NEXT_PUBLIC_ENVIRONMENT_LABEL: "E2E",
    },
  },
  projects: [
    {
      name: "chromium",
      use: { browserName: "chromium" },
    },
  ],
});
