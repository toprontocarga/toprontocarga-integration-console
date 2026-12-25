"use client";

import { useActionState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { ActionResult, ActionState } from "@/lib/actions/action-result";
import { driverSimStyles } from "./driver-simulator.styles";

export interface DeliveryFormProps {
  action: (previous: ActionState<null>, formData: FormData) => Promise<ActionResult<null>>;
  recipientName: string;
  /** Heavy freight: the POD needs the code the recipient got by SMS. */
  needsCode: boolean;
  /** The code found in the outbox, already filled in. */
  deliveryCode: string | null;
}

/** Proof of delivery as the driver: who received and, when asked, the delivery code. */
export function DeliveryForm({
  action,
  recipientName,
  needsCode,
  deliveryCode,
}: Readonly<DeliveryFormProps>) {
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
    <form action={formAction} className="flex w-full flex-col gap-2" aria-label="Prova de entrega">
      <div className={driverSimStyles.formRow}>
        <Input
          name="recipientName"
          label="Recebido por"
          defaultValue={recipientName}
          error={errors?.recipientName?.[0]}
          required
        />
        {needsCode && (
          <Input
            name="deliveryCode"
            label="Código de entrega"
            inputMode="numeric"
            defaultValue={deliveryCode ?? ""}
            placeholder="Da caixa de saída"
            error={errors?.deliveryCode?.[0]}
            required
          />
        )}
        <Button type="submit" size="md" fullWidth={false} isLoading={isPending}>
          Entregar
        </Button>
      </div>
      {needsCode && !deliveryCode && (
        <p className="text-text-muted text-xs">
          O código ainda não está na caixa de saída: o backend envia-o ao destinatário quando a
          viagem começa.
        </p>
      )}
      {errors?.general && (
        <p role="alert" className="text-error text-xs">
          {errors.general[0]}
        </p>
      )}
    </form>
  );
}
