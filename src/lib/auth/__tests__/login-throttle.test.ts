import { describe, expect, it } from "vitest";
import {
  LOGIN_BLOCK_MS,
  LoginThrottle,
  MAX_FAILURES_PER_ACCOUNT,
  MAX_FAILURES_PER_ADDRESS,
  loginThrottle,
} from "../login-throttle";

function clock(start = 1_000_000) {
  let time = start;
  return {
    now: () => time,
    advance: (ms: number) => {
      time += ms;
    },
  };
}

const failTimes = (throttle: LoginThrottle, times: number, address: string, username: string) => {
  for (let i = 0; i < times; i += 1) throttle.registerFailure(address, username);
};

describe("LoginThrottle", () => {
  it("blocks a user on an address after 5 failures, for 15 minutes", () => {
    const time = clock();
    const throttle = new LoginThrottle(time.now);

    failTimes(throttle, MAX_FAILURES_PER_ACCOUNT - 1, "1.1.1.1", "backend");
    expect(throttle.isBlocked("1.1.1.1", "backend")).toBe(false);

    throttle.registerFailure("1.1.1.1", "backend");
    expect(throttle.isBlocked("1.1.1.1", "backend")).toBe(true);
    // Another user, or the same user elsewhere, is not affected
    expect(throttle.isBlocked("1.1.1.1", "equipa-cliente")).toBe(false);
    expect(throttle.isBlocked("2.2.2.2", "backend")).toBe(false);

    time.advance(LOGIN_BLOCK_MS);
    expect(throttle.isBlocked("1.1.1.1", "backend")).toBe(false);
  });

  it("blocks an address that tries many users", () => {
    const throttle = new LoginThrottle(clock().now);

    for (let i = 0; i < MAX_FAILURES_PER_ADDRESS; i += 1) {
      throttle.registerFailure("3.3.3.3", `user-${i}`);
    }

    expect(throttle.isBlocked("3.3.3.3", "backend")).toBe(true);
  });

  it("forgets failures older than the window and after a successful login", () => {
    const time = clock();
    const throttle = new LoginThrottle(time.now);

    failTimes(throttle, MAX_FAILURES_PER_ACCOUNT - 1, "1.1.1.1", "backend");
    time.advance(LOGIN_BLOCK_MS);
    throttle.registerFailure("1.1.1.1", "backend");
    expect(throttle.isBlocked("1.1.1.1", "backend")).toBe(false);

    failTimes(throttle, MAX_FAILURES_PER_ACCOUNT - 2, "1.1.1.1", "backend");
    throttle.reset("1.1.1.1", "backend");
    throttle.registerFailure("1.1.1.1", "backend");
    expect(throttle.isBlocked("1.1.1.1", "backend")).toBe(false);
  });

  it("drops stale entries when the map grows too large", () => {
    const time = clock();
    const throttle = new LoginThrottle(time.now);
    for (let i = 0; i < 5_001; i += 1) throttle.registerFailure(`10.0.${i >> 8}.${i & 255}`, "x");
    time.advance(LOGIN_BLOCK_MS);

    // The next failure prunes every entry whose window and block are over
    throttle.registerFailure("9.9.9.9", "x");
    const size = (throttle as unknown as { counts: Map<string, unknown> }).counts.size;
    expect(size).toBeLessThan(10);
  });

  it("keeps one throttle per process", () => {
    expect(loginThrottle()).toBe(loginThrottle());
  });
});
