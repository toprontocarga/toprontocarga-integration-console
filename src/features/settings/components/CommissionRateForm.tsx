"use client";

import { useActionState, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { ActionState } from "@/lib/actions/action-result";
import type { CommissionRate } from "../types";
import { rateToPercent } from "../utils";
import { settingsStyles } from "./settings.styles";
import type { SettingsFormAction } from "./settings.types";
import { FormError } from "./SettingsStates";

export interface CommissionRateFormProps {
  commission: CommissionRate;
  action: SettingsFormAction<CommissionRate>;
}

/** "12,5" as typed in Angola; `null` if it is not a number. */
function parsePercent(text: string): number | null {
  const value = Number(text.trim().replace(",", "."));
  return text.trim() === "" || Number.isNaN(value) ? null : value;
}

/** Changes the platform commission, typed as a percentage. */
export function CommissionRateForm({ commission, action }: Readonly<CommissionRateFormProps>) {
  const current = rateToPercent(commission.commissionRate);
  const [percent, setPercent] = useState(() => String(current).replace(".", ","));
  const [state, formAction, isPending] = useActionState<ActionState<CommissionRate>, FormData>(
    async (previous, formData) => {
      const result = await action(previous, formData);
      if (!result.error) toast.success(result.message);
      return result;
    },
    null,
  );
  const errors = state?.error;
  const unchanged = parsePercent(percent) === current;

  return (
    <form action={formAction} aria-label="Comissão da plataforma" className="flex flex-col gap-3">
      <Input
        name="percent"
        label="Nova comissão (%)"
        inputMode="decimal"
        autoComplete="off"
        required
        value={percent}
        onChange={(event) => setPercent(event.target.value)}
        error={errors?.percent?.[0]}
        wrapperClassName="max-w-xs"
      />
      <FormError message={errors?.general?.[0]} />
      <div className={settingsStyles.footer}>
        <Button
          type="submit"
          size="sm"
          rounded="md"
          fullWidth={false}
          disabled={unchanged}
          isLoading={isPending}
          loadingText="A gravar..."
        >
          Gravar comissão
        </Button>
      </div>
    </form>
  );
}
