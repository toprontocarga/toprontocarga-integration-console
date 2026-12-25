import { Card } from "@/components/ui/Card";
import { MutedText, SectionTitle } from "@/components/ui/Typography";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { acceptOffer } from "../actions/trip-steps";
import type { BotListResult, DriverSimulation } from "../types";
import { isInService } from "../utils";
import { BotPanel } from "./BotPanel";
import { DriverStatusPanel } from "./DriverStatusPanel";
import { DriverSupportPanel } from "./DriverSupportPanel";
import { OffersPanel } from "./OffersPanel";
import { TripPanel } from "./TripPanel";
import { driverSimStyles } from "./driver-simulator.styles";

function Panel({
  id,
  title,
  children,
}: Readonly<{ id: string; title: string; children: React.ReactNode }>) {
  return (
    <Card className={driverSimStyles.card}>
      <section className={driverSimStyles.section} aria-labelledby={id}>
        <SectionTitle id={id}>{title}</SectionTitle>
        {children}
      </section>
    </Card>
  );
}

export interface DriverSimulatorViewProps {
  simulation: DriverSimulation;
  bot: BotListResult;
}

/** The console as a driver: online, offers, the trip with GPS, chat, rating and support. */
export function DriverSimulatorView({ simulation, bot }: Readonly<DriverSimulatorViewProps>) {
  const { persona, status, trip } = simulation;
  const busy = trip ? isInService(trip.freight.status) : false;
  const online = status.status === "ok" && status.driver.status !== "OFFLINE";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <RefreshButton />
      </div>
      <div className={driverSimStyles.grid}>
        <Panel id="driver-status-title" title="Motorista">
          <DriverStatusPanel persona={persona} status={status} />
        </Panel>
        <Panel id="driver-offers-title" title="Ofertas">
          {busy ? (
            <MutedText as="p">Em viagem: as ofertas voltam quando a entrega terminar.</MutedText>
          ) : (
            <OffersPanel
              personaId={persona.userId}
              enabled={online}
              accept={acceptOffer.bind(null, persona.userId)}
            />
          )}
        </Panel>
      </div>
      <Panel id="driver-trip-title" title="Viagem">
        {simulation.tripError && (
          <MutedText as="p" role="alert" className="text-error">
            Não foi possível ver a viagem: {simulation.tripError}
          </MutedText>
        )}
        {trip ? (
          <TripPanel persona={persona} trip={trip} />
        ) : (
          !simulation.tripError && (
            <MutedText as="p">Sem viagem: aceita uma oferta para começar.</MutedText>
          )
        )}
      </Panel>
      <Panel id="driver-support-title" title="Suporte">
        <DriverSupportPanel personaId={persona.userId} support={simulation.support} />
      </Panel>
      <Panel id="driver-bot-title" title="Bot no backend">
        <BotPanel personaId={persona.userId} result={bot} />
      </Panel>
    </div>
  );
}
