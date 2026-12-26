// @vitest-environment node
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { endConsoleSession, getConsoleUser, startConsoleSession } from "@/lib/auth/console-session";
import { MAX_FAILURES_PER_ACCOUNT } from "@/lib/auth/login-throttle";
import { logger } from "@/lib/logger";
import { TEST_CONSOLE_USER } from "@/tests/fixtures/console-users";
import { login } from "../actions/login";
import { logout } from "../actions/logout";
import { LOGIN_BLOCKED_MESSAGE, LOGIN_REFUSED_MESSAGE } from "../constants";

let address = 0;

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

beforeEach(() => {
  vi.mocked(redirect).mockClear();
  vi.mocked(startConsoleSession).mockClear();
  vi.mocked(endConsoleSession).mockClear();
  vi.spyOn(logger, "warn").mockImplementation(() => {});
  vi.spyOn(logger, "audit").mockImplementation(() => {});
  // A new client address per test: the throttle lives for the whole process
  address += 1;
  vi.mocked(headers).mockResolvedValue(
    new Headers({ "x-forwarded-for": `198.51.100.${address}` }) as unknown as Awaited<
      ReturnType<typeof headers>
    >,
  );
});

describe("login", () => {
  it("opens the session and goes back to the page asked for", async () => {
    const result = await login(
      null,
      form({ username: " Backend ", password: TEST_CONSOLE_USER.password, next: "/personas" }),
    );

    expect(result).toBeUndefined();
    expect(startConsoleSession).toHaveBeenCalledWith({
      username: "backend",
      passwordHash: TEST_CONSOLE_USER.passwordHash,
    });
    expect(redirect).toHaveBeenCalledWith("/personas");
    expect(logger.audit).toHaveBeenCalledWith("Console login", {
      consoleUser: "backend",
      address: `198.51.100.${address}`,
    });
  });

  it("never sends the user to another site after the login", async () => {
    await login(
      null,
      form({ username: "backend", password: TEST_CONSOLE_USER.password, next: "//evil.example" }),
    );

    expect(redirect).toHaveBeenCalledWith("/");
  });

  it("refuses a wrong password and an unknown user with the same message", async () => {
    const wrong = await login(null, form({ username: "backend", password: "errada" }));
    const unknown = await login(null, form({ username: "ninguem", password: "errada" }));

    expect(wrong).toEqual({ error: { general: [LOGIN_REFUSED_MESSAGE] }, username: "backend" });
    expect(unknown).toEqual({ error: { general: [LOGIN_REFUSED_MESSAGE] }, username: "ninguem" });
    expect(startConsoleSession).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("asks for both fields before checking anything", async () => {
    const result = await login(null, form({ username: "  ", password: "" }));

    expect(result?.error).toMatchObject({
      username: ["Indica o utilizador."],
      password: ["Indica a senha."],
    });
    expect(startConsoleSession).not.toHaveBeenCalled();
  });

  it("blocks the user after repeated failures, even with the right password", async () => {
    for (let i = 0; i < MAX_FAILURES_PER_ACCOUNT; i += 1) {
      await login(null, form({ username: "backend", password: `errada-${i}` }));
    }

    const result = await login(
      null,
      form({ username: "backend", password: TEST_CONSOLE_USER.password }),
    );

    expect(result).toEqual({ error: { general: [LOGIN_BLOCKED_MESSAGE] }, username: "backend" });
    expect(startConsoleSession).not.toHaveBeenCalled();
  });
});

describe("logout", () => {
  it("ends the session, audits it and goes to the login", async () => {
    await logout();

    expect(endConsoleSession).toHaveBeenCalled();
    expect(logger.audit).toHaveBeenCalledWith("Console logout", { consoleUser: "backend" });
    expect(redirect).toHaveBeenCalledWith("/login");
  });

  it("still clears the cookie when the session had already ended", async () => {
    vi.mocked(getConsoleUser).mockResolvedValueOnce(null);

    await logout();

    expect(endConsoleSession).toHaveBeenCalled();
    expect(logger.audit).not.toHaveBeenCalled();
  });
});
