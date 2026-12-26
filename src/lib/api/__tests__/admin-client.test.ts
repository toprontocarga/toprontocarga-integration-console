// @vitest-environment node
// Server code: in jsdom the env module would treat it as browser code.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { http } from "msw";
import { server } from "@/tests/mocks/node";
import { problem } from "@/tests/mocks/handlers";
import { authorizeConsoleCall } from "@/lib/auth/console-session";
import { ApiError } from "../errors";
import { adminUserSchema } from "../admin-auth.schema";
import { adminRequest, getAdminAccessToken, invalidateAdminAccessToken } from "../admin-client";

let logins: number;

beforeEach(() => {
  // Fresh process: no session kept from another test
  delete (globalThis as { consoleAdminSession?: unknown }).consoleAdminSession;
  vi.spyOn(console, "info").mockImplementation(() => {});
  logins = 0;
  server.events.on("request:start", ({ request }) => {
    if (request.url.endsWith("/admin/auth/login/verify")) logins += 1;
  });
});

afterEach(() => {
  server.events.removeAllListeners();
  vi.restoreAllMocks();
});

describe("adminRequest", () => {
  it("never reaches the backend without a console session", async () => {
    const refused = new ApiError("A tua sessão na consola terminou. Entra de novo.", {
      kind: "unauthenticated",
      service: "admin",
      path: "admin/auth/me",
      status: 401,
    });
    vi.mocked(authorizeConsoleCall).mockRejectedValueOnce(refused);
    let requests = 0;
    server.events.on("request:start", () => {
      requests += 1;
    });

    await expect(adminRequest({ path: "admin/auth/me", schema: adminUserSchema })).rejects.toBe(
      refused,
    );
    expect(authorizeConsoleCall).toHaveBeenCalledWith({
      service: "admin",
      path: "admin/auth/me",
      method: undefined,
    });
    expect(requests).toBe(0);
  });

  it("calls the admin API as the service admin", async () => {
    const { data } = await adminRequest({ path: "admin/auth/me", schema: adminUserSchema });

    expect(data).toMatchObject({ email: "consola@topronto.ao", adminRole: "SUPER_ADMIN" });
    expect(logins).toBe(1);
  });

  it("keeps the session between calls", async () => {
    await adminRequest({ path: "admin/auth/me", schema: adminUserSchema });
    await adminRequest({ path: "admin/auth/me", schema: adminUserSchema });

    expect(logins).toBe(1);
  });

  it("starts a new session and repeats the call once when the backend ended it (401)", async () => {
    await adminRequest({ path: "admin/auth/me", schema: adminUserSchema });
    server.use(
      http.get(
        "*/api/v1/admin/auth/me",
        () => problem(401, "ADMIN_SESSION_EXPIRED", "Sessão expirada."),
        {
          once: true,
        },
      ),
    );

    const { data } = await adminRequest({ path: "admin/auth/me", schema: adminUserSchema });

    expect(data.email).toBe("consola@topronto.ao");
    expect(logins).toBe(2);
  });

  it("does not loop when the new session is refused too", async () => {
    server.use(
      http.get("*/api/v1/admin/auth/me", () => problem(401, "SESSION_REVOKED", "Sessão revogada.")),
    );

    await expect(
      adminRequest({ path: "admin/auth/me", schema: adminUserSchema }),
    ).rejects.toMatchObject({
      status: 401,
      code: "SESSION_REVOKED",
    });
    expect(logins).toBe(2);
  });

  it("passes other errors through without logging in again", async () => {
    server.use(
      http.get("*/api/v1/admin/auth/me", () => problem(403, "FORBIDDEN", "Sem permissão.")),
    );

    await expect(
      adminRequest({ path: "admin/auth/me", schema: adminUserSchema }),
    ).rejects.toMatchObject({
      status: 403,
    });
    expect(logins).toBe(1);
  });
});

describe("getAdminAccessToken", () => {
  it("shares the service admin's session with adminRequest", async () => {
    const token = await getAdminAccessToken();
    await adminRequest({ path: "admin/auth/me", schema: adminUserSchema });

    expect(token).toEqual(expect.any(String));
    expect(await getAdminAccessToken()).toBe(token);
    expect(logins).toBe(1);
  });

  it("logs in again after the token is dropped", async () => {
    const token = await getAdminAccessToken();

    invalidateAdminAccessToken(token);
    await getAdminAccessToken();

    expect(logins).toBe(2);
  });
});
