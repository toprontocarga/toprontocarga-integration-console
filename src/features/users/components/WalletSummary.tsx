import { ButtonLink } from "@/components/ui/ButtonLink";
import { DetailRow } from "@/components/ui/DetailRow";
import { formatCurrency } from "@/lib/utils";
import { WALLET_STATUS_LABELS } from "../constants";
import { paymentsHref } from "../links";
import type { DevUserWallet } from "../types";
import { userStyles } from "./users.styles";

export interface WalletSummaryProps {
  userId: string;
  wallet: DevUserWallet;
}

/** Balances of the wallet; the top-ups and withdrawals are simulated on the payments page. */
export function WalletSummary({ userId, wallet }: Readonly<WalletSummaryProps>) {
  return (
    <div className="flex flex-col gap-3">
      <div className={userStyles.details}>
        <DetailRow label="Estado" value={WALLET_STATUS_LABELS[wallet.status] ?? wallet.status} />
        <DetailRow label="Saldo" value={formatCurrency(wallet.balanceCents)} />
        <DetailRow label="Cativo" value={formatCurrency(wallet.heldCents)} />
        <DetailRow label="Disponível" value={formatCurrency(wallet.availableCents)} />
        <DetailRow label="Últimos carregamentos" value={wallet.recentDeposits.length} />
        <DetailRow label="Últimos levantamentos" value={wallet.recentWithdrawals.length} />
      </div>
      <ButtonLink
        href={paymentsHref(userId)}
        variant="outline"
        size="sm"
        rounded="md"
        fullWidth={false}
        className="self-start"
      >
        Ver movimentos e simular pagamentos
      </ButtonLink>
    </div>
  );
}
