"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import type { ActionResult, ActionState } from "@/lib/actions/action-result";
import type { GeoPoint } from "@/lib/geo";
import {
  ADDRESS_REFERENCE,
  DEFAULT_CARGO_DESCRIPTION,
  DEFAULT_RECIPIENT_NAME,
  DROPOFF_PRESETS,
  DROPOFF_STREET,
  PICKUP_STREET,
} from "../constants";
import type { CreatedOrder } from "../types";
import { customerSimulatorHref } from "../utils";
import { customerSimStyles } from "./customer-simulator.styles";

export interface FreightOrderFormProps {
  action: (
    previous: ActionState<CreatedOrder>,
    formData: FormData,
  ) => Promise<ActionResult<CreatedOrder>>;
  personaId: string;
  driverTerm: string;
  pickup: GeoPoint;
  dropoff: GeoPoint;
  vehicleTypeCode: string;
  weightKg: number;
  recipientPhone: string;
}

/** Quote and order a freight as the customer persona, made to reach the target driver. */
export function FreightOrderForm(props: Readonly<FreightOrderFormProps>) {
  const { action, personaId, driverTerm, pickup, vehicleTypeCode, weightKg, recipientPhone } =
    props;
  const router = useRouter();
  const [dropoff, setDropoff] = useState({
    lat: String(props.dropoff.lat),
    lng: String(props.dropoff.lng),
  });
  const [state, formAction, isPending] = useActionState<ActionState<CreatedOrder>, FormData>(
    async (previous, formData) => {
      const result = await action(previous, formData);
      if (!result.error) {
        toast.success(result.message);
        router.push(
          customerSimulatorHref({
            persona: personaId,
            driver: driverTerm,
            freight: result.data.trackingCode,
          }),
        );
      }
      return result;
    },
    null,
  );
  const errors = state?.error;
  const error = (field: string) => errors?.[field]?.[0];

  const choosePreset = (id: string) => {
    const preset = DROPOFF_PRESETS.find((item) => item.id === id);
    if (preset) setDropoff({ lat: String(preset.point.lat), lng: String(preset.point.lng) });
  };

  return (
    <form action={formAction} className="flex flex-col gap-3" aria-label="Criar frete como cliente">
      <input type="hidden" name="vehicleTypeCode" value={vehicleTypeCode} />
      <fieldset className={customerSimStyles.fieldset}>
        <legend className={customerSimStyles.legend}>
          Recolha (a cerca de 500 m do motorista)
        </legend>
        <div className={customerSimStyles.fields}>
          <Input
            name="pickupLat"
            type="number"
            step="any"
            label="Latitude de recolha"
            defaultValue={pickup.lat}
            error={error("pickupLat")}
            required
          />
          <Input
            name="pickupLng"
            type="number"
            step="any"
            label="Longitude de recolha"
            defaultValue={pickup.lng}
            error={error("pickupLng")}
            required
          />
          <Input
            name="pickupStreet"
            label="Rua de recolha"
            defaultValue={PICKUP_STREET}
            error={error("pickupStreet")}
            required
          />
          <Input
            name="pickupReference"
            label="Referência da recolha"
            defaultValue={ADDRESS_REFERENCE}
            error={error("pickupReference")}
            required
          />
        </div>
      </fieldset>
      <fieldset className={customerSimStyles.fieldset}>
        <legend className={customerSimStyles.legend}>Entrega</legend>
        <Select
          label="Destino conhecido"
          placeholder="A 3 km da recolha"
          options={DROPOFF_PRESETS.map((preset) => ({ value: preset.id, label: preset.label }))}
          onChange={(event) => choosePreset(event.target.value)}
          wrapperClassName="sm:max-w-xs"
        />
        <div className={customerSimStyles.fields}>
          <Input
            name="dropoffLat"
            type="number"
            step="any"
            label="Latitude de entrega"
            value={dropoff.lat}
            onChange={(event) => setDropoff((current) => ({ ...current, lat: event.target.value }))}
            error={error("dropoffLat")}
            required
          />
          <Input
            name="dropoffLng"
            type="number"
            step="any"
            label="Longitude de entrega"
            value={dropoff.lng}
            onChange={(event) => setDropoff((current) => ({ ...current, lng: event.target.value }))}
            error={error("dropoffLng")}
            required
          />
          <Input
            name="dropoffStreet"
            label="Rua de entrega"
            defaultValue={DROPOFF_STREET}
            error={error("dropoffStreet")}
            required
          />
          <Input
            name="dropoffReference"
            label="Referência da entrega"
            defaultValue={ADDRESS_REFERENCE}
            error={error("dropoffReference")}
            required
          />
        </div>
      </fieldset>
      <div className={customerSimStyles.fields}>
        <Input
          name="description"
          label="Carga"
          defaultValue={DEFAULT_CARGO_DESCRIPTION}
          error={error("description")}
          required
        />
        <Input
          name="weightKg"
          type="number"
          step="any"
          min={0}
          label="Peso (kg)"
          defaultValue={weightKg}
          error={error("weightKg")}
          required
        />
        <Input
          name="recipientName"
          label="Destinatário"
          defaultValue={DEFAULT_RECIPIENT_NAME}
          error={error("recipientName")}
          required
        />
        <Input
          name="recipientPhone"
          type="tel"
          label="Telefone do destinatário"
          defaultValue={recipientPhone}
          error={error("recipientPhone")}
          required
        />
      </div>
      <div>
        <Button type="submit" size="sm" rounded="md" fullWidth={false} isLoading={isPending}>
          Cotar e criar frete
        </Button>
      </div>
      {(errors?.general || errors?.vehicleTypeCode) && (
        <p role="alert" className="text-error text-xs">
          {errors.general?.[0] ?? errors.vehicleTypeCode?.[0]}
        </p>
      )}
    </form>
  );
}
