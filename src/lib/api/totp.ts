import "server-only";
import { generateSync } from "otplib";

/** RFC 6238 as the backend uses it: HMAC-SHA1, 30 s steps, 6 digits, one step of tolerance. */
export const TOTP_PERIOD_SECONDS = 30;

export function totpStepAt(timeMs: number): number {
  return Math.floor(timeMs / 1000 / TOTP_PERIOD_SECONDS);
}

/** Start of a step, in milliseconds since the epoch. */
export function totpStepStartMs(step: number): number {
  return step * TOTP_PERIOD_SECONDS * 1000;
}

export function totpCodeForStep(secretBase32: string, step: number): string {
  return generateSync({ secret: secretBase32, epoch: step * TOTP_PERIOD_SECONDS });
}
