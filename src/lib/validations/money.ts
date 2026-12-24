import { z } from "zod";

/**
 * Integer cents are the console's only money unit, from the Zod boundary on (`formatCurrency` only
 * when showing). The backend sends two other units, converted here:
 */

/** Whole kwanzas: `amountAoa`, `feeAoa` and the like on deposits and withdrawals (Prisma `Int`). */
export const kwanzasToCents = z
  .number()
  .int()
  .transform((kwanzas) => kwanzas * 100);

/** Decimal kwanzas: wallet balances (`Decimal(12,2)` in the backend, a JS number on the wire). */
export const decimalKwanzasToCents = z.number().transform((amount) => Math.round(amount * 100));
