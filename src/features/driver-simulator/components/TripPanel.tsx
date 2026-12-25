import Link from "next/link";
import { DetailRow } from "@/components/ui/DetailRow";
import { MutedText, SectionTitle } from "@/components/ui/Typography";
import {
  ChatComposer,
  FreightChatPanel,
  FreightStatusBadge,
  FreightStatusWatcher,
  freightHref,
  RatingForm,
} from "@/features/freights";
import { CopyCodeButton, outboxHref } from "@/features/outbox";
import { DEFAULT_DRIVER_POSITION, type Persona } from "@/features/personas";
import { rateCustomer, sendDriverChatMessage } from "../actions/driver-chat";
import type { DriverTrip } from "../types";
import { currentLeg, isDelivered, tripSteps } from "../utils";
import { driverSimStyles } from "./driver-simulator.styles";
import { GpsReplayPanel } from "./GpsReplayPanel";
import { TripSteps } from "./TripSteps";

function RatingSection({ personaId, trip }: Readonly<{ personaId: string; trip: DriverTrip }>) {
  const { rating } = trip;
  if (rating?.rating) {
    return <MutedText as="p">Cliente avaliado com {rating.rating.stars} estrela(s).</MutedText>;
  }
  if (rating && !rating.canRate) {
    return (
      <MutedText as="p">
        A avaliação já não está disponível ({rating.reason ?? "sem motivo"}).
      </MutedText>
    );
  }
  return (
    <RatingForm
      action={rateCustomer.bind(null, personaId, trip.freight.id)}
      title="Avaliar o cliente"
    />
  );
}

/** The persona's trip: steps, GPS of the current leg, delivery code, chat and rating. */
export function TripPanel({ persona, trip }: Readonly<{ persona: Persona; trip: DriverTrip }>) {
  const { freight } = trip;
  const position = persona.driver?.position ?? DEFAULT_DRIVER_POSITION;
  const leg = currentLeg(freight.status, trip.arrived, {
    pickup: freight.pickup,
    dropoff: freight.dropoff,
  });
  const delivered = isDelivered(freight.status);

  return (
    <div className="flex flex-col gap-4">
      <div className={driverSimStyles.header}>
        <div className="flex flex-col gap-1">
          <div className={driverSimStyles.row}>
            <Link
              href={freightHref(freight.trackingCode)}
              className={`${driverSimStyles.link} ${driverSimStyles.mono}`}
            >
              {freight.trackingCode}
            </Link>
            <FreightStatusBadge status={freight.status} />
          </div>
          <FreightStatusWatcher
            reference={freight.id}
            initial={{ status: freight.status, updatedAt: freight.updatedAt }}
          />
        </div>
      </div>

      <TripSteps
        personaId={persona.userId}
        freight={freight}
        steps={tripSteps(freight.status, trip.arrived)}
        position={position}
        deliveryCode={trip.deliveryCode}
      />

      {leg && (
        <GpsReplayPanel
          key={`${leg.id}-${freight.id}`}
          personaId={persona.userId}
          from={position}
          to={leg.target}
          legLabel={leg.label}
        />
      )}

      {freight.deliveryCode && !delivered && (
        <div className="flex flex-col">
          <DetailRow
            label="Código de entrega"
            value={
              trip.deliveryCode ? (
                <span className={driverSimStyles.row}>
                  <span className={driverSimStyles.mono}>{trip.deliveryCode}</span>
                  <CopyCodeButton code={trip.deliveryCode} recipient={freight.recipientPhone} />
                </span>
              ) : (
                "Ainda não enviado"
              )
            }
          />
          <Link
            href={outboxHref({ to: freight.recipientPhone })}
            className={`${driverSimStyles.link} text-xs`}
          >
            Ver na caixa de saída
          </Link>
        </div>
      )}

      <section className={driverSimStyles.section} aria-labelledby="driver-chat-title">
        <SectionTitle id="driver-chat-title">Chat com o cliente</SectionTitle>
        <FreightChatPanel result={trip.chat} />
        {!delivered && (
          <ChatComposer
            action={sendDriverChatMessage.bind(null, persona.userId, freight.id)}
            sideLabel="motorista"
          />
        )}
      </section>

      {delivered && (
        <section className={driverSimStyles.section} aria-labelledby="driver-rating-title">
          <SectionTitle id="driver-rating-title">Avaliação do cliente</SectionTitle>
          <RatingSection personaId={persona.userId} trip={trip} />
        </section>
      )}
    </div>
  );
}
