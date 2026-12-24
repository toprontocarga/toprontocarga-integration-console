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
    status: z.string(),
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
  status: z.string(),
  isVerified: z.boolean(),
  isSuspended: z.boolean(),
  suspensionReason: z.string().nullable(),
  vehicles: z.array(
    z.object({
      id: z.string(),
      plate: z.string(),
      vehicleTypeName: z.string(),
      verified: z.boolean(),
    }),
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
  createdAt: z.string(),
  identityVerifications: z.array(identityVerificationSchema),
  wallet: walletSchema.nullable(),
  driver: driverSchema.nullable(),
});

export const devUserListSchema = z.array(devUserSchema);
