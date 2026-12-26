#!/usr/bin/env node
// Hash of a console user's password, for CONSOLE_USERS (`user:hash`, comma separated).
// The password comes on stdin, so it stays out of the shell history:
//   read -rs PASSWORD && printf '%s' "$PASSWORD" | pnpm --silent hash-password; unset PASSWORD
// Same scrypt values as src/lib/auth/password-hash.ts: change both together.
import { randomBytes, scrypt } from "node:crypto";

const SCRYPT_OPTIONS = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  // A single trailing newline comes from `echo` or the terminal, not from the password
  return Buffer.concat(chunks)
    .toString("utf8")
    .replace(/\r?\n$/, "");
}

const password = await readStdin();
if (password.length === 0) {
  process.stderr.write(
    "Sem senha no stdin. Ex.: printf '%s' \"$PASSWORD\" | pnpm --silent hash-password\n",
  );
  process.exit(1);
}

const salt = randomBytes(16);
const key = await new Promise((resolve, reject) => {
  scrypt(password.normalize("NFKC"), salt, 32, SCRYPT_OPTIONS, (error, derived) =>
    error ? reject(error) : resolve(derived),
  );
});
process.stdout.write(`scrypt.${salt.toString("base64url")}.${key.toString("base64url")}\n`);
