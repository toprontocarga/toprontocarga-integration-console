import "server-only";
import { z } from "zod";
import { readJwtExpiry } from "@/lib/api/admin-session";
import type { ApiService } from "@/lib/api/services";

/** Renew a persona's access token this long before it expires. */
const ACCESS_TOKEN_MARGIN_MS = 60_000;
/** Used when the token carries no readable `exp`: renew soon rather than fail mid-request. */
const FALLBACK_ACCESS_TOKEN_TTL_MS = 5 * 60_000;

/** `POST admin/dev/personas/:userId/tokens`: the persona's tokens and the API they open. */
export const personaTokensSchema = z.object({
  userId: z.string(),
  role: z.enum(["CUSTOMER", "DRIVER"]),
  api: z.enum(["customer-api", "driver-api"]),
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
});

export type PersonaTokens = z.infer<typeof personaTokensSchema>;

/** The API a persona acts on and the token to send there. */
export interface PersonaAccess {
  service: Extract<ApiService, "customer" | "driver">;
  accessToken: string;
}

export interface PersonaSessionDeps {
  /** Asks the admin API for new tokens of the persona. */
  issue: (personaId: string) => Promise<PersonaTokens>;
  now: () => number;
}

interface PersonaSession {
  access: PersonaAccess;
  expiresAt: number;
}

/**
 * Tokens of the test personas, kept in the server's memory only: the browser never sees them.
 * Each persona gets new tokens from the admin API when it has none or they are about to expire.
 * There is no refresh: issuing again is how the console renews (on the driver it also ends the
 * previous session, which only the console uses). Concurrent requests share one issue.
 */
export class PersonaSessionManager {
  private readonly sessions = new Map<string, PersonaSession>();
  private readonly pending = new Map<string, Promise<PersonaSession>>();

  constructor(private readonly deps: PersonaSessionDeps) {}

  async getAccess(personaId: string): Promise<PersonaAccess> {
    const session = this.sessions.get(personaId);
    if (session && session.expiresAt - ACCESS_TOKEN_MARGIN_MS > this.deps.now()) {
      return session.access;
    }
    let issuing = this.pending.get(personaId);
    if (!issuing) {
      issuing = this.start(personaId).finally(() => this.pending.delete(personaId));
      this.pending.set(personaId, issuing);
    }
    return (await issuing).access;
  }

  /** Forgets the token the backend refused, unless a newer one already took its place. */
  invalidate(personaId: string, accessToken: string): void {
    if (this.sessions.get(personaId)?.access.accessToken === accessToken) {
      this.sessions.delete(personaId);
    }
  }

  private async start(personaId: string): Promise<PersonaSession> {
    const tokens = await this.deps.issue(personaId);
    const session: PersonaSession = {
      access: {
        service: tokens.api === "driver-api" ? "driver" : "customer",
        accessToken: tokens.accessToken,
      },
      expiresAt:
        readJwtExpiry(tokens.accessToken) ?? this.deps.now() + FALLBACK_ACCESS_TOKEN_TTL_MS,
    };
    this.sessions.set(personaId, session);
    return session;
  }
}
