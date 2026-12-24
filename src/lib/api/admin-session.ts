import "server-only";
import { logger } from "@/lib/logger";
import { ApiError, isApiError } from "@/lib/api/errors";
import type { apiRequest } from "@/lib/api/http-client";
import {
  adminLoginChallengeSchema,
  adminRefreshSchema,
  adminSessionSchema,
} from "@/lib/api/admin-auth.schema";
import { totpCodeForStep, totpStepAt, totpStepStartMs } from "@/lib/api/totp";

/** Renew the access token (10 min on the backend) this long before it expires. */
const ACCESS_TOKEN_MARGIN_MS = 60_000;
/** Used when the token carries no readable `exp`: renew soon rather than fail mid-request. */
const FALLBACK_ACCESS_TOKEN_TTL_MS = 5 * 60_000;
/** Error of the backend for a wrong or already used second-factor code. */
const INVALID_CODE_ERROR = "INVALID_ADMIN_SECOND_FACTOR_CODE";

export interface AdminCredentials {
  email: string;
  password: string;
  totpSecret: string;
}

export interface AdminSessionDeps {
  request: typeof apiRequest;
  credentials: () => AdminCredentials;
  now: () => number;
  sleep: (ms: number) => Promise<void>;
}

interface AdminSession {
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: number;
}

/** `exp` of a JWT in milliseconds, or `null` if it cannot be read. The signature is not checked. */
export function readJwtExpiry(token: string): number | null {
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    const { exp } = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      exp?: unknown;
    };
    return typeof exp === "number" ? exp * 1000 : null;
  } catch {
    return null;
  }
}

/**
 * Session of the console's service admin (SUPER_ADMIN with TOTP). It logs in by itself, computing
 * the TOTP code from the secret in the env, refreshes the access token before it expires and logs
 * in again when the backend ends the session (30 min idle, logout, revocation).
 *
 * Backend rules it has to respect:
 * - a refresh token used twice revokes every session of the account, so one renewal runs at a
 *   time and a refresh token that failed is never sent again;
 * - a TOTP code is single-use, so each login uses a later step than the previous one.
 */
export class AdminSessionManager {
  private session: AdminSession | null = null;
  private renewal: Promise<AdminSession> | null = null;
  private lastTotpStep = Number.NEGATIVE_INFINITY;

  constructor(private readonly deps: AdminSessionDeps) {}

  /** A valid access token, logging in or refreshing first when needed. */
  async getAccessToken(): Promise<string> {
    const session = this.session;
    if (session && session.accessExpiresAt - this.deps.now() > ACCESS_TOKEN_MARGIN_MS) {
      return session.accessToken;
    }
    return (await this.renew()).accessToken;
  }

  /**
   * Forgets the session the backend rejected (401), so the next call logs in again. Ignored if a
   * newer session already replaced it.
   */
  invalidate(accessToken: string): void {
    if (this.session?.accessToken === accessToken) this.session = null;
  }

  private renew(): Promise<AdminSession> {
    this.renewal ??= this.refreshOrLogin()
      .then((session) => {
        this.session = session;
        return session;
      })
      .finally(() => {
        this.renewal = null;
      });
    return this.renewal;
  }

  private async refreshOrLogin(): Promise<AdminSession> {
    const current = this.session;
    if (current) {
      // Whatever happens next, this refresh token is not sent twice
      this.session = null;
      try {
        return await this.refresh(current);
      } catch (error) {
        logger.warn("Service admin refresh failed, logging in again", {
          code: isApiError(error) ? error.code : undefined,
        });
      }
    }
    return this.login();
  }

  private async refresh(current: AdminSession): Promise<AdminSession> {
    const { data } = await this.deps.request({
      service: "admin",
      path: "admin/auth/refresh",
      method: "POST",
      body: { refreshToken: current.refreshToken },
      schema: adminRefreshSchema,
    });
    return this.toSession(data.accessToken, data.refreshToken);
  }

  private async login(): Promise<AdminSession> {
    const { email, password, totpSecret } = this.deps.credentials();
    const { data: challenge } = await this.deps.request({
      service: "admin",
      path: "admin/auth/login",
      method: "POST",
      body: { email, password },
      schema: adminLoginChallengeSchema,
    });

    if (challenge.nextStep !== "VERIFY_SECOND_FACTOR" || challenge.method !== "TOTP") {
      throw new ApiError(
        "A conta admin de serviço não tem o 2FA por app autenticador (TOTP) configurado. " +
          "Faz o primeiro login, configura o TOTP e põe o segredo em CONSOLE_ADMIN_TOTP_SECRET.",
        { kind: "configuration", service: "admin", path: "admin/auth/login" },
      );
    }

    // After a restart the current step may already be spent: one retry with the next step
    for (let attempt = 1; ; attempt += 1) {
      const step = await this.nextTotpStep();
      try {
        const { data } = await this.deps.request({
          service: "admin",
          path: "admin/auth/login/verify",
          method: "POST",
          body: {
            challengeToken: challenge.challengeToken,
            code: totpCodeForStep(totpSecret, step),
          },
          schema: adminSessionSchema,
        });
        logger.info("Service admin session started", { adminId: data.user.id });
        return this.toSession(data.tokens.accessToken, data.tokens.refreshToken);
      } catch (error) {
        if (attempt === 1 && isApiError(error) && error.code === INVALID_CODE_ERROR) continue;
        throw error;
      }
    }
  }

  /**
   * A step never used by this process: the current one, or the next if it was already used. The
   * backend accepts one step either side of its clock; further ahead, wait until it is in range.
   */
  private async nextTotpStep(): Promise<number> {
    const now = this.deps.now();
    const current = totpStepAt(now);
    const step = Math.max(current, this.lastTotpStep + 1);
    if (step > current + 1) await this.deps.sleep(totpStepStartMs(step - 1) - now);
    this.lastTotpStep = step;
    return step;
  }

  private toSession(accessToken: string, refreshToken: string): AdminSession {
    const accessExpiresAt =
      readJwtExpiry(accessToken) ?? this.deps.now() + FALLBACK_ACCESS_TOKEN_TTL_MS;
    return { accessToken, refreshToken, accessExpiresAt };
  }
}
