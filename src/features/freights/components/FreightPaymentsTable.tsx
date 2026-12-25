import { MutedText } from "@/components/ui/Typography";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "../constants";
import type { FreightPayment } from "../types";
import { freightStyles } from "./freights.styles";

/** Money movements of the freight: hold at creation, capture or release, payout to the driver. */
export function FreightPaymentsTable({
  payments,
}: Readonly<{ payments: readonly FreightPayment[] }>) {
  if (payments.length === 0) return <MutedText>Sem movimentos de pagamento.</MutedText>;
  return (
    <div className={freightStyles.tableWrapper}>
      <table className={freightStyles.table}>
        <caption className="sr-only">Pagamentos do frete</caption>
        <thead>
          <tr>
            <th className={freightStyles.th}>Estado</th>
            <th className={freightStyles.th}>Método</th>
            <th className={freightStyles.th}>Valor</th>
            <th className={freightStyles.th}>Bruto</th>
            <th className={freightStyles.th}>Comissão</th>
            <th className={freightStyles.th}>Para o motorista</th>
            <th className={freightStyles.th}>Pago ao motorista</th>
            <th className={freightStyles.th}>Criado</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((payment) => (
            <tr key={payment.id}>
              <td className={freightStyles.td}>
                {PAYMENT_STATUS_LABELS[payment.status] ?? payment.status}
                {payment.failureReason && (
                  <MutedText className="block">{payment.failureReason}</MutedText>
                )}
              </td>
              <td className={freightStyles.td}>
                {PAYMENT_METHOD_LABELS[payment.method] ?? payment.method}
              </td>
              <td className={freightStyles.td}>{formatCurrency(payment.amountCents)}</td>
              <td className={freightStyles.td}>{formatCurrency(payment.grossCents)}</td>
              <td className={freightStyles.td}>{formatCurrency(payment.commissionCents)}</td>
              <td className={freightStyles.td}>{formatCurrency(payment.payoutCents)}</td>
              <td className={freightStyles.td}>
                {payment.paidOutAt ? formatDateTime(payment.paidOutAt) : "—"}
              </td>
              <td className={freightStyles.td}>{formatDateTime(payment.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
