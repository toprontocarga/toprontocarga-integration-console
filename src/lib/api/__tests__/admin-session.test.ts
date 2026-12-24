// @vitest-environment node
// Server code: in jsdom the env module would treat it as browser code.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { fakeJwt, MOCK_ADMIN } from "@/tests/mocks/handlers";
import { ApiError } from "../errors";
import type { ApiRequestOptions, apiRequest } from "../http-client";
import { AdminSessionManager, readJwtExpiry, type AdminSessionDeps } from "../admin-session";
import { totpCodeForStep, totpStepStartMs } from "../totp";

const SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
/** Start of a TOTP step plus 10 s, so tests control which step is "now". */
const T0 = totpStepStartMs(60_000_000) + 10_000;

interface Call {
  path: string;
  body: unknown;
}

function invalidCode() {
  return new ApiError("Código inválido.", {
    kind: "http",
    service: "admin",
    path: "admin/auth/login/verify",
    status: 422,
    code: "INVALID_ADMIN_SECOND_FACTOR_CODE",
  });
}

/** Fake admin API: records the calls and answers like the backend, unless a test overrides it. */
function createBackend() {
  const calls: Call[] = [];
  let issued = 0;
  const overrides = new Map<string, Array<() => unknown>>();

  const tokens = () => {
    issued += 1;
    return { accessToken: fakeJwt(`admin:${issued}`, 600), refreshToken: `refresh-${issued}` };
  };

  const defaults: Record<string, () => unknown> = {
    "admin/auth/login": () => ({
      challengeToken: "challenge",
      nextStep: "VERIFY_SECOND_FACTOR",
      method: "TOTP",
    }),
    "admin/auth/login/verify": () => ({
      user: MOCK_ADMIN,
      tokens: tokens(),
      session: { idleTimeoutMinutes: 30 },
    }),
    "admin/auth/refresh": () => tokens(),
  };

  const request = vi.fn(async (options: ApiRequestOptions<unknown>) => {
    calls.push({ path: options.path, body: options.body });
    const next = overrides.get(options.path)?.shift() ?? defaults[options.path];
    if (!next) throw new Error(`Unexpected path ${options.path}`);
    const data = next();
    return { data: options.schema.parse(data), message: "", status: 200 };
  });

  return {
    calls,
    request: request as unknown as typeof apiRequest,
    /** The next call to `path` runs `answer` (throw inside it to fail). */
    once(path: string, answer: () => unknown) {
      overrides.set(path, [...(overrides.get(path) ?? []), answer]);
    },
    count: (path: string) => calls.filter((call) => call.path === path).length,
  };
}

let backend: ReturnType<typeof createBackend>;
/** Moves the clock the manager and the fake tokens read. */
const advance = (ms: number) => vi.setSystemTime(Date.now() + ms);
let sleep: ReturnType<typeof vi.fn<(ms: number) => Promise<void>>>;

function createManager() {
  const deps: AdminSessionDeps = {
    request: backend.request,
    credentials: () => ({
      email: "consola@topronto.ao",
      password: "Consola-Teste-2026",
      totpSecret: SECRET,
    }),
    now: () => Date.now(),
    sleep,
  };
  return new AdminSessionManager(deps);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T0);
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
  backend = createBackend();
  sleep = vi.fn(async (ms: number) => {
    advance(ms);
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("AdminSessionManager", () => {
  it("logs in with the password and the TOTP code of the current step, then reuses the token", async () => {
    const manager = createManager();

    const token = await manager.getAccessToken();
    const again = await manager.getAccessToken();

    expect(again).toBe(token);
    expect(backend.calls.map((call) => call.path)).toEqual([
      "admin/auth/login",
      "admin/auth/login/verify",
    ]);
    expect(backend.calls[0]!.body).toEqual({
      email: "consola@topronto.ao",
      password: "Consola-Teste-2026",
    });
    expect(backend.calls[1]!.body).toEqual({
      challengeToken: "challenge",
      code: totpCodeForStep(SECRET, 60_000_000),
    });
  });

  it("starts a single session when several requests need one at the same time", async () => {
    const manager = createManager();

    const tokens = await Promise.all([
      manager.getAccessToken(),
      manager.getAccessToken(),
      manager.getAccessToken(),
    ]);

    expect(new Set(tokens).size).toBe(1);
    expect(backend.count("admin/auth/login")).toBe(1);
  });

  it("refreshes the access token a minute before it expires, with the latest refresh token", async () => {
    const manager = createManager();
    const first = await manager.getAccessToken();

    advance(9 * 60_000 + 1_000); // 59 s left on a 10 min token
    const second = await manager.getAccessToken();
    advance(9 * 60_000 + 1_000);
    await manager.getAccessToken();

    expect(second).not.toBe(first);
    expect(
      backend.calls.filter((call) => call.path === "admin/auth/refresh").map((call) => call.body),
    ).toEqual([{ refreshToken: "refresh-1" }, { refreshToken: "refresh-2" }]);
    expect(backend.count("admin/auth/login")).toBe(1);
  });

  it("logs in again when the refresh fails and never sends that refresh token twice", async () => {
    const manager = createManager();
    await manager.getAccessToken();
    backend.once("admin/auth/refresh", () => {
      throw new ApiError("Sessão expirada.", {
        kind: "http",
        service: "admin",
        path: "admin/auth/refresh",
        status: 401,
      });
    });

    advance(10 * 60_000);
    await manager.getAccessToken();
    advance(10 * 60_000);
    await manager.getAccessToken();

    const refreshBodies = backend.calls
      .filter((call) => call.path === "admin/auth/refresh")
      .map((call) => call.body);
    expect(refreshBodies).toEqual([{ refreshToken: "refresh-1" }, { refreshToken: "refresh-2" }]);
    expect(backend.count("admin/auth/login")).toBe(2);
  });

  it("logs in again after invalidate, but ignores an outdated token", async () => {
    const manager = createManager();
    const first = await manager.getAccessToken();

    manager.invalidate(first);
    const second = await manager.getAccessToken();
    manager.invalidate(first);
    const third = await manager.getAccessToken();

    expect(second).not.toBe(first);
    expect(third).toBe(second);
    expect(backend.count("admin/auth/login")).toBe(2);
  });

  it("uses a later TOTP step on each login, waiting when the next one is out of range", async () => {
    const manager = createManager();

    for (let login = 0; login < 3; login += 1) {
      await manager.getAccessToken();
      manager.invalidate(await manager.getAccessToken());
    }

    const codes = backend.calls
      .filter((call) => call.path === "admin/auth/login/verify")
      .map((call) => (call.body as { code: string }).code);
    expect(codes).toEqual([
      totpCodeForStep(SECRET, 60_000_000),
      totpCodeForStep(SECRET, 60_000_001),
      totpCodeForStep(SECRET, 60_000_002),
    ]);
    // Step +2 is only accepted from step +1 on: wait the 20 s left in the current step
    expect(sleep).toHaveBeenCalledTimes(1);
    expect(sleep).toHaveBeenCalledWith(20_000);
  });

  it("retries once with the next step when the code was already used (e.g. after a restart)", async () => {
    backend.once("admin/auth/login/verify", () => {
      throw invalidCode();
    });
    const manager = createManager();

    await manager.getAccessToken();

    const codes = backend.calls
      .filter((call) => call.path === "admin/auth/login/verify")
      .map((call) => (call.body as { code: string }).code);
    expect(codes).toEqual([
      totpCodeForStep(SECRET, 60_000_000),
      totpCodeForStep(SECRET, 60_000_001),
    ]);
  });

  it("gives up after the second wrong code, so a bad secret cannot lock the account", async () => {
    backend.once("admin/auth/login/verify", () => {
      throw invalidCode();
    });
    backend.once("admin/auth/login/verify", () => {
      throw invalidCode();
    });
    const manager = createManager();

    await expect(manager.getAccessToken()).rejects.toMatchObject({
      code: "INVALID_ADMIN_SECOND_FACTOR_CODE",
    });
    expect(backend.count("admin/auth/login/verify")).toBe(2);
  });

  it("stops with a configuration error when the account has no TOTP set up", async () => {
    backend.once("admin/auth/login", () => ({
      challengeToken: "challenge",
      nextStep: "SETUP_SECOND_FACTOR",
      method: null,
    }));
    const manager = createManager();

    await expect(manager.getAccessToken()).rejects.toMatchObject({
      kind: "configuration",
      message: expect.stringContaining("CONSOLE_ADMIN_TOTP_SECRET"),
    });
    expect(backend.count("admin/auth/login/verify")).toBe(0);
  });

  it("lets the next call try again after a failed login", async () => {
    backend.once("admin/auth/login", () => {
      throw new ApiError("Não foi possível contactar a API admin.", {
        kind: "network",
        service: "admin",
        path: "admin/auth/login",
      });
    });
    const manager = createManager();

    await expect(manager.getAccessToken()).rejects.toMatchObject({ kind: "network" });
    await expect(manager.getAccessToken()).resolves.toEqual(expect.any(String));
  });
});

describe("readJwtExpiry", () => {
  it("reads exp in milliseconds", () => {
    const token = fakeJwt("x", 600);
    expect(readJwtExpiry(token)).toBe((Math.floor(Date.now() / 1000) + 600) * 1000);
  });

  it.each(["not-a-jwt", "a.%%%.c", `a.${Buffer.from('{"sub":"x"}').toString("base64url")}.c`])(
    "returns null for %s",
    (token) => {
      expect(readJwtExpiry(token)).toBeNull();
    },
  );
});
