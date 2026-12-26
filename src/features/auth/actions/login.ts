"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { validationFailure } from "@/lib/actions/action-result";
import { clientAddress } from "@/lib/auth/client-address";
import { startConsoleSession } from "@/lib/auth/console-session";
import { loginThrottle } from "@/lib/auth/login-throttle";
import { DECOY_PASSWORD_HASH, verifyPassword } from "@/lib/auth/password-hash";
import { safeNextPath } from "@/lib/auth/safe-next-path";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { LOGIN_BLOCKED_MESSAGE, LOGIN_REFUSED_MESSAGE } from "../constants";
import { loginFormSchema } from "../schemas/login.schema";
import type { LoginFormState } from "../types";

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/**
 * Logs in with one of the `CONSOLE_USERS` and goes back to the page asked for. An unknown user
 * costs the same check as a wrong password, and repeated failures block that user (and, past a
 * higher limit, the address) for 15 minutes.
 */
export async function login(
  _previous: LoginFormState,
  formData: FormData,
): Promise<LoginFormState> {
  const typedUsername = text(formData, "username").trim().toLowerCase();
  const form = loginFormSchema.safeParse({
    username: text(formData, "username"),
    password: text(formData, "password"),
    next: text(formData, "next") || undefined,
  });
  if (!form.success) return { ...validationFailure(form.error), username: typedUsername };

  const { username, password, next } = form.data;
  const address = clientAddress(await headers());
  const throttle = loginThrottle();
  if (throttle.isBlocked(address, username)) {
    logger.warn("Console login blocked after repeated failures", { username, address });
    return { error: { general: [LOGIN_BLOCKED_MESSAGE] }, username };
  }

  const credential = env.CONSOLE_USERS.find((user) => user.username === username);
  const valid = await verifyPassword(password, credential?.passwordHash ?? DECOY_PASSWORD_HASH);
  if (!credential || !valid) {
    throttle.registerFailure(address, username);
    logger.warn("Console login refused", { username, address });
    return { error: { general: [LOGIN_REFUSED_MESSAGE] }, username };
  }

  throttle.reset(address, username);
  await startConsoleSession(credential);
  logger.audit("Console login", { consoleUser: username, address });
  // Outside any try/catch: redirect() works by throwing
  redirect(safeNextPath(next));
}
