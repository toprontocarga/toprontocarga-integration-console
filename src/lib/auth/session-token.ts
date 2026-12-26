import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { ConsoleUserCredential } from "@/lib/auth/console-users";

/** Who is in the console and until when (epoch ms). */
export interface ConsoleUser {
  username: string;
  expiresAt: number;
}

const MAX_TOKEN_LENGTH = 1024;

const payloadSchema = z.object({
  v: z.literal(1),
  u: z.string(),
  // Fingerprint of the password hash: a new password ends the sessions opened with the old one
  f: z.string(),
  // Expiry in epoch seconds
  e: z.number().int(),
});

function sign(segment: string, secret: string): string {
  return createHmac("sha256", secret).update(segment).digest("base64url");
}

export function passwordFingerprint(passwordHash: string): string {
  return createHash("sha256").update(passwordHash).digest("base64url").slice(0, 16);
}

function decodePayload(segment: string): unknown {
  try {
    return JSON.parse(Buffer.from(segment, "base64url").toString("utf8"));
  } catch {
    // Not JSON: a forged or truncated cookie, refused like any other invalid token
    return null;
  }
}

/** Session cookie value: `<payload>.<HMAC-SHA256>`, both base64url. */
export function createSessionToken(input: {
  user: ConsoleUserCredential;
  expiresAt: number;
  secret: string;
}): string {
  const payload: z.infer<typeof payloadSchema> = {
    v: 1,
    u: input.user.username,
    f: passwordFingerprint(input.user.passwordHash),
    e: Math.floor(input.expiresAt / 1000),
  };
  const segment = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${segment}.${sign(segment, input.secret)}`;
}

/**
 * The user of a session cookie, or null when the token is forged, expired, of a user no longer in
 * `CONSOLE_USERS`, or signed before that user's password changed.
 */
export function readSessionToken(
  token: string | undefined,
  context: { secret: string; users: readonly ConsoleUserCredential[]; now: number },
): ConsoleUser | null {
  if (!token || token.length > MAX_TOKEN_LENGTH) return null;
  const [segment, signature, ...rest] = token.split(".");
  if (!segment || !signature || rest.length > 0) return null;

  const expected = Buffer.from(sign(segment, context.secret));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;

  const payload = payloadSchema.safeParse(decodePayload(segment));
  if (!payload.success) return null;
  const { u: username, f: fingerprint, e: expiresAtSeconds } = payload.data;
  const expiresAt = expiresAtSeconds * 1000;
  if (expiresAt <= context.now) return null;

  const user = context.users.find((candidate) => candidate.username === username);
  if (!user || passwordFingerprint(user.passwordHash) !== fingerprint) return null;
  return { username, expiresAt };
}
