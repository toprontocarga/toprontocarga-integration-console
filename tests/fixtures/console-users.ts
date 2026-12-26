// Test-only console logins. The hashes are in vitest.config.ts (unit tests) and
// playwright.config.ts (E2E) as CONSOLE_USERS; they never open anything outside the tests.

/** Unit tests: `CONSOLE_USERS` in vitest.config.ts. */
export const TEST_CONSOLE_USER = {
  username: "backend",
  password: "Consola-Teste-Login-2026",
  passwordHash: "scrypt.geG-7ppyqecW2CqXUt1NVw.UpBB6cA8LOGOPdR92JUoyYjoqoY_mwoEpouJbKuBoQA",
} as const;

export const TEST_SESSION_SECRET = "test-session-secret-with-at-least-32-chars";

/** E2E: `CONSOLE_USERS` in playwright.config.ts (both users share the password). */
export const E2E_CONSOLE_USERS = {
  backend: "backend",
  customerTeam: "equipa-cliente",
  password: "Consola-E2E-2026",
  passwordHash: "scrypt.ioU23s7qzYin25dBOvX1hw.VFDGnhHVdj_i3ryymggvgjEfLFqGcZgtqz8PYVgajXU",
} as const;
