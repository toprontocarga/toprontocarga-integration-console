import { z } from "zod";

/** `GET/PATCH admin/payments/settings/commission-rate`: a rate from 0 to 1 (0.15 = 15 %). */
export const commissionRateSchema = z.object({
  commissionRate: z.number().min(0).max(1),
  /** `null` while nobody saved one: the value then comes from the `.env` or the code (0.15). */
  updatedByAdminId: z.string().nullable(),
  updatedAt: z.string().nullable(),
});

/** The form takes a percentage with up to two decimals, comma or point: "15", "12,5". */
export const commissionFormSchema = z.object({
  percent: z
    .string()
    .trim()
    .min(1, "Indica a percentagem.")
    // pipe: the format is only checked once there is something to check
    .pipe(
      z
        .string()
        .regex(
          /^\d{1,3}([.,]\d{1,2})?$/,
          "Usa um número com até duas casas decimais, p. ex. 12,5.",
        ),
    )
    .transform((value) => Number(value.replace(",", ".")))
    .refine((percent) => percent <= 100, "A comissão vai de 0 a 100 %."),
});
