import { formatCurrency } from "@/lib/utils";
import type {
  CouponItem,
  DocumentRequirementRole,
  DocumentRequirements,
  RequirementGroupView,
  VehicleTypeItem,
} from "./types";

const decimal = new Intl.NumberFormat("pt-AO", { maximumFractionDigits: 2 });

/** "1 500,5" */
export function formatDecimal(value: number): string {
  return decimal.format(value);
}

/** A decimal for a form field, as typed in Angola: 1.5 → "1,5"; `null` → "". */
export function decimalText(value: number | null): string {
  return value === null ? "" : String(value).replace(".", ",");
}

/** Whole kwanzas for a form field: 150 000 cents → "1500"; 0 (no tariff yet) → "". */
export function wholeKwanzasText(cents: number | null): string {
  return cents === null || cents === 0 ? "" : String(Math.round(cents / 100));
}

/** A count for a form field; `null` (no limit) → "". */
export function countText(value: number | null): string {
  return value === null ? "" : String(value);
}

const luandaParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Luanda",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** An ISO date as the value of a `datetime-local` field in Luanda time: "2027-01-31T23:59". */
export function isoToLuandaInput(iso: string): string {
  const parts = Object.fromEntries(
    luandaParts.formatToParts(new Date(iso)).map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/** "15 %", "2 000,00 Kz" or "Frete grátis". */
export function formatCouponDiscount(coupon: Pick<CouponItem, "discountType" | "value">): string {
  switch (coupon.discountType) {
    case "PERCENT":
      return `${formatDecimal(coupon.value)} %`;
    case "FIXED":
      return formatCurrency(Math.round(coupon.value * 100));
    case "FREE_SHIPPING":
      return "Frete grátis";
  }
}

/** The value field of the coupon form: "12,5" for a percentage, "2000" for kwanzas. */
export function couponValueText(coupon: Pick<CouponItem, "discountType" | "value">): string {
  return coupon.discountType === "FREE_SHIPPING" ? "" : decimalText(coupon.value);
}

/**
 * An expired coupon is neither edited nor activated (409 COUPON_EXPIRED_NOT_EDITABLE): a new one
 * is created instead. It can still be deactivated.
 */
export function isCouponExpired(coupon: Pick<CouponItem, "validUntil">, now: number): boolean {
  return Date.parse(coupon.validUntil) < now;
}

/** The conditions of a coupon in words, for its card. */
export function describeCouponConditions(coupon: CouponItem): string[] {
  const conditions: string[] = [];
  if (coupon.maxDiscountCents !== null) {
    conditions.push(`Desconto até ${formatCurrency(coupon.maxDiscountCents)}`);
  }
  if (coupon.minOrderValueCents !== null) {
    conditions.push(`Pedido mínimo de ${formatCurrency(coupon.minOrderValueCents)}`);
  }
  if (coupon.maxUsesPerCustomer !== null) {
    conditions.push(`${coupon.maxUsesPerCustomer} por cliente`);
  }
  if (coupon.firstOrderOnly) conditions.push("Só no primeiro pedido");
  if (coupon.companyId !== null) conditions.push(`Só a empresa ${coupon.companyId}`);
  return conditions;
}

const sameCode = (a: string | null, b: string | null) =>
  (a?.toLowerCase() ?? null) === (b?.toLowerCase() ?? null);

/**
 * The document sets the editor shows. Drivers: the general set first, then one per vehicle type
 * of the catalog (also those without rules yet), then rules whose vehicle type no longer exists.
 * Customers: only the KYC set.
 */
export function buildRequirementGroups(
  role: DocumentRequirementRole,
  requirements: DocumentRequirements,
  vehicleTypes: readonly VehicleTypeItem[],
): RequirementGroupView[] {
  const general = requirements.groups.find((group) => group.vehicleTypeCode === null);
  const generalView: RequirementGroupView = {
    vehicleTypeCode: null,
    title: role === "CUSTOMER" ? "KYC do cliente" : "Todos os motoristas",
    vehicleTypeIsActive: null,
    documents: general?.documents ?? [],
  };
  if (role === "CUSTOMER") return [generalView];

  const perVehicleType = vehicleTypes.map<RequirementGroupView>((vehicleType) => ({
    vehicleTypeCode: vehicleType.code,
    title: vehicleType.name,
    vehicleTypeIsActive: vehicleType.isActive,
    documents:
      requirements.groups.find((group) => sameCode(group.vehicleTypeCode, vehicleType.code))
        ?.documents ?? [],
  }));
  const orphans = requirements.groups
    .filter(
      (group) =>
        group.vehicleTypeCode !== null &&
        !vehicleTypes.some((vehicleType) => sameCode(vehicleType.code, group.vehicleTypeCode)),
    )
    .map<RequirementGroupView>((group) => ({
      vehicleTypeCode: group.vehicleTypeCode,
      title: group.vehicleTypeName ?? group.vehicleTypeCode ?? "",
      vehicleTypeIsActive: group.vehicleTypeIsActive,
      documents: group.documents,
    }));
  return [generalView, ...perVehicleType, ...orphans];
}
