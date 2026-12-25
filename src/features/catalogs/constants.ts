import type { BadgeVariant } from "@/components/ui/Badge";
import type {
  CatalogSectionId,
  CouponAvailability,
  CouponSegment,
  CouponVisibility,
  DiscountType,
  DocumentRequirementRole,
} from "./types";

/**
 * Sub-tabs of the "Catálogos" tab (`?catalog=`), each backed by the admin routes of the backend
 * plan for catalogs (PR-C1 to PR-C4). The service levels are fixed in the backend's code.
 */
export const CATALOG_SECTIONS = [
  { id: "vehicle-types", label: "Tipos de veículo" },
  { id: "cargo-types", label: "Tipos de carga" },
  { id: "shipment-types", label: "Tipos de envio" },
  { id: "document-types", label: "Tipos de documento" },
  { id: "document-requirements", label: "Documentos exigidos" },
  { id: "coupons", label: "Cupões" },
  { id: "service-levels", label: "Níveis de serviço" },
] as const;

export const DEFAULT_CATALOG_SECTION: CatalogSectionId = "vehicle-types";

export function parseCatalogSection(value: string | undefined): CatalogSectionId {
  return CATALOG_SECTIONS.find((section) => section.id === value)?.id ?? DEFAULT_CATALOG_SECTION;
}

/** Profiles with a document set (`?role=` of the "Documentos exigidos" sub-tab). */
export const REQUIREMENT_ROLES: readonly { id: DocumentRequirementRole; label: string }[] = [
  { id: "DRIVER", label: "Motorista" },
  { id: "CUSTOMER", label: "Cliente (KYC)" },
];

export const DEFAULT_REQUIREMENT_ROLE: DocumentRequirementRole = "DRIVER";

export function parseRequirementRole(value: string | undefined): DocumentRequirementRole {
  return REQUIREMENT_ROLES.find((role) => role.id === value)?.id ?? DEFAULT_REQUIREMENT_ROLE;
}

export const DISCOUNT_TYPES: readonly { id: DiscountType; label: string }[] = [
  { id: "PERCENT", label: "Percentagem" },
  { id: "FIXED", label: "Valor fixo (Kz)" },
  { id: "FREE_SHIPPING", label: "Frete grátis" },
];

export const COUPON_AVAILABILITY: Readonly<
  Record<CouponAvailability, { label: string; variant: BadgeVariant }>
> = {
  AVAILABLE: { label: "Disponível", variant: "success" },
  INACTIVE: { label: "Inativo", variant: "default" },
  SCHEDULED: { label: "Agendado", variant: "info" },
  EXPIRED: { label: "Expirado", variant: "error" },
  EXHAUSTED: { label: "Esgotado", variant: "warning" },
};

/** Decision D12: whether the apps list the coupon, or it works only by typing its code. */
export const COUPON_VISIBILITY: Readonly<
  Record<CouponVisibility, { label: string; variant: BadgeVariant }>
> = {
  PUBLIC: { label: "Na lista das apps", variant: "primary" },
  PRIVATE: { label: "Só por código", variant: "default" },
};

/** Who can use a coupon (UC-CLI-12 RN04): the option labels of the form and the badges. */
export const COUPON_SEGMENTS: readonly { id: CouponSegment; label: string }[] = [
  { id: "ALL", label: "Todos os clientes" },
  { id: "INDIVIDUALS", label: "Clientes particulares" },
  { id: "COMPANIES", label: "Empresas" },
];

/** Limits of the backend DTOs, repeated here so the form refuses them before the request. */
export const CATALOG_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  descriptionMax: 200,
  iconUrlMax: 500,
  capacityMaxKg: 100_000,
  volumeMaxM3: 1_000,
  weightMaxKg: 100_000,
  tariffMaxAoa: 10_000_000,
  couponMaxAoa: 10_000_000,
  couponMaxUses: 1_000_000,
} as const;

/** Codes: lowercase for vehicle, shipment and document types; cargo types accept `FTL`. */
export const CODE_PATTERNS = {
  lowercase: /^[a-z0-9_]{2,40}$/,
  cargo: /^[A-Za-z0-9_]{2,40}$/,
  coupon: /^[A-Z0-9_-]{3,30}$/,
} as const;

/** Angola has no daylight saving time: Luanda is always UTC+1. */
export const LUANDA_UTC_OFFSET = "+01:00";
