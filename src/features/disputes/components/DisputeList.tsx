import Link from "next/link";
import { CircleAlert, Scale } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkTabs } from "@/components/ui/LinkTabs";
import { MutedText } from "@/components/ui/Typography";
import { freightHref } from "@/features/freights";
import { formatDateTime } from "@/lib/utils";
import { DISPUTE_STATUS_TABS } from "../constants";
import type { Dispute, DisputeFilter, DisputeListResult } from "../types";
import {
  disputeHref,
  disputeResolutionLabel,
  disputesHref,
  disputeStatusLabel,
  disputeStatusVariant,
  disputeTypeLabel,
} from "../utils";
import { disputeStyles } from "./disputes.styles";

/** Status tabs of the list; the filter lives in the URL. */
export function DisputeFilters({ filter }: Readonly<{ filter: DisputeFilter }>) {
  return (
    <LinkTabs
      label="Estado do ticket"
      variant="underline"
      size="sm"
      activeTab={filter.status ?? "all"}
      tabs={[
        { id: "all", label: "Todos", href: disputesHref() },
        ...DISPUTE_STATUS_TABS.map((status) => ({
          id: status.id,
          label: status.label,
          href: disputesHref({ status: status.id }),
        })),
      ]}
    />
  );
}

function DisputeRow({ dispute }: Readonly<{ dispute: Dispute }>) {
  return (
    <tr>
      <td className={disputeStyles.td}>
        <Link
          href={disputeHref(dispute.id)}
          className={`${disputeStyles.link} ${disputeStyles.mono}`}
        >
          {dispute.code}
        </Link>
      </td>
      <td className={disputeStyles.td}>
        <div className={disputeStyles.badges}>
          <Badge variant={disputeStatusVariant(dispute.status)}>
            {disputeStatusLabel(dispute.status)}
          </Badge>
          {dispute.isHighPriority && <Badge variant="error">Prioridade alta</Badge>}
        </div>
      </td>
      <td className={disputeStyles.td}>{disputeTypeLabel(dispute.type)}</td>
      <td className={disputeStyles.td}>
        <div className="flex flex-col">
          <span>{disputeResolutionLabel(dispute.preferredResolution)}</span>
          {!dispute.refundAvailable && <MutedText>Sem reembolso possível</MutedText>}
        </div>
      </td>
      <td className={disputeStyles.td}>
        <Link href={freightHref(dispute.freightId)} className={disputeStyles.link}>
          Ver frete
        </Link>
      </td>
      <td className={disputeStyles.td}>{formatDateTime(dispute.createdAt)}</td>
    </tr>
  );
}

export interface DisputeListProps {
  result: DisputeListResult;
  filter: DisputeFilter;
}

/** Tickets as the backend orders them: high priority first, then the oldest. */
export function DisputeList({ result, filter }: Readonly<DisputeListProps>) {
  if (result.status !== "ok") {
    return (
      <EmptyState
        icon={<CircleAlert className="size-6" aria-hidden="true" />}
        title={
          result.status === "invalid" ? "Filtro inválido" : "Não foi possível carregar as disputas"
        }
        description={result.message}
      />
    );
  }
  if (result.disputes.length === 0) {
    return (
      <EmptyState
        icon={<Scale className="size-6" aria-hidden="true" />}
        title="Sem disputas"
        description={
          filter.status
            ? "Nenhum ticket com este estado."
            : "Os tickets que os clientes abrirem depois da entrega aparecem aqui."
        }
      />
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <MutedText as="p">
        {result.total === result.disputes.length
          ? `${result.total} ${result.total === 1 ? "ticket" : "tickets"}.`
          : `Os primeiros ${result.disputes.length} de ${result.total} tickets.`}
      </MutedText>
      <div className={disputeStyles.tableWrapper}>
        <table className={disputeStyles.table}>
          <caption className="sr-only">Disputas</caption>
          <thead>
            <tr>
              <th className={disputeStyles.th}>Ticket</th>
              <th className={disputeStyles.th}>Estado</th>
              <th className={disputeStyles.th}>Problema</th>
              <th className={disputeStyles.th}>Pedido do cliente</th>
              <th className={disputeStyles.th}>Frete</th>
              <th className={disputeStyles.th}>Aberto em</th>
            </tr>
          </thead>
          <tbody>
            {result.disputes.map((dispute) => (
              <DisputeRow key={dispute.id} dispute={dispute} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
