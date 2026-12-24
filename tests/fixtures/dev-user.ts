import type { DevUser } from "@/features/users";

/** A test account as `findUsers` returns it (money already in cents). */
export function buildDevUser(overrides: Partial<DevUser> = {}): DevUser {
  return {
    id: "user-1",
    firstName: "Ana",
    lastName: "Lopes",
    email: "ana@teste.ao",
    phone: "+244923000111",
    role: "CUSTOMER",
    isVerified: true,
    createdAt: "2026-12-24T09:30:00.000Z",
    identityVerifications: [],
    wallet: null,
    driver: null,
    ...overrides,
  };
}
