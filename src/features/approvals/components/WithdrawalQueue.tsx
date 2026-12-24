import { Card } from "@/components/ui/Card";
import { BodyText, MutedText } from "@/components/ui/Typography";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { decideWithdrawal } from "../actions/decide-withdrawal";
import { WITHDRAWAL_METHOD_LABELS } from "../constants";
import type { QueueResult, Withdrawal } from "../types";
import { approvalStyles } from "./approvals.styles";
import { QueueState } from "./QueueState";
import { ReviewDecision } from "./ReviewDecision";

/** Withdrawals above the auto-approval limit, waiting for finance (UC-CLI-22 2c), oldest first. */
export function WithdrawalQueue({ result }: Readonly<{ result: QueueResult<Withdrawal> }>) {
  return (
    <QueueState result={result} emptyMessage="Nenhum levantamento à espera de aprovação.">
      {(items) => (
        <ul className={approvalStyles.list}>
          {items.map((withdrawal) => {
            const amount = formatCurrency(withdrawal.amountCents);
            return (
              <li key={withdrawal.id}>
                <Card className={approvalStyles.card}>
                  <div className={approvalStyles.details}>
                    <BodyText className="font-semibold">{amount}</BodyText>
                    <div className={approvalStyles.meta}>
                      <MutedText>Taxa {formatCurrency(withdrawal.feeCents)}</MutedText>
                      <MutedText>
                        Débito total {formatCurrency(withdrawal.totalDebitCents)}
                      </MutedText>
                      <MutedText>Pedido a {formatDateTime(withdrawal.createdAt)}</MutedText>
                    </div>
                    <MutedText>
                      {WITHDRAWAL_METHOD_LABELS[withdrawal.destination.method] ??
                        withdrawal.destination.method}{" "}
                      · {withdrawal.destination.account} · {withdrawal.destination.holderName}
                    </MutedText>
                    <MutedText className="font-mono text-[11px] break-all">
                      {withdrawal.id}
                    </MutedText>
                  </div>
                  <div className={approvalStyles.decision}>
                    <ReviewDecision
                      action={decideWithdrawal.bind(null, withdrawal.id)}
                      subject={`levantamento de ${amount}`}
                      reasonMinLength={5}
                    />
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </QueueState>
  );
}
