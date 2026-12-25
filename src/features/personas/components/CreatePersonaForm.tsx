"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import type { ActionResult, ActionState } from "@/lib/actions/action-result";
import { DEFAULT_BALANCE_AOA, DEFAULT_DRIVER_POSITION, PERSONA_KIND_LABELS } from "../constants";
import { PERSONA_KINDS } from "../schemas/persona.schema";
import type { Persona, PersonaKind, VehicleTypeOption } from "../types";
import { personaName, personaSimulatorHref } from "../utils";
import { personaStyles } from "./personas.styles";

export interface CreatePersonaFormProps {
  action: (previous: ActionState<Persona>, formData: FormData) => Promise<ActionResult<Persona>>;
  vehicleTypes: readonly VehicleTypeOption[];
}

/** Creates a customer or driver persona; every field can stay empty and the backend fills it. */
export function CreatePersonaForm({ action, vehicleTypes }: Readonly<CreatePersonaFormProps>) {
  const [kind, setKind] = useState<PersonaKind>("CUSTOMER");
  const [state, formAction, isPending] = useActionState<ActionState<Persona>, FormData>(
    async (previous, formData) => {
      const result = await action(previous, formData);
      if (!result.error) toast.success(result.message);
      return result;
    },
    null,
  );
  const errors = state?.error;
  const created = state?.data;

  return (
    <div className="flex flex-col gap-3">
      <form action={formAction} className="flex flex-col gap-3" aria-label="Criar persona">
        <fieldset className="flex flex-col gap-2">
          <legend className="form-label mb-2">Tipo</legend>
          <div className={personaStyles.kindGroup}>
            {PERSONA_KINDS.map((item) => (
              <label key={item} className={personaStyles.kindOption}>
                <input
                  type="radio"
                  name="kind"
                  value={item}
                  // Not `checked`: React resets a form after its action, and only a default survives it
                  defaultChecked={kind === item}
                  onChange={() => setKind(item)}
                  className="accent-primary"
                />
                {PERSONA_KIND_LABELS[item]}
              </label>
            ))}
          </div>
        </fieldset>
        <div className={personaStyles.grid}>
          <Input
            name="firstName"
            label="Nome"
            placeholder={PERSONA_KIND_LABELS[kind]}
            error={errors?.firstName?.[0]}
            maxLength={50}
          />
          <Input
            name="lastName"
            label="Apelido"
            placeholder="Teste 0123"
            error={errors?.lastName?.[0]}
            maxLength={50}
          />
          <Input
            name="label"
            label="Etiqueta"
            placeholder={
              kind === "DRIVER" ? "Motorista moto Talatona" : "Cliente da equipa do motorista"
            }
            error={errors?.label?.[0]}
            maxLength={80}
          />
          <Input
            name="initialBalanceAoa"
            type="number"
            inputMode="numeric"
            min={0}
            max={10_000_000}
            step={1}
            label="Saldo inicial (Kz)"
            placeholder={String(DEFAULT_BALANCE_AOA[kind])}
            error={errors?.initialBalanceAoa?.[0]}
          />
        </div>
        {kind === "DRIVER" && (
          <div className={personaStyles.grid}>
            {vehicleTypes.length > 0 ? (
              <Select
                name="vehicleTypeCode"
                label="Tipo de veículo"
                placeholder="Carro (por omissão)"
                options={vehicleTypes.map((type) => ({
                  value: type.code,
                  label: `${type.name} (até ${type.maxCapacityKg.toLocaleString("pt-AO")} kg)`,
                }))}
                error={errors?.vehicleTypeCode?.[0]}
              />
            ) : (
              <Input
                name="vehicleTypeCode"
                label="Tipo de veículo (código)"
                placeholder="carro"
                error={errors?.vehicleTypeCode?.[0]}
              />
            )}
            <div className="grid grid-cols-2 gap-3">
              <Input
                name="lat"
                type="number"
                step="any"
                label="Latitude"
                placeholder={String(DEFAULT_DRIVER_POSITION.lat)}
                error={errors?.lat?.[0]}
              />
              <Input
                name="lng"
                type="number"
                step="any"
                label="Longitude"
                placeholder={String(DEFAULT_DRIVER_POSITION.lng)}
                error={errors?.lng?.[0]}
              />
            </div>
          </div>
        )}
        <div>
          <Button type="submit" size="sm" rounded="md" fullWidth={false} isLoading={isPending}>
            Criar persona
          </Button>
        </div>
        {errors?.general && (
          <p role="alert" className="text-error text-xs">
            {errors.general[0]}
          </p>
        )}
      </form>

      {created && (
        <p className="text-text-base text-xs" aria-live="polite">
          {personaName(created)} pronta a usar.{" "}
          <Link href={personaSimulatorHref(created)} className={personaStyles.link}>
            Abrir no simulador
          </Link>
        </p>
      )}
    </div>
  );
}
