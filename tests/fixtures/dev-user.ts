import type { DevUser, DevUserDriver, DevUserWallet } from "@/features/users";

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
    phoneVerifiedAt: "2026-12-24T09:30:00.000Z",
    termsAcceptedAt: "2026-12-24T09:30:00.000Z",
    createdAt: "2026-12-24T09:30:00.000Z",
    identityVerifications: [],
    wallet: null,
    driver: null,
    companies: [],
    ...overrides,
  };
}

/** An active wallet with no money and no history. */
export function buildWallet(overrides: Partial<DevUserWallet> = {}): DevUserWallet {
  return {
    id: "wallet-1",
    status: "ACTIVE",
    currency: "AOA",
    balanceCents: 0,
    heldCents: 0,
    availableCents: 0,
    recentDeposits: [],
    recentWithdrawals: [],
    ...overrides,
  };
}

/** A driver profile that can go online: verified, not suspended, with a verified vehicle. */
export function buildDriver(overrides: Partial<DevUserDriver> = {}): DevUserDriver {
  return {
    id: "driver-1",
    status: "OFFLINE",
    isVerified: true,
    rating: 4.8,
    lastOnlineAt: null,
    position: { lat: -8.8383, lng: 13.2344, updatedAt: "2026-12-24T09:30:00.000Z" },
    isSuspended: false,
    suspendedUntil: null,
    suspensionReason: null,
    vehicles: [
      {
        id: "vehicle-1",
        plate: "LD-12-34-AB",
        vehicleTypeCode: "carrinha",
        vehicleTypeName: "Carrinha",
        capacityKg: 1500,
        verified: true,
        createdAt: "2026-12-24T09:30:00.000Z",
      },
    ],
    ...overrides,
  };
}
