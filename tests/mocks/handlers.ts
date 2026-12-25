import { http } from "msw";
import { adminBackendHandlers } from "./admin-backend";
import { catalogBackendHandlers } from "./catalog-backend";
import { devToolsBackendHandlers } from "./dev-tools-backend";
import { envelope, problem } from "./envelope";
import { personaBackendHandlers } from "./persona-backend";
import { settingsBackendHandlers } from "./settings-backend";
import { supportBackendHandlers } from "./support-backend";

/**
 * Fake backend for unit tests, E2E and local work with API_MOCKING=enabled. Routes match any
 * host (`*`), so the same handlers answer the four APIs whatever their URL. Tests override a
 * route with `server.use(...)`.
 */

export const MOCK_ADMIN = {
  id: "admin-console-1",
  fullName: "Consola Integração",
  email: "consola@topronto.ao",
  adminRole: "SUPER_ADMIN",
};

/** Unsigned JWT with an `exp`: enough for the console, which only reads the expiry. */
export function fakeJwt(subject: string, expiresInSeconds = 600): string {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  return `${encode({ alg: "none", typ: "JWT" })}.${encode({ sub: subject, exp })}.signature`;
}

export { envelope, problem };

export function healthBody(dbStatus: "OK" | "ERROR" = "OK") {
  return {
    dbStatus,
    timestamp: new Date().toISOString(),
    uptime: 93_784.5,
    details: { database: { status: dbStatus === "OK" ? "UP" : "DOWN" } },
  };
}

let tokenCounter = 0;

function issueTokens() {
  tokenCounter += 1;
  return {
    accessToken: fakeJwt(`${MOCK_ADMIN.id}:${tokenCounter}`),
    refreshToken: `refresh-${tokenCounter}`,
  };
}

export const handlers = [
  http.get("*/api/v1/health", () => envelope(healthBody(), "Health check")),

  http.post("*/api/v1/admin/auth/login", () =>
    envelope(
      {
        challengeToken: "challenge-1",
        nextStep: "VERIFY_SECOND_FACTOR",
        method: "TOTP",
        maskedPhone: null,
        availableMethods: ["TOTP"],
        expiresIn: 300,
      },
      "Credenciais válidas. Falta o segundo fator.",
    ),
  ),

  http.post("*/api/v1/admin/auth/login/verify", () =>
    envelope(
      {
        user: MOCK_ADMIN,
        tokens: issueTokens(),
        session: { idleTimeoutMinutes: 30 },
        nextStep: "DASHBOARD",
      },
      "Sessão iniciada.",
    ),
  ),

  http.post("*/api/v1/admin/auth/refresh", () =>
    envelope(issueTokens(), "Tokens renovados com sucesso."),
  ),

  http.get("*/api/v1/admin/auth/me", ({ request }) => {
    if (!request.headers.get("Authorization")?.startsWith("Bearer ")) {
      return problem(401, "UNAUTHORIZED", "Token em falta.");
    }
    return envelope(
      { ...MOCK_ADMIN, role: "ADMIN", isVerified: true },
      "Perfil obtido com sucesso.",
    );
  }),

  ...adminBackendHandlers,
  ...devToolsBackendHandlers,
  ...personaBackendHandlers,
  ...settingsBackendHandlers,
  ...catalogBackendHandlers,
  ...supportBackendHandlers,
];
