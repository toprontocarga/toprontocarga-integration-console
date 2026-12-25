import { z } from "zod";
import { decimalKwanzasToCents } from "@/lib/validations/money";
import { CATALOG_LIMITS, CODE_PATTERNS } from "../constants";
import {
  checkboxField,
  descriptionField,
  luandaDateTimeField,
  optionalWholeNumberField,
} from "./form-fields";

/** `admin/catalog/coupons` (PR-C4, UC-ADM-17; visibility and segment from decision D12). */

export const discountTypeSchema = z.enum(["PERCENT", "FIXED", "FREE_SHIPPING"]);

export const couponAvailabilitySchema = z.enum([
  "AVAILABLE",
  "INACTIVE",
  "SCHEDULED",
  "EXPIRED",
  "EXHAUSTED",
]);

/** PUBLIC: in the apps' list of available coupons (UC-CLI-12 FA2); PRIVATE: only by its code. */
export const couponVisibilitySchema = z.enum(["PUBLIC", "PRIVATE"]);

/** Who can use it (UC-CLI-12 RN04); a coupon of one company is always COMPANIES. */
export const couponSegmentSchema = z.enum(["ALL", "INDIVIDUALS", "COMPANIES"]);

const COMPANY_SEGMENT_MESSAGE =
  "Um cupão de uma empresa específica é do segmento COMPANIES (empresas).";

/** Confirmed uses and the discount given (the platform's cost), in cents. */
const usageTallySchema = z
  .object({ confirmedUses: z.number().int(), costAoa: decimalKwanzasToCents })
  .transform(({ confirmedUses, costAoa }) => ({ confirmedUses, costCents: costAoa }));

/** UC-ADM-17 step 4: uses and cost split by individual customers and companies. */
const couponUsageSchema = z
  .object({
    individuals: usageTallySchema,
    companies: usageTallySchema,
    totalCostAoa: decimalKwanzasToCents,
  })
  .transform(({ individuals, companies, totalCostAoa }) => ({
    individuals,
    companies,
    totalCostCents: totalCostAoa,
  }));

export const adminCouponSchema = z
  .object({
    id: z.string(),
    code: z.string(),
    // Optional until the D12 backend reaches every environment
    description: z.string().nullable().optional(),
    visibility: couponVisibilitySchema.optional(),
    segment: couponSegmentSchema.optional(),
    usage: couponUsageSchema.optional(),
    discountType: discountTypeSchema,
    /** Percentage (PERCENT), whole kwanzas (FIXED) or 0 (FREE_SHIPPING). */
    value: z.number(),
    validFrom: z.string(),
    validUntil: z.string(),
    isActive: z.boolean(),
    maxDiscountAoa: decimalKwanzasToCents.nullable(),
    minOrderValueAoa: decimalKwanzasToCents.nullable(),
    maxTotalUses: z.number().int().nullable(),
    maxUsesPerCustomer: z.number().int().nullable(),
    firstOrderOnly: z.boolean(),
    companyId: z.string().nullable(),
    /** Uses of confirmed orders (cancelled orders do not count). */
    confirmedUses: z.number().int(),
    availability: couponAvailabilitySchema,
  })
  .transform(
    ({ maxDiscountAoa, minOrderValueAoa, description, visibility, segment, usage, ...rest }) => ({
      ...rest,
      description: description ?? null,
      // An older backend: the values its migration gives to the existing coupons
      visibility: visibility ?? "PRIVATE",
      segment: segment ?? (rest.companyId === null ? "ALL" : "COMPANIES"),
      /** `null` when the backend does not split the uses yet: only `confirmedUses` is known. */
      usage: usage ?? null,
      maxDiscountCents: maxDiscountAoa,
      minOrderValueCents: minOrderValueAoa,
    }),
  );

export const adminCouponListSchema = z.array(adminCouponSchema);

const PERCENT_TEXT = /^\d{1,3}([.,]\d{1,2})?$/;

/** The discount value as the backend wants it for the type, or why it is wrong. */
export function parseCouponValue(
  discountType: z.infer<typeof discountTypeSchema>,
  text: string,
): { value?: number; error?: string } {
  if (discountType === "FREE_SHIPPING") return {};
  if (text === "") return { error: "Indica o valor do desconto." };
  if (discountType === "PERCENT") {
    if (!PERCENT_TEXT.test(text))
      return { error: "Usa uma percentagem com até duas casas decimais." };
    const percent = Number(text.replace(",", "."));
    return percent > 0 && percent <= 100
      ? { value: percent }
      : { error: "A percentagem tem de ser maior que 0 e no máximo 100." };
  }
  if (!/^\d+$/.test(text)) return { error: "O desconto fixo é um valor inteiro em kwanzas." };
  const kwanzas = Number(text);
  if (kwanzas < 1) return { error: "O desconto fixo tem de ser maior que 0." };
  if (kwanzas > CATALOG_LIMITS.couponMaxAoa) return { error: "O desconto vai até 10 000 000 Kz." };
  return { value: kwanzas };
}

const kwanzas = (label: string) =>
  optionalWholeNumberField({ label, max: CATALOG_LIMITS.couponMaxAoa, maxLabel: "10 000 000 Kz" });

const uses = (label: string) =>
  optionalWholeNumberField({ label, max: CATALOG_LIMITS.couponMaxUses, maxLabel: "1 000 000" });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const termFields = {
  description: descriptionField,
  /** The box "Visível na lista de cupões das apps". */
  visibility: checkboxField.transform((visible) => (visible ? "PUBLIC" : "PRIVATE")),
  segment: couponSegmentSchema,
  discountType: discountTypeSchema,
  value: z.string().trim(),
  validUntil: luandaDateTimeField,
  maxDiscountAoa: kwanzas("o teto do desconto"),
  minOrderValueAoa: kwanzas("o valor mínimo do pedido"),
  maxTotalUses: uses("o limite total"),
  maxUsesPerCustomer: uses("o limite por cliente"),
  firstOrderOnly: checkboxField,
  companyId: z
    .string()
    .trim()
    .refine((text) => text === "" || UUID.test(text), "Usa o id (UUID) de uma empresa.")
    .transform((text) => (text === "" ? null : text)),
};

interface CouponTermsForm {
  discountType: z.infer<typeof discountTypeSchema>;
  value: string;
  validFrom?: string;
  validUntil: string;
  maxTotalUses: number | null;
  maxUsesPerCustomer: number | null;
  segment: z.infer<typeof couponSegmentSchema>;
  companyId: string | null;
}

/** The same cross-field rules as the backend's `CouponTermsPolicy`, except "the end has passed". */
function checkTerms(form: CouponTermsForm, ctx: z.RefinementCtx): void {
  const { error } = parseCouponValue(form.discountType, form.value);
  if (error) ctx.addIssue({ code: "custom", path: ["value"], message: error });
  if (form.validFrom && Date.parse(form.validUntil) <= Date.parse(form.validFrom)) {
    ctx.addIssue({
      code: "custom",
      path: ["validUntil"],
      message: "A data de fim tem de ser posterior à data de início.",
    });
  }
  if (
    form.maxTotalUses !== null &&
    form.maxUsesPerCustomer !== null &&
    form.maxUsesPerCustomer > form.maxTotalUses
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["maxUsesPerCustomer"],
      message: "O limite por cliente não pode ser maior que o limite total.",
    });
  }
  // An invalid id already has its own message
  if (form.companyId !== null && UUID.test(form.companyId) && form.segment !== "COMPANIES") {
    ctx.addIssue({ code: "custom", path: ["segment"], message: COMPANY_SEGMENT_MESSAGE });
  }
}

/** The terms as the backend body: no `value` for free shipping (the backend stores 0). */
function toTermsBody<T extends CouponTermsForm>({ value, ...rest }: T) {
  const parsed = parseCouponValue(rest.discountType, value);
  return parsed.value === undefined ? rest : { ...rest, value: parsed.value };
}

/** Body of `POST admin/catalog/coupons`: the code is stored in capitals; no start = now. */
export const createCouponFormSchema = z
  .object({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .min(1, "Indica o código.")
      .regex(
        CODE_PATTERNS.coupon,
        "O código usa só letras, algarismos, _ e - (3 a 30 caracteres).",
      ),
    validFrom: z.union([z.literal("").transform(() => undefined), luandaDateTimeField]),
    ...termFields,
  })
  .superRefine(checkTerms)
  .transform(toTermsBody);

/** Body of `PATCH :code`: every term is sent; blanks clear a ceiling, a limit or the company. */
export const updateCouponFormSchema = z
  .object({ validFrom: luandaDateTimeField, ...termFields })
  .superRefine(checkTerms)
  .transform(toTermsBody);

export const COUPON_FORM_FIELDS = [
  "code",
  "description",
  "segment",
  "discountType",
  "value",
  "validFrom",
  "validUntil",
  "maxDiscountAoa",
  "minOrderValueAoa",
  "maxTotalUses",
  "maxUsesPerCustomer",
  "companyId",
] as const;

export const COUPON_CHECKBOXES = ["visibility", "firstOrderOnly"] as const;
