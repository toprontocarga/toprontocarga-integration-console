"use client";

import { useActionState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { DetailRow } from "@/components/ui/DetailRow";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import type { ActionResult, ActionState } from "@/lib/actions/action-result";
import { formatTime } from "@/lib/utils";
import type { ReleasedRecovery } from "../actions/release-account-recovery";

export interface AccountRecoveryFormProps {
  /** `releaseAccountRecovery` bound to the customer. */
  action: (
    previous: ActionState<ReleasedRecovery>,
    formData: FormData,
  ) => Promise<ActionResult<ReleasedRecovery>>;
  customerName: string;
}

/** What support collects before releasing the code: new number, ID card and how it was checked. */
export function AccountRecoveryForm({ action, customerName }: Readonly<AccountRecoveryFormProps>) {
  const [state, formAction, isPending] = useActionState<ActionState<ReleasedRecovery>, FormData>(
    async (previous, formData) => {
      const result = await action(previous, formData);
      if (!result.error) toast.success(result.message);
      return result;
    },
    null,
  );
  const errors = state?.error;
  const released = state?.data;

  return (
    <div className="flex flex-col gap-4">
      <form
        action={formAction}
        className="flex flex-col gap-3"
        aria-label={`Recuperação de ${customerName}`}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            name="newPhone"
            type="tel"
            label="Número novo"
            placeholder="923 456 789"
            error={errors?.newPhone?.[0]}
            required
            minLength={9}
            autoComplete="off"
          />
          <Input
            name="identityDocumentNumber"
            label="Número do BI"
            placeholder="004567890LA041"
            error={errors?.identityDocumentNumber?.[0]}
            required
            minLength={5}
            maxLength={30}
            autoComplete="off"
          />
        </div>
        <Textarea
          name="verificationNote"
          label="Como foi confirmada a identidade"
          placeholder="Ex.: perguntas de segurança e foto do BI enviadas pelo cliente."
          error={errors?.verificationNote?.[0]}
          required
          minLength={10}
          maxLength={1000}
        />
        <div>
          <Button fullWidth={false} type="submit" size="sm" rounded="md" isLoading={isPending}>
            Enviar código ao número novo
          </Button>
        </div>
        {errors?.general && (
          <p role="alert" className="text-error text-xs">
            {errors.general[0]}
          </p>
        )}
      </form>

      {released && (
        <div className="border-border rounded-xl border px-4 py-2" aria-live="polite">
          <DetailRow label="Código enviado para" value={released.newPhone} />
          <DetailRow label="Válido até" value={formatTime(released.expiresAt)} />
          <DetailRow
            label="Documento"
            value={
              released.kycMatched
                ? "Confere com o KYC aprovado"
                : "Sem KYC aprovado: não foi comparado"
            }
          />
          <DetailRow
            label="Recuperação"
            value={<span className="font-mono text-[11px]">{released.recoveryId}</span>}
          />
        </div>
      )}
    </div>
  );
}
