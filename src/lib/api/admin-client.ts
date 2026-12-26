import "server-only";
import { env } from "@/lib/env";
import { isApiError } from "@/lib/api/errors";
import { apiRequest, type ApiRequestOptions, type ApiResponse } from "@/lib/api/http-client";
import { AdminSessionManager } from "@/lib/api/admin-session";
import { authorizeConsoleCall } from "@/lib/auth/console-session";

// One session per server process. Kept on globalThis so hot reload in `next dev` does not log in
// again on every change.
const globalForAdmin = globalThis as typeof globalThis & {
  consoleAdminSession?: AdminSessionManager;
};

function getAdminSession(): AdminSessionManager {
  globalForAdmin.consoleAdminSession ??= new AdminSessionManager({
    request: apiRequest,
    credentials: () => ({
      email: env.CONSOLE_ADMIN_EMAIL,
      password: env.CONSOLE_ADMIN_PASSWORD,
      totpSecret: env.CONSOLE_ADMIN_TOTP_SECRET,
    }),
    now: Date.now,
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  });
  return globalForAdmin.consoleAdminSession;
}

/**
 * Access token of the service admin, for the server's own WebSocket to the admin API (support in
 * real time). It never leaves the server: the browser gets the events, not the token.
 */
export function getAdminAccessToken(): Promise<string> {
  return getAdminSession().getAccessToken();
}

/** Drops a token the backend refused, so the next `getAdminAccessToken` starts a new session. */
export function invalidateAdminAccessToken(token: string): void {
  getAdminSession().invalidate(token);
}

export type AdminRequestOptions<T> = Omit<ApiRequestOptions<T>, "service" | "accessToken">;

/**
 * Calls the admin API as the console's service admin, only for someone logged in to the console.
 * If the backend has already ended the service admin's session (401), starts a new one and
 * repeats the call once; a 401 means the route never ran.
 */
export async function adminRequest<T>(options: AdminRequestOptions<T>): Promise<ApiResponse<T>> {
  await authorizeConsoleCall({ service: "admin", path: options.path, method: options.method });
  const session = getAdminSession();
  const accessToken = await session.getAccessToken();
  try {
    return await apiRequest({ ...options, service: "admin", accessToken });
  } catch (error) {
    if (!isApiError(error) || error.status !== 401) throw error;
    session.invalidate(accessToken);
    return apiRequest({
      ...options,
      service: "admin",
      accessToken: await session.getAccessToken(),
    });
  }
}
