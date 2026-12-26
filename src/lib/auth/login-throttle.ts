/** Failed logins allowed for one user from one address before it is blocked. */
export const MAX_FAILURES_PER_ACCOUNT = 5;
/** Failed logins allowed from one address, whatever the user, before it is blocked. */
export const MAX_FAILURES_PER_ADDRESS = 20;
/** How long a block lasts, and the window the failures are counted in. */
export const LOGIN_BLOCK_MS = 15 * 60 * 1000;

const MAX_ENTRIES = 10_000;

interface FailureCount {
  failures: number;
  windowStartedAt: number;
  blockedUntil: number;
}

/**
 * Counts failed logins in memory (the console runs as one container). A restart clears the
 * counts, which only gives an attacker a fresh 5 tries.
 */
export class LoginThrottle {
  private readonly counts = new Map<string, FailureCount>();

  constructor(private readonly now: () => number = Date.now) {}

  isBlocked(address: string, username: string): boolean {
    const time = this.now();
    return [accountKey(address, username), addressKey(address)].some(
      (key) => (this.counts.get(key)?.blockedUntil ?? 0) > time,
    );
  }

  registerFailure(address: string, username: string): void {
    this.count(accountKey(address, username), MAX_FAILURES_PER_ACCOUNT);
    this.count(addressKey(address), MAX_FAILURES_PER_ADDRESS);
  }

  /** After a successful login: that user starts again from zero on that address. */
  reset(address: string, username: string): void {
    this.counts.delete(accountKey(address, username));
  }

  private count(key: string, limit: number): void {
    const time = this.now();
    const current = this.counts.get(key);
    const entry =
      current && time - current.windowStartedAt < LOGIN_BLOCK_MS
        ? current
        : { failures: 0, windowStartedAt: time, blockedUntil: 0 };
    entry.failures += 1;
    if (entry.failures >= limit) entry.blockedUntil = time + LOGIN_BLOCK_MS;
    this.counts.set(key, entry);
    if (this.counts.size > MAX_ENTRIES) this.prune(time);
  }

  private prune(time: number): void {
    for (const [key, entry] of this.counts) {
      if (entry.blockedUntil <= time && time - entry.windowStartedAt >= LOGIN_BLOCK_MS) {
        this.counts.delete(key);
      }
    }
  }
}

function accountKey(address: string, username: string): string {
  return `${address}|${username}`;
}

function addressKey(address: string): string {
  return address;
}

// One throttle per server process, kept across hot reloads in `next dev`
const globalForThrottle = globalThis as typeof globalThis & {
  consoleLoginThrottle?: LoginThrottle;
};

export function loginThrottle(): LoginThrottle {
  globalForThrottle.consoleLoginThrottle ??= new LoginThrottle();
  return globalForThrottle.consoleLoginThrottle;
}
