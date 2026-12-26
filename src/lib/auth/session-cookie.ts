export const SESSION_COOKIE_NAME = "console_session";

/** A session lasts 12 h from the last renewal. */
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

/** With less than this left, the next request renews it: whoever keeps working stays in. */
export const SESSION_RENEW_BELOW_MS = 6 * 60 * 60 * 1000;

/** Not readable by page scripts, never sent cross-site on a POST, HTTPS only outside local work. */
export function sessionCookieOptions(expiresAt: number, secure: boolean) {
  return {
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    path: "/",
    expires: new Date(expiresAt),
  };
}
