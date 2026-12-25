import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { DetailRow } from "@/components/ui/DetailRow";
import { SectionTitle } from "@/components/ui/Typography";
import { DRIVER_STATUS_LABELS, userHref } from "@/features/users";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { DELIVERY_OPTION_LABELS, SERVICE_LEVEL_LABELS } from "../constants";
import type { FreightDetail } from "../types";
import { addressText } from "../utils";
import { freightStyles } from "./freights.styles";

function PanelCard({
  id,
  title,
  children,
}: Readonly<{ id: string; title: string; children: React.ReactNode }>) {
  return (
    <Card className={freightStyles.card}>
      <section className={freightStyles.section} aria-labelledby={id}>
        <SectionTitle id={id}>{title}</SectionTitle>
        <div className={freightStyles.details}>{children}</div>
      </section>
    </Card>
  );
}

function UserLink({
  party,
}: Readonly<{ party: { userId: string; name: string; phone: string | null } }>) {
  return (
    <Link href={userHref(party.userId)} className={freightStyles.link}>
      {party.phone ? `${party.name} (${party.phone})` : party.name}
    </Link>
  );
}

/** Who is involved, where the cargo goes and what it is. */
export function FreightOverview({ freight }: Readonly<{ freight: FreightDetail }>) {
  return (
    <div className={freightStyles.grid}>
      <PanelCard id="parties-title" title="Intervenientes">
        <DetailRow label="Cliente" value={<UserLink party={freight.sender} />} />
        <DetailRow
          label="Motorista"
          value={freight.driver ? <UserLink party={freight.driver} /> : "Ainda sem motorista"}
        />
        {freight.driver && (
          <DetailRow
            label="Estado do motorista"
            value={DRIVER_STATUS_LABELS[freight.driver.status] ?? freight.driver.status}
          />
        )}
        <DetailRow label="Veículo" value={freight.vehicle?.plate ?? "—"} />
        <DetailRow
          label="Destinatário"
          value={`${freight.recipientName} (${freight.recipientPhone})`}
        />
      </PanelCard>

      <PanelCard id="route-title" title="Percurso">
        <DetailRow label="Recolha" value={addressText(freight.pickup)} />
        <DetailRow label="Entrega" value={addressText(freight.dropoff)} />
        <DetailRow
          label="Coordenadas"
          value={`${freight.pickup.lat.toFixed(5)}, ${freight.pickup.lng.toFixed(5)} → ${freight.dropoff.lat.toFixed(5)}, ${freight.dropoff.lng.toFixed(5)}`}
        />
        <DetailRow
          label="Recolha agendada"
          value={freight.scheduledPickupAt ? formatDateTime(freight.scheduledPickupAt) : "—"}
        />
        <DetailRow label="Tentativas de matching" value={freight.matchingAttempts} />
      </PanelCard>

      <PanelCard id="cargo-title" title="Carga e serviço">
        <DetailRow label="Preço" value={formatCurrency(freight.priceCents)} />
        <DetailRow label="Tipo de veículo" value={freight.vehicleTypeCode} />
        <DetailRow label="Tipo de carga" value={freight.cargoTypeCode} />
        <DetailRow label="Tipo de envio" value={freight.shipmentTypeCode} />
        <DetailRow
          label="Peso e quantidade"
          value={`${freight.weightKg.toLocaleString("pt-AO")} kg · ${freight.quantity} volume(s)`}
        />
        <DetailRow
          label="Nível de serviço"
          value={SERVICE_LEVEL_LABELS[freight.serviceLevel] ?? freight.serviceLevel}
        />
        <DetailRow
          label="Opção de entrega"
          value={DELIVERY_OPTION_LABELS[freight.deliveryOption] ?? freight.deliveryOption}
        />
      </PanelCard>
    </div>
  );
}
