import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { MutedText, SectionTitle } from "@/components/ui/Typography";
import { formatDateTime } from "@/lib/utils";
import type { FreightChatResult, FreightDetail } from "../types";
import { DeliveryPanel } from "./DeliveryPanel";
import { FreightChatPanel } from "./FreightChatPanel";
import { FreightOverview } from "./FreightOverview";
import { FreightPaymentsTable } from "./FreightPaymentsTable";
import { FreightStatusBadge } from "./FreightStatusBadge";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { StatusTimeline } from "./StatusTimeline";
import { freightStyles } from "./freights.styles";

function DetailSection({
  id,
  title,
  children,
}: Readonly<{ id: string; title: string; children: React.ReactNode }>) {
  return (
    <Card className={freightStyles.card}>
      <section className={freightStyles.section} aria-labelledby={id}>
        <SectionTitle id={id}>{title}</SectionTitle>
        {children}
      </section>
    </Card>
  );
}

export interface FreightDetailViewProps {
  freight: FreightDetail;
  chat: FreightChatResult;
}

/** One freight as support sees it: state, parties, route, history, payments, delivery and chat. */
export function FreightDetailView({ freight, chat }: Readonly<FreightDetailViewProps>) {
  return (
    <div className="flex flex-col gap-4">
      <Card className={freightStyles.card}>
        <div className={freightStyles.header}>
          <div className="flex flex-col gap-1">
            <div className={freightStyles.headerTitle}>
              <span className={freightStyles.trackingCode}>{freight.trackingCode}</span>
              <FreightStatusBadge status={freight.status} />
              {freight.hasOpenDispute && <Badge variant="error">Disputa aberta</Badge>}
              {freight.hasOpenIncident && <Badge variant="warning">Incidente aberto</Badge>}
            </div>
            <MutedText>
              Criado em {formatDateTime(freight.createdAt)} · atualizado em{" "}
              {formatDateTime(freight.updatedAt)}
            </MutedText>
            <MutedText className="font-mono text-[11px] break-all">{freight.id}</MutedText>
          </div>
          <RefreshButton />
        </div>
      </Card>

      <FreightOverview freight={freight} />

      <div className={freightStyles.grid}>
        <DetailSection id="history-title" title="Histórico de estados">
          <StatusTimeline entries={freight.statusHistory} />
        </DetailSection>
        <DetailSection id="delivery-title" title="Entrega">
          <DeliveryPanel freight={freight} />
        </DetailSection>
      </div>

      <DetailSection id="payments-title" title="Pagamentos">
        <FreightPaymentsTable payments={freight.payments} />
      </DetailSection>

      <DetailSection id="chat-title" title="Chat">
        <FreightChatPanel result={chat} />
      </DetailSection>
    </div>
  );
}
