"use client";

import { ActionButton } from "@/components/ui/ActionButton";
import { MutedText } from "@/components/ui/Typography";
import type { ActionResult } from "@/lib/actions/action-result";
import { formatCurrency, formatTime } from "@/lib/utils";
import { OFFERS_POLL_MS } from "../constants";
import { useDriverOffers } from "../hooks/useDriverOffers";
import { driverSimStyles } from "./driver-simulator.styles";

export interface OffersPanelProps {
  personaId: string;
  /** Polling only while the driver is free and online. */
  enabled: boolean;
  /** `acceptOffer` bound to the persona. */
  accept: (freightId: string) => Promise<ActionResult<unknown>>;
}

/** Freights looking for a driver near the persona, refreshed every 5 s, each with "Aceitar". */
export function OffersPanel({ personaId, enabled, accept }: Readonly<OffersPanelProps>) {
  const { data, isError, error, isPending } = useDriverOffers(personaId, enabled);

  if (!enabled) {
    return <MutedText as="p">Fica online para receber ofertas.</MutedText>;
  }

  return (
    <div className="flex flex-col gap-2">
      <MutedText as="p" aria-live="polite">
        {data
          ? `Última verificação às ${formatTime(data.fetchedAt)} · atualiza a cada ${OFFERS_POLL_MS / 1000} s`
          : isPending
            ? "A procurar ofertas..."
            : null}
      </MutedText>
      {isError && (
        <MutedText as="p" role="alert" className="text-error">
          Não foi possível ver as ofertas: {error.message}
        </MutedText>
      )}
      {data && data.offers.length === 0 && (
        <MutedText as="p">
          Sem ofertas por perto. Cria um frete na app do cliente (ou no cliente simulado) com um
          veículo deste motorista e a recolha perto dele.
        </MutedText>
      )}
      {data && data.offers.length > 0 && (
        <ul className={driverSimStyles.list} aria-label="Ofertas de frete">
          {data.offers.map((offer) => (
            <li key={offer.freightId} className={driverSimStyles.offer}>
              <div className="flex flex-col">
                <span className={driverSimStyles.mono}>{offer.trackingCode}</span>
                <MutedText>
                  {formatCurrency(offer.priceCents)} · {offer.weightKg} kg · recolha a{" "}
                  {offer.distanceKm.toLocaleString("pt-AO", { maximumFractionDigits: 1 })} km
                </MutedText>
              </div>
              <ActionButton
                action={() => accept(offer.freightId)}
                size="sm"
                rounded="md"
                fullWidth={false}
                aria-label={`Aceitar o frete ${offer.trackingCode}`}
              >
                Aceitar
              </ActionButton>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
