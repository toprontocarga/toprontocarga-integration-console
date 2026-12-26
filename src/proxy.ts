import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/lib/env";
import { decideAccess } from "@/lib/auth/access-policy";
import {
  SESSION_COOKIE_NAME,
  SESSION_RENEW_BELOW_MS,
  SESSION_TTL_MS,
  sessionCookieOptions,
} from "@/lib/auth/session-cookie";
import { createSessionToken, readSessionToken } from "@/lib/auth/session-token";

const SESSION_REQUIRED = { message: "A tua sessão na consola terminou. Entra de novo." };

/**
 * First gate of the console (Next.js Proxy, Node.js runtime): pages without a session go to the
 * login, API routes and Server Actions answer 401. It is not the only gate: the console layout and
 * every backend call check the session again (see `lib/auth/console-session.ts`).
 */
export function proxy(request: NextRequest) {
  const now = Date.now();
  const user = readSessionToken(request.cookies.get(SESSION_COOKIE_NAME)?.value, {
    secret: env.CONSOLE_SESSION_SECRET,
    users: env.CONSOLE_USERS,
    now,
  });

  const decision = decideAccess(
    {
      pathname: request.nextUrl.pathname,
      search: request.nextUrl.search,
      isServerAction: request.headers.has("next-action"),
    },
    user !== null,
  );

  if (decision.kind === "deny") {
    return NextResponse.json(SESSION_REQUIRED, {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    });
  }
  if (decision.kind === "redirect") {
    return NextResponse.redirect(new URL(decision.location, request.url));
  }

  const response = NextResponse.next();
  const credential = user && env.CONSOLE_USERS.find((item) => item.username === user.username);
  // Whoever keeps working stays in: past half its life, the session gets 12 h again
  if (credential && user.expiresAt - now < SESSION_RENEW_BELOW_MS) {
    const expiresAt = now + SESSION_TTL_MS;
    response.cookies.set(
      SESSION_COOKIE_NAME,
      createSessionToken({ user: credential, expiresAt, secret: env.CONSOLE_SESSION_SECRET }),
      sessionCookieOptions(expiresAt, env.NODE_ENV === "production"),
    );
  }
  return response;
}

export const config = {
  // Everything but the build's static files and the images in public/ (the login page shows the
  // logo). /api/health stays open in `decideAccess`, for the Docker healthcheck.
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico|favicon\\.svg|icon\\.svg|icons/|img/).*)"],
};
