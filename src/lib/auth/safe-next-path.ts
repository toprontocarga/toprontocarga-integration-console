import { ROUTES } from "@/constants/routes";

const LOCAL_ORIGIN = "http://console.local";
const MAX_LENGTH = 512;

/**
 * Where to go after the login: only a page of the console itself. Anything else (another site,
 * `//host`, backslashes, the login page or an API route) falls back to the overview.
 */
export function safeNextPath(value: unknown): string {
  if (typeof value !== "string" || value.length > MAX_LENGTH) return ROUTES.overview;
  if (!value.startsWith("/") || value.startsWith("//")) return ROUTES.overview;
  // Backslashes and control characters: browsers read `/\host` as another site
  if (/[\\\u0000-\u001f\u007f]/.test(value)) return ROUTES.overview;

  const url = new URL(value, LOCAL_ORIGIN);
  if (url.origin !== LOCAL_ORIGIN) return ROUTES.overview;
  if (url.pathname === ROUTES.login || url.pathname.startsWith("/api/")) return ROUTES.overview;
  return `${url.pathname}${url.search}${url.hash}`;
}
