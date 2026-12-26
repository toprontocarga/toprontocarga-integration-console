import { ROUTES } from "@/constants/routes";
import { safeNextPath } from "@/lib/auth/safe-next-path";

/** Open without a session: the Docker healthcheck. */
const PUBLIC_PATHS: ReadonlySet<string> = new Set(["/api/health"]);

export interface AccessRequest {
  pathname: string;
  search: string;
  /** A Server Action call (POST with the `Next-Action` header). */
  isServerAction: boolean;
}

export type AccessDecision =
  | { kind: "allow" }
  | { kind: "redirect"; location: string }
  /** 401: API routes and Server Actions answer data, not a page to redirect to. */
  | { kind: "deny" };

/** Login page for a page asked without a session, remembering where to come back. */
export function loginPathFor(nextPath: string): string {
  return nextPath === ROUTES.overview
    ? ROUTES.login
    : `${ROUTES.login}?next=${encodeURIComponent(nextPath)}`;
}

/** What the proxy does with a request, given whether it carries a valid session. */
export function decideAccess(request: AccessRequest, authenticated: boolean): AccessDecision {
  const { pathname, search } = request;
  if (PUBLIC_PATHS.has(pathname)) return { kind: "allow" };

  if (pathname === ROUTES.login) {
    if (!authenticated) return { kind: "allow" };
    const next = new URLSearchParams(search).get("next");
    return { kind: "redirect", location: safeNextPath(next) };
  }

  if (authenticated) return { kind: "allow" };
  if (pathname.startsWith("/api/") || request.isServerAction) return { kind: "deny" };
  return { kind: "redirect", location: loginPathFor(`${pathname}${search}`) };
}
