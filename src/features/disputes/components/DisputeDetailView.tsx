import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { DetailRow } from "@/components/ui/DetailRow";
import { MutedText, SectionTitle } from "@/components/ui/Typography";
import { freightHref, freightStatusLabel } from "@/features/freights";
import { userHref } from "@/features/users";
import { formatDateTime } from "@/lib/utils";
import { updateDisputeStatus } from "../actions/update-dispute-status";
import type { Dispute } from "../types";
import {
  disputeResolutionLabel,
  disputeStatusLabel,
  disputeStatusVariant,
  disputeTypeLabel,
  nextDisputeStatuses,
} from "../utils";
import { DisputeStatusForm } from "./DisputeStatusForm";
import { disputeStyles } from "./disputes.styles";

function DisputeDetails({ dispute }: Readonly<{ dispute: Dispute }>) {
  const row = { hasBorder: true, labelWidth: "w-40" };
  return (
    <div className={disputeStyles.details}>
      <DetailRow label="Problema" value={disputeTypeLabel(dispute.type)} {...row} />
      <DetailRow
        label="Pedido do cliente"
        value={disputeResolutionLabel(dispute.preferredResolution)}
        {...row}
      />
      <DetailRow
        label="Reembolso"
        value={dispute.refundAvailable ? "Possível" : "Não: o pagamento já foi capturado"}
        {...row}
      />
      <DetailRow
        label="Cliente"
        value={
          <Link href={userHref(dispute.customerId)} className={disputeStyles.link}>
            Ver a conta
          </Link>
        }
        {...row}
      />
      <DetailRow
        label="Frete"
        value={
          <Link href={freightHref(dispute.freightId)} className={disputeStyles.link}>
            Ver o frete ({freightStatusLabel(dispute.freightStatusAtOpening)} ao abrir)
          </Link>
        }
        {...row}
      />
      <DetailRow label="Aberto em" value={formatDateTime(dispute.createdAt)} {...row} />
      {dispute.inReviewAt && (
        <DetailRow label="Em análise desde" value={formatDateTime(dispute.inReviewAt)} {...row} />
      )}
      {dispute.resolvedAt && (
        <DetailRow label="Resolvido em" value={formatDateTime(dispute.resolvedAt)} {...row} />
      )}
    </div>
  );
}

function StatusHistory({ dispute }: Readonly<{ dispute: Dispute }>) {
  if (dispute.statusHistory.length === 0) {
    return <MutedText as="p">Ainda ninguém mexeu no ticket.</MutedText>;
  }
  return (
    <ol className={disputeStyles.timeline} aria-label="Histórico do ticket">
      {dispute.statusHistory.map((change) => (
        <li key={`${change.createdAt}-${change.toStatus}`} className={disputeStyles.timelineItem}>
          <span className={disputeStyles.timelineDot} aria-hidden="true" />
          <span className="text-xs font-semibold">
            {disputeStatusLabel(change.fromStatus)} → {disputeStatusLabel(change.toStatus)}
          </span>
          {change.note && <span className={disputeStyles.description}>{change.note}</span>}
          <MutedText className="text-[10.5px]">
            <time dateTime={change.createdAt}>{formatDateTime(change.createdAt)}</time>
          </MutedText>
        </li>
      ))}
    </ol>
  );
}

/** One ticket: what the customer reported, the evidence, the history and the next step. */
export function DisputeDetailView({ dispute }: Readonly<{ dispute: Dispute }>) {
  const nextStatuses = nextDisputeStatuses(dispute.status);
  return (
    <div className={disputeStyles.grid}>
      <Card className={disputeStyles.card}>
        <section className={disputeStyles.section} aria-labelledby="dispute-details-title">
          <div className="flex flex-wrap items-center gap-2">
            <SectionTitle id="dispute-details-title">Ticket</SectionTitle>
            <Badge variant={disputeStatusVariant(dispute.status)}>
              {disputeStatusLabel(dispute.status)}
            </Badge>
            {dispute.isHighPriority && <Badge variant="error">Prioridade alta</Badge>}
          </div>
          <DisputeDetails dispute={dispute} />
          <p className={disputeStyles.description}>{dispute.description}</p>
          {dispute.evidence.length > 0 && (
            <div className={disputeStyles.photos}>
              {dispute.evidence.map((item, index) => (
                <a
                  key={item.id}
                  href={item.photoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={disputeStyles.link}
                >
                  Prova {index + 1}
                </a>
              ))}
            </div>
          )}
        </section>
      </Card>
      <Card className={disputeStyles.card}>
        <section className={disputeStyles.section} aria-labelledby="dispute-history-title">
          <SectionTitle id="dispute-history-title">Histórico</SectionTitle>
          <StatusHistory dispute={dispute} />
          {dispute.resolutionNote && (
            <DetailRow label="Decisão" value={dispute.resolutionNote} labelWidth="w-24" />
          )}
          {nextStatuses.length > 0 ? (
            <DisputeStatusForm
              key={dispute.status}
              action={updateDisputeStatus.bind(null, dispute.id)}
              nextStatuses={nextStatuses}
            />
          ) : (
            <MutedText as="p">Ticket resolvido: o estado já não muda.</MutedText>
          )}
        </section>
      </Card>
    </div>
  );
}
