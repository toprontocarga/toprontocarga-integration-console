import { z } from "zod";
import { decimalKwanzasToCents } from "@/lib/validations/money";

/**
 * `GET customer/pricing/catalog` (customer API, public): the catalogs the customer app reads.
 * Active items only; the backend has no admin route to list or change them yet.
 */

const vehicleTypeSchema = z
  .object({
    code: z.string(),
    name: z.string(),
    maxCapacityKg: z.number(),
    /** `Decimal(10,2)` kwanzas. */
    basePriceAoa: decimalKwanzasToCents,
    pricePerKmAoa: decimalKwanzasToCents,
    maxVolumeM3: z.number().nullable(),
    isHeavyFreight: z.boolean(),
    isTruckCategory: z.boolean(),
    description: z.string().nullable(),
  })
  .transform(({ basePriceAoa, pricePerKmAoa, ...rest }) => ({
    ...rest,
    basePriceCents: basePriceAoa,
    pricePerKmCents: pricePerKmAoa,
  }));

const shipmentTypeSchema = z.object({
  code: z.string(),
  name: z.string(),
  description: z.string().nullable(),
});

const cargoTypeSchema = z.object({
  code: z.string(),
  name: z.string(),
  maxWeightKg: z.number(),
  description: z.string().nullable(),
  /** `false` = any vehicle with enough capacity (UC-CLI-37). */
  restrictsVehicleTypes: z.boolean(),
  compatibleVehicleTypeCodes: z.array(z.string()),
});

const serviceLevelSchema = z.object({
  code: z.string(),
  name: z.string(),
  multiplier: z.number(),
});

export const pricingCatalogSchema = z.object({
  vehicleTypes: z.array(vehicleTypeSchema),
  shipmentTypes: z.array(shipmentTypeSchema),
  cargoTypes: z.array(cargoTypeSchema),
  serviceLevels: z.array(serviceLevelSchema),
});
