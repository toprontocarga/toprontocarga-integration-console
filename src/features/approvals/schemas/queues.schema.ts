import { z } from "zod";
import { kwanzasToCents } from "@/lib/validations/money";

// Response shapes of the admin approval routes, trimmed to what the console shows. Statuses stay
// strings: a new backend value must not break a whole queue.

/** `GET admin/customers/kyc/pending`: verifications IN_REVIEW with a selfie, oldest first. */
export const pendingCustomerKycSchema = z.object({
  verificationId: z.string(),
  userId: z.string(),
  customerName: z.string(),
  documentTypeCode: z.string(),
  documentNumber: z.string().nullable(),
  frontPhotoUrl: z.string(),
  backPhotoUrl: z.string().nullable(),
  selfieUrl: z.string(),
  submittedAt: z.string(),
});

/** `GET admin/drivers/vehicles/pending-verification`: vehicles not yet verified, oldest change first. */
export const pendingVehicleSchema = z.object({
  id: z.string(),
  /** `drivers.id`, not the driver's user id. */
  driverId: z.string(),
  plate: z.string(),
  capacityKg: z.number(),
  brand: z.string().nullable(),
  model: z.string().nullable(),
  color: z.string().nullable(),
  year: z.number().nullable(),
  photoUrls: z.array(z.string()),
  updatedAt: z.string(),
});

/** `GET admin/companies/pending`: companies with at least one PENDING document, newest first. */
export const pendingCompanySchema = z.object({
  company: z.object({
    id: z.string(),
    nif: z.string(),
    name: z.string(),
    businessType: z.string().nullable(),
    location: z.string().nullable(),
    createdAt: z.string(),
  }),
  members: z.array(
    z.object({
      id: z.string(),
      userId: z.string(),
      jobTitle: z.string().nullable(),
      permissionLevel: z.string(),
      status: z.string(),
    }),
  ),
  documents: z.array(
    z.object({
      id: z.string(),
      fileUrl: z.string(),
      status: z.string(),
      uploadedAt: z.string(),
    }),
  ),
});

/** Withdrawal as every `admin/payments/withdrawals` route returns it (amounts in whole kwanzas). */
export const withdrawalSchema = z
  .object({
    id: z.string(),
    amountAoa: kwanzasToCents,
    feeAoa: kwanzasToCents,
    totalDebitAoa: kwanzasToCents,
    destination: z.object({
      method: z.string(),
      /** Already masked by the backend. */
      account: z.string(),
      holderName: z.string(),
    }),
    status: z.string(),
    failureReason: z.string().nullable(),
    estimatedArrivalAt: z.string().nullable(),
    createdAt: z.string(),
  })
  .transform(({ amountAoa, feeAoa, totalDebitAoa, ...withdrawal }) => ({
    ...withdrawal,
    amountCents: amountAoa,
    feeCents: feeAoa,
    totalDebitCents: totalDebitAoa,
  }));

/** `GET admin/drivers/documents/manual-review`: driver documents flagged at upload or face check. */
export const flaggedDriverDocumentSchema = z.object({
  id: z.string(),
  userId: z.string(),
  documentNumber: z.string().nullable(),
  status: z.string(),
  manualReviewReason: z.string().nullable(),
  frontPhotoUrl: z.string(),
  backPhotoUrl: z.string().nullable(),
  selfieUrl: z.string().nullable(),
  createdAt: z.string(),
});

/** `GET admin/drivers/:driverUserId/kyc/uniqueness`. */
export const identityUniquenessSchema = z.object({
  documentNumber: z.string().nullable(),
  isDuplicate: z.boolean(),
  conflictingAccounts: z.array(
    z.object({
      userId: z.string(),
      status: z.string(),
      accountDeleted: z.boolean(),
    }),
  ),
});
