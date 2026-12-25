import Link from "next/link";
import { ActionButton } from "@/components/ui/ActionButton";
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
import { userHref } from "@/features/users";
import { formatCurrency } from "@/lib/utils";
import { confirmReceipt, rateDriver, sendCustomerChatMessage } from "../actions/customer-trip";
import type { CustomerTrip } from "../types";
import { customerSimStyles } from "./customer-simulator.styles";

const DELIVERED = ["delivered", "completed"];

function DeliveryCode({ trip }: Readonly<{ trip: CustomerTrip }>) {
  const { freight } = trip;
  if (!freight.deliveryCode) {
    return (
      <MutedText as="p">Este frete não pede código de entrega (só os de carga pesada).</MutedText>
    );
  }
  return (
    <div className="flex flex-col">
      <DetailRow
        label="Código de entrega"
        value={
          trip.deliveryCode ? (
            <span className={customerSimStyles.row}>
              <span className={customerSimStyles.mono}>{trip.deliveryCode}</span>
              <CopyCodeButton code={trip.deliveryCode} recipient={freight.recipientPhone} />
            </span>
          ) : (
            "Enviado ao destinatário quando a viagem começar"
          )
        }
      />
      <Link
        href={outboxHref({ to: freight.recipientPhone })}
        className={`${customerSimStyles.link} text-xs`}
      >
        Ver na caixa de saída
      </Link>
    </div>
  );
}

function RatingSection({ personaId, trip }: Readonly<{ personaId: string; trip: CustomerTrip }>) {
  const { rating } = trip;
  if (rating?.rating)
    return <MutedText as="p">Motorista avaliado com {rating.rating.stars} estrela(s).</MutedText>;
  if (rating && !rating.canRate) {
    return (
      <MutedText as="p">
        A avaliação já não está disponível ({rating.reason ?? "sem motivo"}).
      </MutedText>
    );
  }
  return (
    <RatingForm
      action={rateDriver.bind(null, personaId, trip.freight.id)}
      title="Avaliar o motorista"
    />
  );
}

/** The freight as the customer follows it: status, driver, code, receipt, chat and rating. */
export function CustomerTripPanel({
  personaId,
  trip,
}: Readonly<{ personaId: string; trip: CustomerTrip }>) {
  const { freight } = trip;
  const delivered = DELIVERED.includes(freight.status);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <div className={customerSimStyles.row}>
          <Link
            href={freightHref(freight.trackingCode)}
            className={`${customerSimStyles.link} ${customerSimStyles.mono}`}
          >
            {freight.trackingCode}
          </Link>
          <FreightStatusBadge status={freight.status} />
        </div>
        <FreightStatusWatcher
          reference={freight.id}
          initial={{ status: freight.status, updatedAt: freight.updatedAt }}
        />
        {!trip.isOwnFreight && (
          <MutedText as="p" role="alert" className="text-warning">
            Este frete não é desta persona: as ações como cliente vão ser recusadas.
          </MutedText>
        )}
      </div>
      <div className="flex flex-col">
        <DetailRow label="Preço" value={formatCurrency(freight.priceCents)} />
        <DetailRow
          label="Motorista"
          value={
            freight.driver ? (
              <Link href={userHref(freight.driver.userId)} className={customerSimStyles.link}>
                {freight.driver.name}
              </Link>
            ) : (
              "À procura de motorista"
            )
          }
        />
        <DetailRow
          label="Destinatário"
          value={`${freight.recipientName} (${freight.recipientPhone})`}
        />
      </div>
      <DeliveryCode trip={trip} />
      {freight.status === "delivered" && (
        <div>
          <ActionButton
            action={confirmReceipt.bind(null, personaId, freight.id)}
            size="sm"
            rounded="md"
            fullWidth={false}
          >
            Confirmar receção
          </ActionButton>
        </div>
      )}
      <section className={customerSimStyles.section} aria-labelledby="customer-chat-title">
        <SectionTitle id="customer-chat-title">Chat com o motorista</SectionTitle>
        <FreightChatPanel result={trip.chat} />
        {freight.driver && !delivered && (
          <ChatComposer
            action={sendCustomerChatMessage.bind(null, personaId, freight.id)}
            sideLabel="cliente"
          />
        )}
      </section>
      {delivered && (
        <section className={customerSimStyles.section} aria-labelledby="customer-rating-title">
          <SectionTitle id="customer-rating-title">Avaliação do motorista</SectionTitle>
          <RatingSection personaId={personaId} trip={trip} />
        </section>
      )}
    </div>
  );
}
