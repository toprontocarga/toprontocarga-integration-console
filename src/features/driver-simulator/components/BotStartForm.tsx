"use client";

import { useActionState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { ActionResult, ActionState } from "@/lib/actions/action-result";
import type { BotSimulation } from "../types";
import { driverSimStyles } from "./driver-simulator.styles";

export interface BotStartFormProps {
  action: (
    previous: ActionState<BotSimulation>,
    formData: FormData,
  ) => Promise<ActionResult<BotSimulation>>;
}

/** Hands the persona to the backend's bot: it drives the whole trip without this tab. */
export function BotStartForm({ action }: Readonly<BotStartFormProps>) {
  const [state, formAction, isPending] = useActionState<ActionState<BotSimulation>, FormData>(
    async (previous, formData) => {
      const result = await action(previous, formData);
      if (!result.error) toast.success(result.message);
      return result;
    },
    null,
  );
  const errors = state?.error;

  return (
    <form action={formAction} className="flex flex-col gap-2" aria-label="Pôr o bot a conduzir">
      <div className={driverSimStyles.formRow}>
        <Input
          name="freightRef"
          label="Frete (opcional)"
          placeholder="TP-20261224-AB12CD"
          error={errors?.freightRef?.[0]}
          autoComplete="off"
        />
        <Input
          name="legSeconds"
          type="number"
          min={20}
          max={1800}
          label="Segundos por trajeto"
          placeholder="90"
          error={errors?.legSeconds?.[0]}
        />
        <Input
          name="pauseSeconds"
          type="number"
          min={0}
          max={600}
          label="Pausa por etapa (s)"
          placeholder="10"
          error={errors?.pauseSeconds?.[0]}
        />
      </div>
      <div>
        <Button
          type="submit"
          size="sm"
          rounded="md"
          variant="soft"
          fullWidth={false}
          isLoading={isPending}
        >
          Pôr o bot a conduzir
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
