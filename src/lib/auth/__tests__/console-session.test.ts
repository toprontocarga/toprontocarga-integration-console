// @vitest-environment node
import { cookies } from "next/headers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isApiError } from "@/lib/api/errors";
import { logger } from "@/lib/logger";
import { TEST_CONSOLE_USER, TEST_SESSION_SECRET } from "@/tests/fixtures/console-users";
import { SESSION_COOKIE_NAME, SESSION_TTL_MS } from "../session-cookie";
import { createSessionToken } from "../session-token";

// tests/setup.ts replaces this module for every other test: here it is the real one
vi.unmock("@/lib/auth/console-session");
const { authorizeConsoleCall, endConsoleSession, getConsoleUser, startConsoleSession } =
  await import("../console-session");

const credential = {
  username: TEST_CONSOLE_USER.username,
  passwordHash: TEST_CONSOLE_USER.passwordHash,
};

/** Cookie jar of one request, as `cookies()` gives it. */
function useCookieJar(value?: string) {
  const jar = {
    get: vi.fn((name: string) =>
      name === SESSION_COOKIE_NAME && value ? { name, value } : undefined,
    ),
    set: vi.fn(),
    delete: vi.fn(),
  };
  vi.mocked(cookies).mockResolvedValue(jar as unknown as Awaited<ReturnType<typeof cookies>>);
  return jar;
}

const validToken = () =>
  createSessionToken({
    user: credential,
    expiresAt: Date.now() + SESSION_TTL_MS,
    secret: TEST_SESSION_SECRET,
  });

beforeEach(() => {
  vi.spyOn(logger, "audit").mockImplementation(() => {});
});

afterEach(() => vi.restoreAllMocks());

describe("getConsoleUser", () => {
  it("reads the user of a valid session cookie", async () => {
    useCookieJar(validToken());

    await expect(getConsoleUser()).resolves.toMatchObject({ username: "backend" });
  });

  it("is null without a cookie or with a forged one", async () => {
    useCookieJar();
    await expect(getConsoleUser()).resolves.toBeNull();

    useCookieJar(`${validToken()}x`);
    await expect(getConsoleUser()).resolves.toBeNull();
  });
});

describe("authorizeConsoleCall", () => {
  it("refuses the backend call without a session, as a 401 ApiError", async () => {
    useCookieJar();

    const error = await authorizeConsoleCall({ service: "admin", path: "admin/dev/outbox" }).catch(
      (thrown: unknown) => thrown,
    );

    expect(isApiError(error)).toBe(true);
    expect(error).toMatchObject({
      kind: "unauthenticated",
      status: 401,
      code: "CONSOLE_SESSION_REQUIRED",
      message: "A tua sessão na consola terminou. Entra de novo.",
    });
  });

  it("audits changes with the console user, not reads", async () => {
    useCookieJar(validToken());

    await authorizeConsoleCall({ service: "admin", path: "admin/dev/outbox", method: "GET" });
    expect(logger.audit).not.toHaveBeenCalled();

    await authorizeConsoleCall({
      service: "admin",
      path: "admin/wallets/w1/approve",
      method: "POST",
    });
    expect(logger.audit).toHaveBeenCalledWith("Console change sent to the backend", {
      consoleUser: "backend",
      service: "admin",
      method: "POST",
      path: "admin/wallets/w1/approve",
    });
  });
});

describe("startConsoleSession / endConsoleSession", () => {
  it("sets a signed, HttpOnly cookie for 12 h and deletes it on logout", async () => {
    const jar = useCookieJar();
    const before = Date.now();

    await startConsoleSession(credential);

    const [name, value, options] = jar.set.mock.calls[0] as [
      string,
      string,
      Record<string, unknown>,
    ];
    expect(name).toBe(SESSION_COOKIE_NAME);
    expect(options).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/", secure: false });
    const expires = (options.expires as Date).getTime();
    expect(expires).toBeGreaterThanOrEqual(before + SESSION_TTL_MS);

    useCookieJar(value);
    await expect(getConsoleUser()).resolves.toMatchObject({ username: "backend" });

    const logoutJar = useCookieJar(value);
    await endConsoleSession();
    expect(logoutJar.delete).toHaveBeenCalledWith(SESSION_COOKIE_NAME);
  });
});
