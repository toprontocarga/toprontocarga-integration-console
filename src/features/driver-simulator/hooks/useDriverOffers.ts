"use client";

import { useQuery } from "@tanstack/react-query";
import { OFFERS_POLL_MS } from "../constants";
import { offersSnapshotSchema, routeFailureSchema } from "../schemas/driver-simulator-api.schema";
import type { DriverOffer } from "../types";

async function fetchOffers(
  personaId: string,
): Promise<{ offers: DriverOffer[]; fetchedAt: string }> {
  const response = await fetch(
    `/api/simulators/driver/offers?persona=${encodeURIComponent(personaId)}`,
    {
      cache: "no-store",
    },
  );
  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const failure = routeFailureSchema.safeParse(body);
    throw new Error(failure.success ? failure.data.message : "Não foi possível ver as ofertas.");
  }
  return offersSnapshotSchema.parse(body);
}

/** Offers near the persona, polled every 5 s while the page is open and the driver is free. */
export function useDriverOffers(personaId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["driver-offers", personaId],
    queryFn: () => fetchOffers(personaId),
    enabled,
    refetchInterval: OFFERS_POLL_MS,
    staleTime: OFFERS_POLL_MS,
  });
}
