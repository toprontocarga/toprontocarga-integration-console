"use client";

import { useActionState, useId, useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { MutedText } from "@/components/ui/Typography";
import type { ActionState } from "@/lib/actions/action-result";
import { FREE_WITHDRAWALS_LABEL, WALLET_LIMIT_FIELDS } from "../constants";
import type { WalletLimitsOverview, WalletLimitVersion } from "../types";
import { centsToKwanzasText, formatLimit } from "../utils";
import { settingsStyles } from "./settings.styles";
import type { SettingsFormAction } from "./settings.types";
import { FormError } from "./SettingsStates";

export interface WalletLimitsFormProps {
  overview: WalletLimitsOverview;
  /** Shown in the table caption, e.g. "Motorista". */
  walletLabel: string;
  action: SettingsFormAction<WalletLimitVersion>;
}

const FREE_WITHDRAWALS = "freeWithdrawalsPerWeek";

function initialValues(overview: WalletLimitsOverview): Record<string, string> {
  const { limits } = overview.configured;
  const values: Record<string, string> = {
    [FREE_WITHDRAWALS]:
      limits.freeWithdrawalsPerWeek === null ? "" : String(limits.freeWithdrawalsPerWeek),
  };
  for (const field of WALLET_LIMIT_FIELDS) {
    values[field.key] = centsToKwanzasText(limits.amountsCents[field.key]);
  }
  return values;
}

/** What a blank field means in that row. */
function placeholderFor(limit: (typeof WALLET_LIMIT_FIELDS)[number]): string {
  if (limit.required) return "0";
  return limit.providerCapped ? "Limite do provedor" : "Sem limite";
}

/**
 * Saves a new version of one wallet type's limits. Each row shows ours, the provider's and the
 * one in force (the stricter of both); the backend refuses anything above the provider's.
 */
export function WalletLimitsForm({
  overview,
  walletLabel,
  action,
}: Readonly<WalletLimitsFormProps>) {
  const idPrefix = useId();
  const [values, setValues] = useState(() => initialValues(overview));
  const [state, formAction, isPending] = useActionState<ActionState<WalletLimitVersion>, FormData>(
    async (previous, formData) => {
      const result = await action(previous, formData);
      if (!result.error) toast.success(result.message);
      return result;
    },
    null,
  );
  const errors = state?.error;
  const { configured, provider: providerCents, effective } = overview;
  const initial = initialValues(overview);
  const changed = Object.keys(initial).some((key) => (values[key] ?? "").trim() !== initial[key]);

  function field(name: string) {
    return {
      id: `${idPrefix}-${name}`,
      name,
      value: values[name] ?? "",
      onChange: (event: ChangeEvent<HTMLInputElement>) =>
        setValues((current) => ({ ...current, [name]: event.target.value })),
      error: errors?.[name]?.[0],
      inputMode: "numeric" as const,
      autoComplete: "off",
      className: settingsStyles.numberInput,
    };
  }

  const freeWithdrawals = field(FREE_WITHDRAWALS);

  return (
    <form action={formAction} aria-label={`Limites da carteira ${walletLabel}`}>
      <input type="hidden" name="expectedVersion" value={configured.version} />
      <div className="flex flex-col gap-3">
        <div className={settingsStyles.tableWrapper}>
          <table className={settingsStyles.table}>
            <caption className={settingsStyles.caption}>
              Limites e taxas da carteira {walletLabel}, em kwanzas
            </caption>
            <thead>
              <tr>
                <th scope="col" className={settingsStyles.th}>
                  Limite
                </th>
                <th scope="col" className={settingsStyles.th}>
                  Valor da TOPRONTO
                </th>
                <th scope="col" className={settingsStyles.th}>
                  Limite do provedor
                </th>
                <th scope="col" className={settingsStyles.th}>
                  Em vigor
                </th>
              </tr>
            </thead>
            <tbody>
              {WALLET_LIMIT_FIELDS.map((limit) => {
                const props = field(limit.key);
                return (
                  <tr key={limit.key}>
                    <th scope="row" className={settingsStyles.rowHeader}>
                      <label htmlFor={props.id}>{limit.label}</label>
                    </th>
                    <td className={settingsStyles.inputCell}>
                      <Input
                        {...props}
                        required={limit.required}
                        placeholder={placeholderFor(limit)}
                      />
                    </td>
                    <td className={settingsStyles.td}>
                      {limit.providerCapped
                        ? formatLimit(providerCents[limit.providerCapped])
                        : "—"}
                    </td>
                    <td className={settingsStyles.td}>
                      {formatLimit(effective.amountsCents[limit.key])}
                    </td>
                  </tr>
                );
              })}
              <tr>
                <th scope="row" className={settingsStyles.rowHeader}>
                  <label htmlFor={freeWithdrawals.id}>{FREE_WITHDRAWALS_LABEL}</label>
                </th>
                <td className={settingsStyles.inputCell}>
                  <Input {...freeWithdrawals} placeholder="Não se aplica" />
                </td>
                <td className={settingsStyles.td}>—</td>
                <td className={settingsStyles.td}>
                  {effective.freeWithdrawalsPerWeek ?? "Não se aplica"}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <MutedText as="p">
          Em branco = sem limite próprio: vale o do provedor, se existir. Quando há os dois, vale o
          mais baixo. As taxas são obrigatórias (0 = sem taxa).
        </MutedText>
        <FormError message={errors?.general?.[0]} />
        <div className={settingsStyles.footer}>
          <Button
            type="submit"
            size="sm"
            rounded="md"
            fullWidth={false}
            disabled={!changed}
            isLoading={isPending}
            loadingText="A gravar..."
          >
            Gravar versão {configured.version + 1}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            rounded="md"
            fullWidth={false}
            disabled={!changed || isPending}
            onClick={() => setValues(initial)}
          >
            Repor
          </Button>
          <MutedText>
            {configured.version === 0
              ? "Em vigor: valores iniciais do código (nenhuma versão gravada)."
              : `Em vigor: versão ${configured.version}.`}
          </MutedText>
        </div>
      </div>
    </form>
  );
}
