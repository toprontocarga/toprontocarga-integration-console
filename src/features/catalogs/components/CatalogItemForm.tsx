"use client";

import { Button } from "@/components/ui/Button";
import { useCatalogForm } from "../hooks/useCatalogForm";
import { useFieldValues, type FieldValue } from "../hooks/useFieldValues";
import { catalogStyles } from "./catalog.styles";
import type { CatalogFieldConfig, CatalogFormAction } from "./catalog.types";
import { CatalogField } from "./CatalogField";
import { FormError } from "./CatalogStates";

export interface CatalogItemFormProps<T> {
  action: CatalogFormAction<T>;
  fields: readonly CatalogFieldConfig[];
  initialValues: Readonly<Record<string, FieldValue>>;
  /** Accessible name of the form, e.g. "Novo tipo de veículo". */
  label: string;
  submitLabel: string;
  /** Clears the fields after a save (creation forms). */
  resetOnSuccess?: boolean;
}

/**
 * Creates or edits one catalog item. The button stays off until a field changes; the backend's
 * refusals show under the field they belong to.
 */
export function CatalogItemForm<T>({
  action,
  fields,
  initialValues,
  label,
  submitLabel,
  resetOnSuccess = false,
}: Readonly<CatalogItemFormProps<T>>) {
  const { values, setValue, changed, reset } = useFieldValues(initialValues);
  const { errors, formAction, isPending } = useCatalogForm(action, {
    onSuccess: () => {
      if (resetOnSuccess) reset();
    },
  });
  const textFields = fields.filter((field) => field.kind !== "checkbox");
  const checkboxes = fields.filter((field) => field.kind === "checkbox");

  return (
    <form action={formAction} aria-label={label} className={catalogStyles.form}>
      <div className={catalogStyles.fieldGrid}>
        {textFields.map((field) => (
          <CatalogField
            key={field.name}
            field={field}
            value={values[field.name]}
            onChange={(value) => setValue(field.name, value)}
            error={errors?.[field.name]?.[0]}
          />
        ))}
        {checkboxes.length > 0 && (
          <div className={catalogStyles.checkboxGroup}>
            {checkboxes.map((field) => (
              <CatalogField
                key={field.name}
                field={field}
                value={values[field.name]}
                onChange={(value) => setValue(field.name, value)}
                error={errors?.[field.name]?.[0]}
              />
            ))}
          </div>
        )}
      </div>
      <FormError message={errors?.general?.[0]} />
      <div className={catalogStyles.footer}>
        <Button
          type="submit"
          size="sm"
          rounded="md"
          fullWidth={false}
          disabled={!changed}
          isLoading={isPending}
          loadingText="A gravar..."
        >
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
