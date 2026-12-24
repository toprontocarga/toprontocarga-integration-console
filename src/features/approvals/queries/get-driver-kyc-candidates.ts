import "server-only";
import { findUsers, type DevUser, type UserSearchResult } from "@/features/users";
import { adminRequest } from "@/lib/api/admin-client";
import { getErrorMessage } from "@/lib/api/errors";
import { identityUniquenessSchema } from "../schemas/queues.schema";
import type { DriverKycCandidate } from "../types";

async function withUniqueness(user: DevUser): Promise<DriverKycCandidate> {
  try {
    const { data } = await adminRequest({
      path: `admin/drivers/${encodeURIComponent(user.id)}/kyc/uniqueness`,
      schema: identityUniquenessSchema,
    });
    return { user, uniqueness: { status: "ok", value: data } };
  } catch (error) {
    return { user, uniqueness: { status: "error", message: getErrorMessage(error) } };
  }
}

export interface DriverKycSearch {
  search: UserSearchResult;
  candidates: DriverKycCandidate[];
}

/**
 * The backend cannot list drivers awaiting KYC, so the team finds its own driver by phone, email or
 * id. Each driver found comes with the ID card check that decides how it can be approved.
 */
export async function getDriverKycCandidates(term: string | undefined): Promise<DriverKycSearch> {
  const search = await findUsers(term);
  if (search.status !== "ok") return { search, candidates: [] };
  const drivers = search.users.filter((user) => user.role === "DRIVER");
  return { search, candidates: await Promise.all(drivers.map(withUniqueness)) };
}
