import type { z } from "zod";
import type { LoadResult } from "@/lib/api/load-result";
import type { CATALOG_SECTIONS } from "./constants";
import type { adminCargoTypeListSchema } from "./schemas/cargo-type.schema";
import type {
  adminCouponSchema,
  couponAvailabilitySchema,
  couponSegmentSchema,
  couponVisibilitySchema,
  discountTypeSchema,
} from "./schemas/coupon.schema";
import type {
  documentRequirementRoleSchema,
  documentRequirementsSchema,
} from "./schemas/document-requirements.schema";
import type { adminDocumentTypeListSchema } from "./schemas/document-type.schema";
import type { serviceLevelsSchema } from "./schemas/service-level.schema";
import type { adminShipmentTypeListSchema } from "./schemas/shipment-type.schema";
import type { adminVehicleTypeListSchema } from "./schemas/vehicle-type.schema";

export type CatalogSectionId = (typeof CATALOG_SECTIONS)[number]["id"];

export type VehicleTypeItem = z.infer<typeof adminVehicleTypeListSchema>[number];
export type CargoTypeItem = z.infer<typeof adminCargoTypeListSchema>[number];
export type ShipmentTypeItem = z.infer<typeof adminShipmentTypeListSchema>[number];
export type DocumentTypeItem = z.infer<typeof adminDocumentTypeListSchema>[number];
export type DocumentRequirementRole = z.infer<typeof documentRequirementRoleSchema>;
export type DocumentRequirements = z.infer<typeof documentRequirementsSchema>;
export type DocumentRequirementGroup = DocumentRequirements["groups"][number];
export type DiscountType = z.infer<typeof discountTypeSchema>;
export type CouponAvailability = z.infer<typeof couponAvailabilitySchema>;
export type CouponVisibility = z.infer<typeof couponVisibilitySchema>;
export type CouponSegment = z.infer<typeof couponSegmentSchema>;
export type CouponItem = z.infer<typeof adminCouponSchema>;
export type ServiceLevel = z.infer<typeof serviceLevelsSchema>[number];

/** What a state change (activate, deactivate, save a set) leaves to tell the admin. */
export interface CatalogChange {
  warnings: string[];
}

/**
 * A document set as the editor shows it: one per vehicle type for drivers (also the ones without
 * rules yet, which fall back to the general set), and the general one first.
 */
export interface RequirementGroupView {
  /** `null` = every driver, or the customer KYC. */
  vehicleTypeCode: string | null;
  title: string;
  /** `false` when the vehicle type is inactive or no longer exists. */
  vehicleTypeIsActive: boolean | null;
  documents: DocumentRequirementGroup["documents"];
}

/** What the "Catálogos" tab loads, only for the active sub-tab. */
export type CatalogSectionData =
  | { section: "vehicle-types"; vehicleTypes: LoadResult<VehicleTypeItem[]> }
  | {
      section: "cargo-types";
      cargoTypes: LoadResult<CargoTypeItem[]>;
      vehicleTypes: LoadResult<VehicleTypeItem[]>;
    }
  | { section: "shipment-types"; shipmentTypes: LoadResult<ShipmentTypeItem[]> }
  | { section: "document-types"; documentTypes: LoadResult<DocumentTypeItem[]> }
  | {
      section: "document-requirements";
      role: DocumentRequirementRole;
      requirements: LoadResult<DocumentRequirements>;
      documentTypes: LoadResult<DocumentTypeItem[]>;
      vehicleTypes: LoadResult<VehicleTypeItem[]>;
    }
  | {
      section: "coupons";
      coupons: LoadResult<CouponItem[]>;
      /** When the list was read (ms): an expired coupon is no longer edited. */
      readAt: number;
    }
  | { section: "service-levels"; serviceLevels: LoadResult<ServiceLevel[]> };
