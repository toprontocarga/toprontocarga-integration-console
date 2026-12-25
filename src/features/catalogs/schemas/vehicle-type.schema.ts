import { z } from "zod";
import { decimalKwanzasToCents } from "@/lib/validations/money";
import { CATALOG_LIMITS, CODE_PATTERNS } from "../constants";
import {
  checkboxField,
  codeField,
  decimalField,
  descriptionField,
  httpsUrlField,
  nameField,
  optionalDecimalField,
  wholeNumberField,
} from "./form-fields";

/** `admin/catalog/vehicle-types` (PR-C1, UC-ADM-09 and UC-ADM-11). */

const vehicleTypeFields = {
  id: z.string(),
  code: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  iconUrl: z.string().nullable(),
  maxCapacityKg: z.number(),
  maxVolumeM3: z.number().nullable(),
  isHeavyFreight: z.boolean(),
  isTruckCategory: z.boolean(),
  /** `Decimal(10,2)` kwanzas; 0 while no tariff was set. */
  basePriceAoa: decimalKwanzasToCents,
  pricePerKmAoa: decimalKwanzasToCents,
  /** Base price and price per km above zero: the type can be activated. */
  hasTariff: z.boolean(),
  isActive: z.boolean(),
};

function withCents<T extends { basePriceAoa: number; pricePerKmAoa: number }>({
  basePriceAoa,
  pricePerKmAoa,
  ...rest
}: T) {
  return { ...rest, basePriceCents: basePriceAoa, pricePerKmCents: pricePerKmAoa };
}

export const adminVehicleTypeSchema = z.object(vehicleTypeFields).transform(withCents);

const vehicleTypeUsageSchema = z.object({
  vehicleCount: z.number().int(),
  activeFreightCount: z.number().int(),
  documentRuleCount: z.number().int(),
  /** Active cargo types for which this is the only active compatible vehicle type. */
  onlyCompatibleForCargoTypeCodes: z.array(z.string()),
});

export const adminVehicleTypeListSchema = z.array(
  z.object({ ...vehicleTypeFields, usage: vehicleTypeUsageSchema }).transform(withCents),
);

const warningSchema = z.object({ code: z.string(), message: z.string() });

/** `POST :code/activate`: may warn that a truck type has no document rules yet. */
export const activateVehicleTypeResultSchema = z.object({ warnings: z.array(warningSchema) });

/** `POST :code/deactivate`: the cargo types left without an active vehicle (confirmed). */
export const deactivateVehicleTypeResultSchema = z.object({
  affectedCargoTypeCodes: z.array(z.string()),
});

const LIMITS = {
  capacity: {
    label: "a capacidade máxima",
    max: CATALOG_LIMITS.capacityMaxKg,
    maxLabel: "100 000 kg",
  },
  volume: { label: "o volume máximo", max: CATALOG_LIMITS.volumeMaxM3, maxLabel: "1 000 m³" },
} as const;

const editableFields = {
  name: nameField(),
  description: descriptionField,
  iconUrl: httpsUrlField,
  maxCapacityKg: decimalField(LIMITS.capacity),
  maxVolumeM3: optionalDecimalField(LIMITS.volume),
  isHeavyFreight: checkboxField,
  isTruckCategory: checkboxField,
};

/** Body of `POST admin/catalog/vehicle-types`: born inactive and without a tariff. */
export const createVehicleTypeFormSchema = z.object({
  code: codeField(
    CODE_PATTERNS.lowercase,
    "O código usa só letras minúsculas, algarismos e _ (2 a 40 caracteres).",
  ),
  ...editableFields,
});

/** Body of `PATCH :code`: every editable field is sent, blanks clear the optional ones. */
export const updateVehicleTypeFormSchema = z.object(editableFields);

export const VEHICLE_TYPE_FORM_FIELDS = [
  "code",
  "name",
  "description",
  "iconUrl",
  "maxCapacityKg",
  "maxVolumeM3",
] as const;

export const VEHICLE_TYPE_CHECKBOXES = ["isHeavyFreight", "isTruckCategory"] as const;

const tariffAmount = (label: string) =>
  wholeNumberField({ label, max: CATALOG_LIMITS.tariffMaxAoa, maxLabel: "10 000 000 Kz" });

/** Body of `PUT :code/tariff`, in whole kwanzas: applies to new quotes only. */
export const vehicleTariffFormSchema = z.object({
  basePriceAoa: tariffAmount("o preço base"),
  pricePerKmAoa: tariffAmount("o preço por km"),
});

export const VEHICLE_TARIFF_FORM_FIELDS = ["basePriceAoa", "pricePerKmAoa"] as const;
