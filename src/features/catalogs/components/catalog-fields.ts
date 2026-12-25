import { CATALOG_LIMITS } from "../constants";
import type { CatalogFieldConfig } from "./catalog.types";

/** Fields of the catalog forms, named as in the backend bodies. Creation adds the code. */

const LOWERCASE_CODE_HINT = "Minúsculas, algarismos e _. Não muda depois de criado.";

const codeField = (placeholder: string, hint = LOWERCASE_CODE_HINT): CatalogFieldConfig => ({
  name: "code",
  label: "Código",
  kind: "text",
  required: true,
  placeholder,
  hint,
  maxLength: 40,
});

const nameField: CatalogFieldConfig = {
  name: "name",
  label: "Nome",
  kind: "text",
  required: true,
  maxLength: CATALOG_LIMITS.nameMax,
};

const descriptionField: CatalogFieldConfig = {
  name: "description",
  label: "Descrição",
  kind: "textarea",
  maxLength: CATALOG_LIMITS.descriptionMax,
  hint: "Opcional. Em branco apaga a descrição.",
};

export const VEHICLE_TYPE_FIELDS: readonly CatalogFieldConfig[] = [
  nameField,
  {
    name: "maxCapacityKg",
    label: "Capacidade máxima (kg)",
    kind: "decimal",
    required: true,
    placeholder: "1500",
  },
  {
    name: "maxVolumeM3",
    label: "Volume máximo (m³)",
    kind: "decimal",
    hint: "Em branco = sem limite de volume.",
  },
  {
    name: "iconUrl",
    label: "Ícone (https)",
    kind: "text",
    placeholder: "https://cdn.topronto.ao/icones/carrinha.png",
    maxLength: CATALOG_LIMITS.iconUrlMax,
  },
  descriptionField,
  {
    name: "isHeavyFreight",
    label: "Frete pesado",
    kind: "checkbox",
    hint: "Exige a ficha de carga e a assinatura na entrega.",
  },
  {
    name: "isTruckCategory",
    label: "Categoria camião",
    kind: "checkbox",
    hint: "A app pede a capacidade para escolher a carta C1 ou C.",
  },
];

export const NEW_VEHICLE_TYPE_FIELDS: readonly CatalogFieldConfig[] = [
  codeField("carrinha_media"),
  ...VEHICLE_TYPE_FIELDS,
];

export const VEHICLE_TARIFF_FIELDS: readonly CatalogFieldConfig[] = [
  { name: "basePriceAoa", label: "Preço base (Kz)", kind: "whole", required: true },
  { name: "pricePerKmAoa", label: "Preço por km (Kz)", kind: "whole", required: true },
];

export const CARGO_TYPE_FIELDS: readonly CatalogFieldConfig[] = [
  nameField,
  {
    name: "maxWeightKg",
    label: "Peso máximo (kg)",
    kind: "decimal",
    required: true,
    placeholder: "500",
  },
  descriptionField,
];

export const NEW_CARGO_TYPE_FIELDS: readonly CatalogFieldConfig[] = [
  codeField("paletes", "Letras, algarismos e _. Não muda depois de criado."),
  ...CARGO_TYPE_FIELDS,
];

export const SHIPMENT_TYPE_FIELDS: readonly CatalogFieldConfig[] = [nameField, descriptionField];

export const NEW_SHIPMENT_TYPE_FIELDS: readonly CatalogFieldConfig[] = [
  codeField("expresso_cidade"),
  ...SHIPMENT_TYPE_FIELDS,
];

export const DOCUMENT_TYPE_FIELDS: readonly CatalogFieldConfig[] = [
  nameField,
  descriptionField,
  { name: "requiresBackPhoto", label: "Pede a foto do verso", kind: "checkbox" },
  { name: "requiresExpirationDate", label: "Pede a data de validade", kind: "checkbox" },
  { name: "requiresCategory", label: "Pede a categoria da carta", kind: "checkbox" },
];

export const NEW_DOCUMENT_TYPE_FIELDS: readonly CatalogFieldConfig[] = [
  codeField("licenca_transporte"),
  ...DOCUMENT_TYPE_FIELDS,
];

/** Initial values of a creation form: every text blank, every box unticked. */
export function emptyValues(
  fields: readonly CatalogFieldConfig[],
): Record<string, string | boolean> {
  return Object.fromEntries(
    fields.map((field) => [field.name, field.kind === "checkbox" ? false : ""]),
  );
}
