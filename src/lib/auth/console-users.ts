import { z } from "zod";
import { isPasswordHash } from "@/lib/auth/password-hash-format";

/** A person or team allowed into the console. */
export interface ConsoleUserCredential {
  username: string;
  passwordHash: string;
}

const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{1,39}$/;

/**
 * Reads `CONSOLE_USERS`: `user:hash` pairs separated by commas, e.g.
 * `equipa-cliente:scrypt.…,backend:scrypt.…`. Usernames are lowercase; hashes come from
 * `pnpm hash-password`. Returns every problem found, so a bad value fails the boot clearly.
 */
export function parseConsoleUsers(raw: string): {
  users: ConsoleUserCredential[];
  errors: string[];
} {
  const users: ConsoleUserCredential[] = [];
  const errors: string[] = [];
  const entries = raw
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);

  for (const entry of entries) {
    const separator = entry.indexOf(":");
    const username = separator > 0 ? entry.slice(0, separator).trim() : "";
    const passwordHash = separator > 0 ? entry.slice(separator + 1).trim() : "";
    if (!USERNAME_PATTERN.test(username)) {
      errors.push(
        `Utilizador inválido em CONSOLE_USERS ("${username || entry.slice(0, 20)}"): usa minúsculas, números, ponto, hífen ou _ (2 a 40).`,
      );
    } else if (!isPasswordHash(passwordHash)) {
      errors.push(
        `Hash inválido para "${username}" em CONSOLE_USERS: gera-o com \`pnpm hash-password\`.`,
      );
    } else if (users.some((user) => user.username === username)) {
      errors.push(`O utilizador "${username}" aparece duas vezes em CONSOLE_USERS.`);
    } else {
      users.push({ username, passwordHash });
    }
  }

  if (entries.length === 0) errors.push("CONSOLE_USERS não tem nenhum utilizador.");
  return { users, errors };
}

/** `CONSOLE_USERS` for env.ts: the list of users, or a boot error naming what is wrong. */
export const consoleUsersSchema = z.string().transform((raw, context) => {
  const { users, errors } = parseConsoleUsers(raw);
  for (const message of errors) context.addIssue({ code: "custom", message });
  return users as readonly ConsoleUserCredential[];
});
