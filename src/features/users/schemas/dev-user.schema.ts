import { z } from "zod";
import { decimalKwanzasToCents, kwanzasToCents } from "@/lib/validations/money";

const identityVerificationSchema = z.object({
  id: z.string(),
  documentTypeCode: z.string(),
  documentTypeName: z.string(),
  status: z.string(),
  hasSelfie: z.boolean(),
  requiresManualReview: z.boolean(),
  manualReviewReason: z.string().nullable(),
  rejectionReason: z.string().nullable(),
  expirationDate: z.string().nullable(),
  createdAt: z.string(),
});

const recentDepositSchema = z
  .object({
    id: z.string(),
    reference: z.string().nullable(),
    method: z.string(),
    amountAoa: kwanzasToCents,
    status: z.string(),
    expiresAt: z.string(),
    createdAt: z.string(),
  })
  .transform(({ amountAoa, ...deposit }) => ({ ...deposit, amountCents: amountAoa }));

const recentWithdrawalSchema = z
  .object({
    id: z.string(),
    amountAoa: kwanzasToCents,
    feeAoa: kwanzasToCents,
    destinationMethod: z.string(),
    status: z.string(),
    failureReason: z.string().nullable(),
    createdAt: z.string(),
  })
  .transform(({ amountAoa, feeAoa, ...withdrawal }) => ({
    ...withdrawal,
    amountCents: amountAoa,
    feeCents: feeAoa,
  }));

const walletSchema = z
  .object({
    id: z.string(),
    // The backend sends the domain value in lowercase ("active"); the console compares uppercase
    status: z.string().transform((status) => status.toUpperCase()),
    currency: z.string(),
    balance: decimalKwanzasToCents,
    heldBalance: decimalKwanzasToCents,
    availableBalance: decimalKwanzasToCents,
    recentDeposits: z.array(recentDepositSchema),
    recentWithdrawals: z.array(recentWithdrawalSchema),
  })
  .transform(({ balance, heldBalance, availableBalance, ...wallet }) => ({
    ...wallet,
    balanceCents: balance,
    heldCents: heldBalance,
    availableCents: availableBalance,
  }));

const driverSchema = z.object({
  id: z.string(),
  /** AVAILABLE, ON_DELIVERY or OFFLINE. */
  status: z.string(),
  isVerified: z.boolean(),
  rating: z.number(),
  lastOnlineAt: z.string().nullable(),
  /** Last position the driver app sent; null until it sends one. */
  position: z
    .object({ lat: z.number(), lng: z.number(), updatedAt: z.string().nullable() })
    .nullable(),
  isSuspended: z.boolean(),
  suspendedUntil: z.string().nullable(),
  suspensionReason: z.string().nullable(),
  vehicles: z.array(
    z.object({
      id: z.string(),
      plate: z.string(),
      vehicleTypeCode: z.string(),
      vehicleTypeName: z.string(),
      capacityKg: z.number(),
      verified: z.boolean(),
      createdAt: z.string(),
    }),
  ),
});

const companyMembershipSchema = z.object({
  companyId: z.string(),
  name: z.string(),
  nif: z.string(),
  permissionLevel: z.string(),
  memberStatus: z.string(),
  documents: z.array(
    z.object({ documentTypeCode: z.string(), status: z.string(), uploadedAt: z.string() }),
  ),
});

/** One account of `GET admin/dev/users` (dev tools, hml only), trimmed to what the console shows. */
export const devUserSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  role: z.enum(["CUSTOMER", "DRIVER", "COMPANY_MEMBER"]),
  isVerified: z.boolean(),
  /** Null while the sign-up OTP was never confirmed. */
  phoneVerifiedAt: z.string().nullable(),
  termsAcceptedAt: z.string().nullable(),
  createdAt: z.string(),
  identityVerifications: z.array(identityVerificationSchema),
  wallet: walletSchema.nullable(),
  driver: driverSchema.nullable(),
  companies: z.array(companyMembershipSchema),
});

export const devUserListSchema = z.array(devUserSchema);
