import { formatDateTime } from "@/lib/utils";
import type { DevUser, DevUserDriver, DevUserVerification, UserSearchFilter } from "./types";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const USER_SEARCH_HINT =
  "Indica o telefone (pelo menos 6 dígitos), o email ou o ID do utilizador.";

/**
 * Turns what the team typed into the filter the backend accepts: a UUID is the user id, anything
 * with "@" an email, and 6 or more digits a phone (matched by its ending, so "923456789" finds
 * "+244923456789"). Anything else is refused before calling the API.
 */
export function parseUserSearch(term: string): UserSearchFilter | null {
  const value = term.trim();
  if (UUID_PATTERN.test(value)) return { userId: value.toLowerCase() };
  if (value.includes("@")) return value.length >= 3 ? { email: value.toLowerCase() } : null;
  const digits = value.replace(/[\s()+-]/g, "");
  if (/^\d{6,}$/.test(digits)) return { phone: digits };
  return null;
}

export function fullName(user: Pick<DevUser, "firstName" | "lastName">): string {
  return `${user.firstName} ${user.lastName}`.trim();
}

/** The backend lists verifications newest first; the KYC decisions act on the latest one. */
export function latestVerification(user: DevUser): DevUserVerification | null {
  return user.identityVerifications[0] ?? null;
}

/** Why a verification stopped: the rejection reason, or why it went to manual review. */
export function verificationNote(verification: DevUserVerification): string {
  if (verification.rejectionReason) return verification.rejectionReason;
  if (verification.requiresManualReview) {
    return verification.manualReviewReason ?? "Revisão manual pedida.";
  }
  return "—";
}

/** Last position the driver app sent: "-8.83830, 13.23440 (24/12/2026, 10:30)". */
export function driverPositionText(driver: Pick<DevUserDriver, "position">): string {
  if (!driver.position) return "A app ainda não enviou";
  const { lat, lng, updatedAt } = driver.position;
  const coordinates = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  return updatedAt ? `${coordinates} (${formatDateTime(updatedAt)})` : coordinates;
}

/** "Não", or the reason and the end of the suspension. */
export function driverSuspensionText(
  driver: Pick<DevUserDriver, "isSuspended" | "suspensionReason" | "suspendedUntil">,
): string {
  if (!driver.isSuspended) return "Não";
  const reason = driver.suspensionReason ?? "Sem motivo registado";
  return driver.suspendedUntil ? `${reason}, até ${formatDateTime(driver.suspendedUntil)}` : reason;
}
