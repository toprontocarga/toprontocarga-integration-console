import { LOGIN_BLOCK_MS } from "@/lib/auth/login-throttle";

/** Same message for an unknown user and a wrong password: it does not tell which users exist. */
export const LOGIN_REFUSED_MESSAGE = "Utilizador ou senha incorretos.";

export const LOGIN_BLOCKED_MESSAGE = `Demasiadas tentativas falhadas. Tenta de novo dentro de ${
  LOGIN_BLOCK_MS / 60_000
} minutos.`;
