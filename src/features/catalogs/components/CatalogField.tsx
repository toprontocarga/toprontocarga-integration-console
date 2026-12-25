"use client";

import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { cn } from "@/lib/utils";
import type { FieldValue } from "../hooks/useFieldValues";
import { catalogStyles } from "./catalog.styles";
import type { CatalogFieldConfig } from "./catalog.types";

export interface CatalogFieldProps {
  field: CatalogFieldConfig;
  value: FieldValue | undefined;
  onChange: (value: FieldValue) => void;
  error?: string;
}

const INPUT_MODES = { text: "text", decimal: "decimal", whole: "numeric" } as const;

/** One controlled field of a catalog form, laid out by its kind. */
export function CatalogField({ field, value, onChange, error }: Readonly<CatalogFieldProps>) {
  if (field.kind === "checkbox") {
    return (
      <Checkbox
        name={field.name}
        label={field.label}
        description={field.hint}
        checked={value === true}
        onChange={(event) => onChange(event.target.checked)}
        error={error}
      />
    );
  }

  const text = typeof value === "string" ? value : "";
  const hint = field.hint ? <span className={catalogStyles.hint}>{field.hint}</span> : null;

  if (field.kind === "textarea") {
    return (
      <div className={catalogStyles.wideField}>
        <Textarea
          name={field.name}
          label={field.label}
          placeholder={field.placeholder}
          maxLength={field.maxLength}
          minRows={2}
          value={text}
          onChange={(event) => onChange(event.target.value)}
          error={error}
        />
        {hint}
      </div>
    );
  }

  return (
    <div className={cn(field.name === "code" && "md:col-span-2 md:max-w-sm")}>
      <Input
        name={field.name}
        label={field.label}
        placeholder={field.placeholder}
        maxLength={field.maxLength}
        required={field.required}
        inputMode={INPUT_MODES[field.kind]}
        autoComplete="off"
        value={text}
        onChange={(event) => onChange(event.target.value)}
        error={error}
      />
      {hint}
    </div>
  );
}
