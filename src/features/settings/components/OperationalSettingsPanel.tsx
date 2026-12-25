import { MutedText } from "@/components/ui/Typography";
import { updateOperationalSettings } from "../actions/update-operational-settings";
import type { LoadResult, OperationalSetting } from "../types";
import { groupOperationalSettings } from "../utils";
import { OperationalSettingsGroupForm } from "./OperationalSettingsGroupForm";
import { settingsStyles } from "./settings.styles";
import { LoadErrorState } from "./SettingsStates";

export interface OperationalSettingsPanelProps {
  result: LoadResult<OperationalSetting[]>;
}

/**
 * UC-ADM-12: matching, scheduling, proofs, documents, freight withdrawals and the other
 * parameters. Money withdrawals follow the wallet limits (UC-ADM-23), not these parameters.
 */
export function OperationalSettingsPanel({ result }: Readonly<OperationalSettingsPanelProps>) {
  if (result.status === "error") {
    return (
      <LoadErrorState title="Não foi possível carregar os parâmetros" message={result.message} />
    );
  }

  return (
    <div className={settingsStyles.panel}>
      <MutedText as="p">
        Todos têm um valor por omissão, por isso nenhum é obrigatório para as apps funcionarem. Um
        valor gravado aqui passa à frente do .env da API e aplica-se aos pedidos e eventos novos.
      </MutedText>
      {groupOperationalSettings(result.value).map((group) => (
        <OperationalSettingsGroupForm
          // A new key after each save remounts the form with the values the backend returned
          key={`${group.id}:${group.settings.map((setting) => setting.value).join(",")}`}
          group={group}
          action={updateOperationalSettings}
        />
      ))}
    </div>
  );
}
