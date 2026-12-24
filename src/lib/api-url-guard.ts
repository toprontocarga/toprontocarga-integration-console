/**
 * Guard against pointing the console at production. The console acts as a SUPER_ADMIN, so a
 * typo in an API URL must stop it from starting instead of approving real accounts.
 *
 * Only these hosts pass:
 * - local machine: `localhost`, loopback addresses and `host.docker.internal`;
 * - Docker Compose service names (no dot), such as `admin-api` on the hml droplet;
 * - homologation over HTTPS: `*.hml.toprontocarga.com`.
 */
const HML_DOMAIN_SUFFIX = ".hml.toprontocarga.com";
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "host.docker.internal"]);

export const API_URL_GUARD_MESSAGE =
  "Só são aceites URLs locais, nomes de serviço Docker ou *.hml.toprontocarga.com (HTTPS). " +
  "A consola nunca aponta para produção.";

export function isAllowedApiUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;

  const host = url.hostname.toLowerCase();
  if (LOCAL_HOSTS.has(host)) return true;
  if (!host.includes(".")) return true;
  return url.protocol === "https:" && host.endsWith(HML_DOMAIN_SUFFIX);
}
