// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { PersonaSessionManager, type PersonaTokens } from "../persona-session";

const PERSONA = "0f1e2d3c-0000-4000-8000-000000000051";
const START = Date.parse("2026-12-25T10:00:00.000Z");

function jwt(expiresAtMs: number | null, tag: string): string {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const payload = expiresAtMs === null ? { tag } : { tag, exp: Math.floor(expiresAtMs / 1000) };
  return `${encode({ alg: "none" })}.${encode(payload)}.signature`;
}

function setup(options: { ttlMs?: number | null; api?: PersonaTokens["api"] } = {}) {
  let clock = START;
  let issued = 0;
  const issue = vi.fn(async (userId: string): Promise<PersonaTokens> => {
    issued += 1;
    const ttl = options.ttlMs === undefined ? 10 * 60_000 : options.ttlMs;
    return {
      userId,
      role: options.api === "customer-api" ? "CUSTOMER" : "DRIVER",
      api: options.api ?? "driver-api",
      accessToken: jwt(ttl === null ? null : clock + ttl, `access-${issued}`),
      refreshToken: `refresh-${issued}`,
    };
  });
  const manager = new PersonaSessionManager({ issue, now: () => clock });
  return {
    manager,
    issue,
    advance: (ms: number) => {
      clock += ms;
    },
  };
}

describe("PersonaSessionManager", () => {
  it("issues tokens once and reuses them while they are valid", async () => {
    const { manager, issue, advance } = setup();

    const first = await manager.getAccess(PERSONA);
    advance(8 * 60_000);
    const second = await manager.getAccess(PERSONA);

    expect(first).toEqual({ service: "driver", accessToken: expect.any(String) });
    expect(second).toBe(first);
    expect(issue).toHaveBeenCalledTimes(1);
    expect(issue).toHaveBeenCalledWith(PERSONA);
  });

  it("issues again a minute before the token expires", async () => {
    const { manager, issue, advance } = setup();

    const first = await manager.getAccess(PERSONA);
    advance(9 * 60_000 + 1);
    const renewed = await manager.getAccess(PERSONA);

    expect(issue).toHaveBeenCalledTimes(2);
    expect(renewed.accessToken).not.toBe(first.accessToken);
  });

  it("maps the customer API to the customer service", async () => {
    const { manager } = setup({ api: "customer-api" });

    await expect(manager.getAccess(PERSONA)).resolves.toMatchObject({ service: "customer" });
  });

  it("renews after five minutes when the token has no readable expiry", async () => {
    const { manager, issue, advance } = setup({ ttlMs: null });

    await manager.getAccess(PERSONA);
    advance(3 * 60_000);
    await manager.getAccess(PERSONA);
    advance(60_001);
    await manager.getAccess(PERSONA);

    expect(issue).toHaveBeenCalledTimes(2);
  });

  it("shares one issue between concurrent requests", async () => {
    const { manager, issue } = setup();

    const [a, b, c] = await Promise.all([
      manager.getAccess(PERSONA),
      manager.getAccess(PERSONA),
      manager.getAccess(PERSONA),
    ]);

    expect(issue).toHaveBeenCalledTimes(1);
    expect(b).toBe(a);
    expect(c).toBe(a);
  });

  it("forgets a refused token but keeps a newer one", async () => {
    const { manager, issue } = setup();

    const refused = await manager.getAccess(PERSONA);
    manager.invalidate(PERSONA, refused.accessToken);
    const fresh = await manager.getAccess(PERSONA);
    manager.invalidate(PERSONA, refused.accessToken);
    const again = await manager.getAccess(PERSONA);

    expect(issue).toHaveBeenCalledTimes(2);
    expect(fresh.accessToken).not.toBe(refused.accessToken);
    expect(again).toBe(fresh);
  });

  it("lets a failed issue fail the request and tries again next time", async () => {
    const { manager, issue } = setup();
    issue.mockRejectedValueOnce(new Error("Esta conta não é uma persona de teste da consola."));

    await expect(manager.getAccess(PERSONA)).rejects.toThrow("não é uma persona");
    await expect(manager.getAccess(PERSONA)).resolves.toMatchObject({ service: "driver" });
    expect(issue).toHaveBeenCalledTimes(2);
  });
});
