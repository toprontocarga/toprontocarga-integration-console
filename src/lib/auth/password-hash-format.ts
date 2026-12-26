/**
 * Format of a console password hash: `scrypt.<salt>.<key>`, both base64url (16-byte salt, 32-byte
 * key). No `$`, `:` or `,`, so a hash fits in `CONSOLE_USERS` and in a Docker Compose env file
 * without quoting. Kept apart from `password-hash.ts` (node:crypto) because env.ts uses it.
 */
export const PASSWORD_HASH_PATTERN = /^scrypt\.([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{43})$/;

export function isPasswordHash(value: string): boolean {
  return PASSWORD_HASH_PATTERN.test(value);
}
