import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { PASSWORD_HASH_PATTERN } from "@/lib/auth/password-hash-format";

// scrypt N=2^15, r=8, p=1: 32 MiB and tens of milliseconds per check. Enough with the login
// throttle, and small next to the container's memory limit. `scripts/hash-password.mjs` uses the
// same values: change both together (and the hash prefix, so old hashes stop matching).
const SCRYPT_OPTIONS = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 } as const;
const SALT_BYTES = 16;
const KEY_BYTES = 32;

/** Any well-formed hash: checking against it costs the same as against a real one. */
export const DECOY_PASSWORD_HASH = `scrypt.${"A".repeat(22)}.${"A".repeat(43)}`;

function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password.normalize("NFKC"), salt, KEY_BYTES, SCRYPT_OPTIONS, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

/** New hash of a password, with a random salt. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const key = await deriveKey(password, salt);
  return `scrypt.${salt.toString("base64url")}.${key.toString("base64url")}`;
}

/** Whether the password matches the hash, compared in constant time. A malformed hash never matches. */
export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  const match = PASSWORD_HASH_PATTERN.exec(passwordHash);
  if (!match?.[1] || !match[2]) return false;
  const expected = Buffer.from(match[2], "base64url");
  const actual = await deriveKey(password, Buffer.from(match[1], "base64url"));
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
