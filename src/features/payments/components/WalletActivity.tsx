import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Card } from "@/components/ui/Card";
import { MutedText, SectionTitle } from "@/components/ui/Typography";
import { ROUTES } from "@/constants/routes";
import {
  UserIdentity,
  type DevUser,
  type DevUserDeposit,
  type DevUserWallet,
  type DevUserWithdrawal,
} from "@/features/users";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { simulateDeposit } from "../actions/simulate-deposit";
import { simulatePayout } from "../actions/simulate-payout";
import {
  CONFIRMABLE_DEPOSIT_STATUSES,
  DEPOSIT_STATUS_LABELS,
  FAILABLE_DEPOSIT_STATUSES,
  SIMULATABLE_WITHDRAWAL_STATUS,
  WALLET_STATUS_LABELS,
  WITHDRAWAL_STATUS_LABELS,
} from "../constants";
import { paymentStyles } from "./payments.styles";
import { SimulationButtons } from "./SimulationButtons";
import type { SimulationOutcome } from "./simulation.types";

function depositOutcomes(deposit: DevUserDeposit): SimulationOutcome[] {
  const outcomes: SimulationOutcome[] = [];
  if (CONFIRMABLE_DEPOSIT_STATUSES.includes(deposit.status)) {
    outcomes.push({ value: "CONFIRMED", label: "Confirmar", variant: "primary" });
  }
  if (FAILABLE_DEPOSIT_STATUSES.includes(deposit.status)) {
    outcomes.push({ value: "FAILED", label: "Falhar", variant: "outline" });
  }
  return outcomes;
}

function DepositActions({ deposit }: Readonly<{ deposit: DevUserDeposit }>) {
  const outcomes = depositOutcomes(deposit);
  // A deposit only gets its payment reference once the provider issues it
  if (!deposit.reference || outcomes.length === 0) return null;
  return (
    <SimulationButtons
      action={simulateDeposit}
      fields={{ reference: deposit.reference }}
      outcomes={outcomes}
      subject={`carregamento ${deposit.reference}`}
    />
  );
}

function WithdrawalActions({ withdrawal }: Readonly<{ withdrawal: DevUserWithdrawal }>) {
  if (withdrawal.status === "PENDING_APPROVAL") {
    return (
      <ButtonLink
        href={`${ROUTES.approvals}?queue=withdrawals`}
        variant="outline"
        size="sm"
        rounded="md"
      >
        Aprovar
      </ButtonLink>
    );
  }
  if (withdrawal.status !== SIMULATABLE_WITHDRAWAL_STATUS) return null;
  return (
    <SimulationButtons
      action={simulatePayout}
      fields={{ withdrawalId: withdrawal.id }}
      outcomes={[
        { value: "COMPLETED", label: "Concluir", variant: "primary" },
        { value: "FAILED", label: "Falhar", variant: "outline" },
      ]}
      subject={`levantamento de ${formatCurrency(withdrawal.amountCents)}`}
    />
  );
}

function DepositTable({ deposits }: Readonly<{ deposits: DevUserDeposit[] }>) {
  if (deposits.length === 0) return <MutedText>Sem carregamentos.</MutedText>;
  return (
    <div className={paymentStyles.tableWrapper}>
      <table className={paymentStyles.table}>
        <caption className="sr-only">Últimos carregamentos</caption>
        <thead>
          <tr>
            <th className={paymentStyles.th}>Referência</th>
            <th className={paymentStyles.th}>Valor</th>
            <th className={paymentStyles.th}>Estado</th>
            <th className={paymentStyles.th}>Criado</th>
            <th className={paymentStyles.th}>
              <span className="sr-only">Ações</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {deposits.map((deposit) => (
            <tr key={deposit.id}>
              <td className={`${paymentStyles.td} ${paymentStyles.mono}`}>
                {deposit.reference ?? "—"}
              </td>
              <td className={paymentStyles.td}>{formatCurrency(deposit.amountCents)}</td>
              <td className={paymentStyles.td}>
                {DEPOSIT_STATUS_LABELS[deposit.status] ?? deposit.status}
              </td>
              <td className={paymentStyles.td}>{formatDateTime(deposit.createdAt)}</td>
              <td className={paymentStyles.td}>
                <DepositActions deposit={deposit} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function WithdrawalTable({ withdrawals }: Readonly<{ withdrawals: DevUserWithdrawal[] }>) {
  if (withdrawals.length === 0) return <MutedText>Sem levantamentos.</MutedText>;
  return (
    <div className={paymentStyles.tableWrapper}>
      <table className={paymentStyles.table}>
        <caption className="sr-only">Últimos levantamentos</caption>
        <thead>
          <tr>
            <th className={paymentStyles.th}>Valor</th>
            <th className={paymentStyles.th}>Taxa</th>
            <th className={paymentStyles.th}>Estado</th>
            <th className={paymentStyles.th}>Criado</th>
            <th className={paymentStyles.th}>
              <span className="sr-only">Ações</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {withdrawals.map((withdrawal) => (
            <tr key={withdrawal.id}>
              <td className={paymentStyles.td}>{formatCurrency(withdrawal.amountCents)}</td>
              <td className={paymentStyles.td}>{formatCurrency(withdrawal.feeCents)}</td>
              <td className={paymentStyles.td}>
                {WITHDRAWAL_STATUS_LABELS[withdrawal.status] ?? withdrawal.status}
                {withdrawal.failureReason && (
                  <MutedText className="block">{withdrawal.failureReason}</MutedText>
                )}
              </td>
              <td className={paymentStyles.td}>{formatDateTime(withdrawal.createdAt)}</td>
              <td className={paymentStyles.td}>
                <WithdrawalActions withdrawal={withdrawal} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Balance({ label, cents }: Readonly<{ label: string; cents: number }>) {
  return (
    <div className={paymentStyles.balance}>
      <MutedText>{label}</MutedText>
      <span className="text-text-base text-sm font-semibold">{formatCurrency(cents)}</span>
    </div>
  );
}

export interface WalletActivityProps {
  user: DevUser & { wallet: DevUserWallet };
}

/** A test account's wallet with its last five top-ups and withdrawals, ready to simulate. */
export function WalletActivity({ user }: Readonly<WalletActivityProps>) {
  const { wallet } = user;
  return (
    <Card className={paymentStyles.walletCard}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <UserIdentity user={user} />
        <Badge variant={wallet.status === "ACTIVE" ? "success" : "warning"}>
          Carteira {WALLET_STATUS_LABELS[wallet.status]?.toLowerCase() ?? wallet.status}
        </Badge>
      </div>
      <div className={paymentStyles.balances}>
        <Balance label="Saldo" cents={wallet.balanceCents} />
        <Balance label="Cativo" cents={wallet.heldCents} />
        <Balance label="Disponível" cents={wallet.availableCents} />
      </div>
      <section className="flex flex-col gap-2">
        <SectionTitle as="h3">Últimos carregamentos</SectionTitle>
        <DepositTable deposits={wallet.recentDeposits} />
      </section>
      <section className="flex flex-col gap-2">
        <SectionTitle as="h3">Últimos levantamentos</SectionTitle>
        <WithdrawalTable withdrawals={wallet.recentWithdrawals} />
      </section>
    </Card>
  );
}
