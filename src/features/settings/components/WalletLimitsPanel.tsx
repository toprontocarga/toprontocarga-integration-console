import { Card } from "@/components/ui/Card";
import { LinkTabs } from "@/components/ui/LinkTabs";
import { MutedText } from "@/components/ui/Typography";
import { ROUTES } from "@/constants/routes";
import { updateWalletLimits } from "../actions/update-wallet-limits";
import { WALLET_TYPES } from "../constants";
import type { LoadResult, WalletLimitsOverview, WalletLimitVersion, WalletType } from "../types";
import { settingsStyles } from "./settings.styles";
import { LoadErrorState } from "./SettingsStates";
import { WalletLimitsForm } from "./WalletLimitsForm";
import { WalletLimitsHistory } from "./WalletLimitsHistory";

export interface WalletLimitsPanelProps {
  walletType: WalletType;
  overview: LoadResult<WalletLimitsOverview[]>;
  history: LoadResult<WalletLimitVersion[]>;
}

function CurrentLimits({
  walletType,
  walletLabel,
  overview,
}: Readonly<{
  walletType: WalletType;
  walletLabel: string;
  overview: LoadResult<WalletLimitsOverview[]>;
}>) {
  if (overview.status === "error") {
    return (
      <LoadErrorState title="Não foi possível carregar os limites" message={overview.message} />
    );
  }
  const current = overview.value.find((entry) => entry.walletType === walletType);
  if (!current) {
    return (
      <LoadErrorState
        title="Tipo de carteira sem limites"
        message={`O backend não devolveu limites para a carteira ${walletLabel}.`}
      />
    );
  }
  return (
    <Card className={settingsStyles.card}>
      <WalletLimitsForm
        // Remounts with the saved values after each new version
        key={`${walletType}:${current.configured.version}`}
        overview={current}
        walletLabel={walletLabel}
        action={updateWalletLimits.bind(null, walletType)}
      />
    </Card>
  );
}

/** UC-ADM-23: limits and fees of the TOPRONTO PAY wallets, one type at a time. */
export function WalletLimitsPanel({
  walletType,
  overview,
  history,
}: Readonly<WalletLimitsPanelProps>) {
  const walletLabel = WALLET_TYPES.find((type) => type.id === walletType)?.label ?? walletType;
  const tabs = WALLET_TYPES.map((type) => ({
    id: type.id,
    label: type.label,
    href: `${ROUTES.settings}?tab=wallet-limits&wallet=${type.id}`,
  }));
  return (
    <div className={settingsStyles.panel}>
      <MutedText as="p">
        Sem nenhuma versão gravada valem os valores iniciais do código, por isso as carteiras
        funcionam sem configuração. Cada gravação cria uma versão nova; quem estiver a ver uma
        versão antiga recebe um erro em vez de a sobrepor.
      </MutedText>
      <LinkTabs tabs={tabs} activeTab={walletType} label="Tipo de carteira" variant="segmented" />
      {walletType === "DRIVER" && (
        <MutedText as="p">
          A app do motorista calcula o levantamento com os parâmetros operacionais «Levantamentos do
          motorista» (UC-MOT-18), não com estes limites.
        </MutedText>
      )}
      <CurrentLimits walletType={walletType} walletLabel={walletLabel} overview={overview} />
      <WalletLimitsHistory result={history} />
    </div>
  );
}
