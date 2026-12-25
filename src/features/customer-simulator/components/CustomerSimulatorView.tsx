import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { MutedText, SectionTitle } from "@/components/ui/Typography";
import { FreightStatusBadge } from "@/features/freights";
import type { Persona } from "@/features/personas";
import { createSimulatedFreight } from "../actions/create-freight";
import type { CustomerTripResult, RecentFreightsResult, TargetDriverResult } from "../types";
import { customerSimulatorHref, defaultWeightKg, proposeDropoff, proposePickup } from "../utils";
import { CustomerTripPanel } from "./CustomerTripPanel";
import { customerSimStyles } from "./customer-simulator.styles";
import { FreightOrderForm } from "./FreightOrderForm";
import { TargetDriverPanel } from "./TargetDriverPanel";

function Panel({
  id,
  title,
  children,
}: Readonly<{ id: string; title: string; children: React.ReactNode }>) {
  return (
    <Card className={customerSimStyles.card}>
      <section className={customerSimStyles.section} aria-labelledby={id}>
        <SectionTitle id={id}>{title}</SectionTitle>
        {children}
      </section>
    </Card>
  );
}

function OrderSection({
  persona,
  driverTerm,
  target,
}: Readonly<{ persona: Persona; driverTerm: string; target: TargetDriverResult }>) {
  if (target.status !== "ok") {
    return (
      <MutedText as="p">
        Escolhe o motorista alvo: a recolha fica perto dele e o veículo é o dele.
      </MutedText>
    );
  }
  const { driver } = target;
  if (!driver.position || !driver.vehicleTypeCode) {
    return (
      <MutedText as="p" role="alert" className="text-error">
        {driver.position
          ? "O motorista não tem veículo verificado: aprova o veículo antes de criar o frete."
          : "O motorista não tem posição: abre a app (ou o motorista simulado) e fica online."}
      </MutedText>
    );
  }
  const pickup = proposePickup(driver.position);
  return (
    <FreightOrderForm
      action={createSimulatedFreight.bind(null, persona.userId)}
      personaId={persona.userId}
      driverTerm={driverTerm}
      pickup={pickup}
      dropoff={proposeDropoff(pickup)}
      vehicleTypeCode={driver.vehicleTypeCode}
      weightKg={defaultWeightKg(driver.capacityKg)}
      recipientPhone={persona.phone ?? ""}
    />
  );
}

function RecentFreights({
  persona,
  driverTerm,
  result,
}: Readonly<{ persona: Persona; driverTerm?: string; result: RecentFreightsResult }>) {
  if (result.status === "error") {
    return (
      <MutedText as="p" role="alert" className="text-error">
        {result.message}
      </MutedText>
    );
  }
  if (result.freights.length === 0)
    return <MutedText as="p">Esta persona ainda não criou fretes.</MutedText>;
  return (
    <ul className={customerSimStyles.list} aria-label="Fretes da persona">
      {result.freights.map((freight) => (
        <li key={freight.id} className={customerSimStyles.item}>
          <span className={customerSimStyles.row}>
            <span className={customerSimStyles.mono}>{freight.trackingCode}</span>
            <FreightStatusBadge status={freight.status} />
          </span>
          <Link
            href={customerSimulatorHref({
              persona: persona.userId,
              driver: driverTerm,
              freight: freight.trackingCode,
            })}
            className={customerSimStyles.link}
          >
            Acompanhar
          </Link>
        </li>
      ))}
    </ul>
  );
}

export interface CustomerSimulatorViewProps {
  persona: Persona;
  driverPersonas: readonly Persona[];
  driverTerm?: string;
  target: TargetDriverResult;
  trip: CustomerTripResult | null;
  recent: RecentFreightsResult;
}

/** The console as a customer: a freight made for one driver, followed until the rating. */
export function CustomerSimulatorView(props: Readonly<CustomerSimulatorViewProps>) {
  const { persona, driverPersonas, driverTerm, target, trip, recent } = props;
  return (
    <div className="flex flex-col gap-4">
      <div className={customerSimStyles.grid}>
        <Panel id="target-driver-title" title="Motorista alvo">
          <TargetDriverPanel
            personaId={persona.userId}
            term={driverTerm}
            result={target}
            driverPersonas={driverPersonas}
          />
        </Panel>
        <Panel id="recent-freights-title" title="Fretes da persona">
          <RecentFreights persona={persona} driverTerm={driverTerm} result={recent} />
        </Panel>
      </div>
      {trip && (
        <Panel id="customer-trip-title" title="Frete em curso">
          {trip.status === "ok" ? (
            <CustomerTripPanel personaId={persona.userId} trip={trip.trip} />
          ) : (
            <MutedText as="p" role="alert" className="text-error">
              {trip.status === "not-found" ? "Frete não encontrado." : trip.message}
            </MutedText>
          )}
        </Panel>
      )}
      <Panel id="order-title" title="Criar frete">
        <OrderSection persona={persona} driverTerm={driverTerm ?? ""} target={target} />
      </Panel>
    </div>
  );
}
