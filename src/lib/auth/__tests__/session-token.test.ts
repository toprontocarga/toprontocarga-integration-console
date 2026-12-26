// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createSessionToken, readSessionToken } from "../session-token";

const SECRET = "s".repeat(40);
const NOW = Date.UTC(2026, 11, 25, 20, 0, 0);
const HOUR = 60 * 60 * 1000;
const BACKEND = { username: "backend", passwordHash: `scrypt.${"a".repeat(22)}.${"b".repeat(43)}` };
const USERS = [BACKEND];

const token = (overrides: { expiresAt?: number; secret?: string } = {}) =>
  createSessionToken({
    user: BACKEND,
    expiresAt: overrides.expiresAt ?? NOW + 12 * HOUR,
    secret: overrides.secret ?? SECRET,
  });

describe("session tokens", () => {
  it("reads back the user and the expiry, to the second", () => {
    expect(readSessionToken(token(), { secret: SECRET, users: USERS, now: NOW })).toEqual({
      username: "backend",
      expiresAt: NOW + 12 * HOUR,
    });
  });

  it("refuses an expired token", () => {
    const expired = token({ expiresAt: NOW - 1000 });
    expect(readSessionToken(expired, { secret: SECRET, users: USERS, now: NOW })).toBeNull();
  });

  it("refuses a token signed with another secret or changed by hand", () => {
    const value = token();
    const [payload, signature] = value.split(".") as [string, string];
    const forged = Buffer.from(
      JSON.stringify({ v: 1, u: "backend", f: "x", e: NOW / 1000 + 9999 }),
    ).toString("base64url");

    expect(
      readSessionToken(token({ secret: "o".repeat(40) }), {
        secret: SECRET,
        users: USERS,
        now: NOW,
      }),
    ).toBeNull();
    expect(
      readSessionToken(`${forged}.${signature}`, { secret: SECRET, users: USERS, now: NOW }),
    ).toBeNull();
    expect(
      readSessionToken(`${payload}.${signature}x`, { secret: SECRET, users: USERS, now: NOW }),
    ).toBeNull();
  });

  it("refuses a user no longer listed, or whose password changed", () => {
    const context = { secret: SECRET, now: NOW };

    expect(readSessionToken(token(), { ...context, users: [] })).toBeNull();
    expect(
      readSessionToken(token(), {
        ...context,
        users: [
          { username: "backend", passwordHash: `scrypt.${"c".repeat(22)}.${"d".repeat(43)}` },
        ],
      }),
    ).toBeNull();
  });

  it("refuses garbage without throwing", () => {
    const context = { secret: SECRET, users: USERS, now: NOW };
    const signedGarbage = (segment: string) =>
      // A validly signed segment that is not a session payload
      `${segment}.${createSessionToken({ user: BACKEND, expiresAt: NOW, secret: SECRET }).split(".")[1]}`;

    expect(readSessionToken(undefined, context)).toBeNull();
    expect(readSessionToken("", context)).toBeNull();
    expect(readSessionToken("a.b.c", context)).toBeNull();
    expect(readSessionToken("x".repeat(2000), context)).toBeNull();
    expect(readSessionToken(signedGarbage("not-json"), context)).toBeNull();
  });
});
