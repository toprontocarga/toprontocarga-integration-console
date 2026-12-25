"use client";

import { useActionState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { ActionResult, ActionState } from "@/lib/actions/action-result";
import type { GeoPoint } from "@/lib/geo";
import { driverSimStyles } from "./driver-simulator.styles";

export interface PositionFormProps {
  action: (previous: ActionState<null>, formData: FormData) => Promise<ActionResult<null>>;
  position: GeoPoint;
}

/** Where the simulated driver is: the offers come from around this point. */
export function PositionForm({ action, position }: Readonly<PositionFormProps>) {
  const [state, formAction, isPending] = useActionState<ActionState<null>, FormData>(
    async (previous, formData) => {
      const result = await action(previous, formData);
      if (!result.error) toast.success(result.message);
      return result;
    },
    null,
  );
  const errors = state?.error;

  return (
    <form action={formAction} className="flex flex-col gap-2" aria-label="Posição do motorista">
      <div className={driverSimStyles.formRow}>
        <Input
          name="lat"
          type="number"
          step="any"
          label="Latitude"
          defaultValue={position.lat}
          error={errors?.lat?.[0]}
          required
        />
        <Input
          name="lng"
          type="number"
          step="any"
          label="Longitude"
          defaultValue={position.lng}
          error={errors?.lng?.[0]}
          required
        />
        <Button type="submit" size="md" variant="outline" fullWidth={false} isLoading={isPending}>
          Definir posição
        </Button>
      </div>
      {errors?.general && (
        <p role="alert" className="text-error text-xs">
          {errors.general[0]}
        </p>
      )}
    </form>
  );
}
