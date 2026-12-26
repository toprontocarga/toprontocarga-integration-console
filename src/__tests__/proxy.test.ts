// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { SESSION_COOKIE_NAME, SESSION_TTL_MS } from "@/lib/auth/session-cookie";
import { createSessionToken } from "@/lib/auth/session-token";
import { TEST_CONSOLE_USER, TEST_SESSION_SECRET } from "@/tests/fixtures/console-users";
import { config, proxy } from "../proxy";

const credential = {
  username: TEST_CONSOLE_USER.username,
  passwordHash: TEST_CONSOLE_USER.passwordHash,
};

function request(path: string, options: { token?: string; serverAction?: boolean } = {}) {
  const headers = new Headers();
  if (options.token) headers.set("cookie", `${SESSION_COOKIE_NAME}=${options.token}`);
  if (options.serverAction) headers.set("next-action", "abc123");
  return new NextRequest(new URL(path, "https://consola.hml.toprontocarga.com"), { headers });
}

const tokenExpiringIn = (ms: number) =>
  createSessionToken({ user: credential, expiresAt: Date.now() + ms, secret: TEST_SESSION_SECRET });

describe("proxy", () => {
  it("sends a page without a session to the login", () => {
    const response = proxy(request("/payments?tab=deposits"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "https://consola.hml.toprontocarga.com/login?next=%2Fpayments%3Ftab%3Ddeposits",
    );
  });

  it("answers 401 to API routes and Server Actions without a session", async () => {
    const api = proxy(request("/api/outbox"));
    const action = proxy(request("/approvals", { serverAction: true }));

    expect(api.status).toBe(401);
    expect(await api.json()).toEqual({
      message: "A tua sessão na consola terminou. Entra de novo.",
    });
    expect(action.status).toBe(401);
  });

  it("lets a valid session through without touching a fresh cookie", () => {
    const response = proxy(request("/personas", { token: tokenExpiringIn(SESSION_TTL_MS) }));

    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(response.cookies.get(SESSION_COOKIE_NAME)).toBeUndefined();
  });

  it("renews a session past half its life", () => {
    const response = proxy(request("/personas", { token: tokenExpiringIn(60 * 60 * 1000) }));

    const renewed = response.cookies.get(SESSION_COOKIE_NAME);
    expect(renewed?.value).toBeTruthy();
    expect(renewed?.httpOnly).toBe(true);
  });

  it("treats a forged cookie as no session", () => {
    const response = proxy(request("/personas", { token: `${tokenExpiringIn(SESSION_TTL_MS)}x` }));

    expect(response.status).toBe(307);
  });

  it("skips the build's static files and the public images", () => {
    const [matcher] = config.matcher;
    const pattern = new RegExp(`^${matcher!}$`);

    expect(pattern.test("/_next/static/chunks/app.js")).toBe(false);
    expect(pattern.test("/img/topronto.png")).toBe(false);
    expect(pattern.test("/favicon.ico")).toBe(false);
    expect(pattern.test("/personas")).toBe(true);
    expect(pattern.test("/api/outbox")).toBe(true);
  });
});
