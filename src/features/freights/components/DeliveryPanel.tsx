import { ButtonLink } from "@/components/ui/ButtonLink";
import { DetailRow } from "@/components/ui/DetailRow";
import { MutedText } from "@/components/ui/Typography";
import { outboxHref } from "@/features/outbox";
import { formatDateTime } from "@/lib/utils";
import { DELIVERY_CODE_STATUS_LABELS, DELIVERY_PROOF_STATUS_LABELS } from "../constants";
import type { FreightDetail } from "../types";

/**
 * Delivery code and proof of delivery. The backend keeps only the state of the code; the code
 * itself went by SMS to the recipient, so the outbox shows it.
 */
export function DeliveryPanel({ freight }: Readonly<{ freight: FreightDetail }>) {
  const { deliveryCode, deliveryProof } = freight;
  return (
    <div className="flex flex-col gap-3">
      {deliveryCode ? (
        <div className="flex flex-col">
          <DetailRow
            label="Código de entrega"
            value={DELIVERY_CODE_STATUS_LABELS[deliveryCode.status] ?? deliveryCode.status}
          />
          <DetailRow label="Tentativas erradas" value={deliveryCode.attempts} />
          <DetailRow label="Reenvios" value={deliveryCode.resendCount} />
          <DetailRow label="Último envio" value={formatDateTime(deliveryCode.lastSentAt)} />
          <DetailRow
            label="Usado em"
            value={deliveryCode.usedAt ? formatDateTime(deliveryCode.usedAt) : "—"}
          />
        </div>
      ) : (
        <MutedText as="p">
          Sem código de entrega: o backend envia-o por SMS ao destinatário quando o motorista inicia
          a viagem, se o frete o exigir.
        </MutedText>
      )}
      <ButtonLink
        href={outboxHref({ to: freight.recipientPhone })}
        variant="outline"
        size="sm"
        rounded="md"
        fullWidth={false}
        className="self-start"
      >
        Ver o código na caixa de saída
      </ButtonLink>
      {deliveryProof && (
        <div className="flex flex-col">
          <DetailRow
            label="Prova de entrega"
            value={DELIVERY_PROOF_STATUS_LABELS[deliveryProof.status] ?? deliveryProof.status}
          />
          <DetailRow label="Entregue em" value={formatDateTime(deliveryProof.deliveredAt)} />
          <DetailRow
            label="Marcada para revisão"
            value={deliveryProof.flaggedForReview ? "Sim" : "Não"}
          />
        </div>
      )}
    </div>
  );
}
