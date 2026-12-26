/**
 * Address of whoever made the request. In hml the Caddy in front sets `X-Forwarded-For` to the
 * real client (it does not trust the value sent by the client), so the first entry is reliable.
 * Without a proxy (local work) there is no header.
 */
export function clientAddress(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "local";
}
