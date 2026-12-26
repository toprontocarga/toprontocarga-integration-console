import "server-only";
import { cookies } from "next/headers";
import { env } from "@/lib/env";
import { ApiError } from "@/lib/api/errors";
import type { HttpMethod } from "@/lib/api/http-client";
import type { ApiService } from "@/lib/api/services";
import type { ConsoleUserCredential } from "@/lib/auth/console-users";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
  sessionCookieOptions,
} from "@/lib/auth/session-cookie";
import { createSessionToken, readSessionToken, type ConsoleUser } from "@/lib/auth/session-token";
import { logger } from "@/lib/logger";

export type { ConsoleUser } from "@/lib/auth/session-token";

export const SESSION_REQUIRED_MESSAGE = "A tua sessão na consola terminou. Entra de novo.";

/** The user logged in to the console in this request, or null. */
export async function getConsoleUser(): Promise<ConsoleUser | null> {
  const store = await cookies();
  return readSessionToken(store.get(SESSION_COOKIE_NAME)?.value, {
    secret: env.CONSOLE_SESSION_SECRET,
    users: env.CONSOLE_USERS,
    now: Date.now(),
  });
}

/**
 * Gate of every backend call (`adminRequest`, `personaRequest`): Server Actions and route
 * handlers are reachable without going through a page, so the session is checked here too, not
 * only in the proxy. Changes (any method but GET) go to the audit log with the console user.
 */
export async function authorizeConsoleCall(call: {
  service: ApiService;
  path: string;
  method?: HttpMethod;
}): Promise<ConsoleUser> {
  const user = await getConsoleUser();
  if (!user) {
    throw new ApiError(SESSION_REQUIRED_MESSAGE, {
      kind: "unauthenticated",
      service: call.service,
      path: call.path,
      status: 401,
      code: "CONSOLE_SESSION_REQUIRED",
    });
  }
  if (call.method && call.method !== "GET") {
    logger.audit("Console change sent to the backend", {
      consoleUser: user.username,
      service: call.service,
      method: call.method,
      path: call.path,
    });
  }
  return user;
}

/** Opens a session for the user: signed cookie valid for 12 h. */
export async function startConsoleSession(user: ConsoleUserCredential): Promise<void> {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const store = await cookies();
  store.set(
    SESSION_COOKIE_NAME,
    createSessionToken({ user, expiresAt, secret: env.CONSOLE_SESSION_SECRET }),
    sessionCookieOptions(expiresAt, env.NODE_ENV === "production"),
  );
}

export async function endConsoleSession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE_NAME);
}
