"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { MutedText } from "@/components/ui/Typography";
import { useCatalogForm } from "../hooks/useCatalogForm";
import { catalogStyles } from "./catalog.styles";
import type { CatalogFormAction } from "./catalog.types";
import { FormError } from "./CatalogStates";

export interface CompatibleVehicleTypesFormProps<T> {
  action: CatalogFormAction<T>;
  /** Active vehicle types: the only ones the backend accepts. */
  options: readonly { code: string; name: string }[];
  /** Codes saved now (inactive ones are dropped when saving). */
  selected: readonly string[];
  cargoName: string;
}

const sameSet = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((code) => b.includes(code));

/** Replaces the vehicle types that can carry a cargo type; none ticked = any vehicle. */
export function CompatibleVehicleTypesForm<T>({
  action,
  options,
  selected,
  cargoName,
}: Readonly<CompatibleVehicleTypesFormProps<T>>) {
  const initial = selected.filter((code) => options.some((option) => option.code === code));
  const [codes, setCodes] = useState<string[]>(initial);
  const { errors, formAction, isPending } = useCatalogForm(action);
  const changed = !sameSet(codes, selected);

  function toggle(code: string, checked: boolean) {
    setCodes((current) => (checked ? [...current, code] : current.filter((item) => item !== code)));
  }

  return (
    <form
      action={formAction}
      aria-label={`Veículos compatíveis com ${cargoName}`}
      className={catalogStyles.form}
    >
      <MutedText as="p">
        Nenhum marcado = qualquer veículo com capacidade suficiente. Só aparecem os tipos ativos;
        vale para os pedidos novos.
      </MutedText>
      <div className={catalogStyles.checkboxGroup}>
        {options.map((option) => (
          <Checkbox
            key={option.code}
            name="vehicleTypeCodes"
            value={option.code}
            label={option.name}
            description={option.code}
            checked={codes.includes(option.code)}
            onChange={(event) => toggle(option.code, event.target.checked)}
          />
        ))}
      </div>
      <FormError message={errors?.vehicleTypeCodes?.[0] ?? errors?.general?.[0]} />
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
          Gravar veículos compatíveis
        </Button>
      </div>
    </form>
  );
}
