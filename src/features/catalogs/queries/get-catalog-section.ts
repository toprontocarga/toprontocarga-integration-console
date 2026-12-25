import "server-only";
import type { z } from "zod";
import { adminRequest } from "@/lib/api/admin-client";
import { apiRequest } from "@/lib/api/http-client";
import { loadResult, type LoadResult } from "@/lib/api/load-result";
import { adminCargoTypeListSchema } from "../schemas/cargo-type.schema";
import { adminCouponListSchema } from "../schemas/coupon.schema";
import { documentRequirementsSchema } from "../schemas/document-requirements.schema";
import { adminDocumentTypeListSchema } from "../schemas/document-type.schema";
import { serviceLevelsSchema } from "../schemas/service-level.schema";
import { adminShipmentTypeListSchema } from "../schemas/shipment-type.schema";
import { adminVehicleTypeListSchema } from "../schemas/vehicle-type.schema";
import type { CatalogSectionData, CatalogSectionId, DocumentRequirementRole } from "../types";

function adminRead<T>(path: string, schema: z.ZodType<T>): Promise<LoadResult<T>> {
  return loadResult(() => adminRequest({ path, schema }));
}

const readVehicleTypes = () => adminRead("admin/catalog/vehicle-types", adminVehicleTypeListSchema);
const readDocumentTypes = () =>
  adminRead("admin/catalog/document-types", adminDocumentTypeListSchema);

/**
 * Reads only what the active sub-tab shows, from the admin catalog routes (also the inactive
 * items). The service levels have no admin route: they come from the customer API's catalog.
 */
export async function getCatalogSection(
  section: CatalogSectionId,
  role: DocumentRequirementRole,
): Promise<CatalogSectionData> {
  switch (section) {
    case "vehicle-types":
      return { section, vehicleTypes: await readVehicleTypes() };
    case "cargo-types": {
      const [cargoTypes, vehicleTypes] = await Promise.all([
        adminRead("admin/catalog/cargo-types", adminCargoTypeListSchema),
        readVehicleTypes(),
      ]);
      return { section, cargoTypes, vehicleTypes };
    }
    case "shipment-types":
      return {
        section,
        shipmentTypes: await adminRead("admin/catalog/shipment-types", adminShipmentTypeListSchema),
      };
    case "document-types":
      return { section, documentTypes: await readDocumentTypes() };
    case "document-requirements": {
      const [requirements, documentTypes, vehicleTypes] = await Promise.all([
        adminRead(`admin/catalog/document-requirements?role=${role}`, documentRequirementsSchema),
        readDocumentTypes(),
        // Customers' KYC does not depend on the vehicle type
        role === "DRIVER"
          ? readVehicleTypes()
          : Promise.resolve<LoadResult<never[]>>({ status: "ok", value: [] }),
      ]);
      return { section, role, requirements, documentTypes, vehicleTypes };
    }
    case "coupons":
      return {
        section,
        coupons: await adminRead("admin/catalog/coupons", adminCouponListSchema),
        readAt: Date.now(),
      };
    case "service-levels":
      return {
        section,
        serviceLevels: await loadResult(() =>
          apiRequest({
            service: "customer",
            path: "customer/pricing/catalog",
            schema: serviceLevelsSchema,
          }),
        ),
      };
  }
}
