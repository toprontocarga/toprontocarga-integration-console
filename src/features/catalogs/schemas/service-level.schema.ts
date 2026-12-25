import { z } from "zod";
import { kwanzasToCents } from "@/lib/validations/money";

/**
 * Service levels of `GET customer/pricing/catalog` (customer API, public). They are fixed in the
 * backend's code: no admin route lists or changes them. The urgency fee, in whole kwanzas, is
 * what the quote charges (UC-SYS-01 RN01). `multiplier` is deprecated (always 1) and an older
 * backend sends no fee, so both are optional.
 */
export const serviceLevelsSchema = z
  .object({
    serviceLevels: z.array(
      z
        .object({
          code: z.string(),
          name: z.string(),
          multiplier: z.number().optional(),
          urgencyFeeAoa: kwanzasToCents.optional(),
        })
        .transform(({ code, name, urgencyFeeAoa }) => ({
          code,
          name,
          urgencyFeeCents: urgencyFeeAoa ?? null,
        })),
    ),
  })
  .transform((catalog) => catalog.serviceLevels);
