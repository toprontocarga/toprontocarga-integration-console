"use client";

import { useQuery } from "@tanstack/react-query";
import { FREIGHT_STATUS_POLL_MS } from "../constants";
import {
  freightStatusFailureSchema,
  freightStatusSnapshotSchema,
} from "../schemas/freight-actions.schema";

export interface FreightStatusSnapshot {
  status: string;
  updatedAt: string;
}

async function fetchFreightStatus(reference: string): Promise<FreightStatusSnapshot> {
  const response = await fetch(`/api/freights/${encodeURIComponent(reference)}/status`, {
    cache: "no-store",
  });
  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const failure = freightStatusFailureSchema.safeParse(body);
    throw new Error(
      failure.success ? failure.data.message : "Não foi possível ver o estado do frete.",
    );
  }
  return freightStatusSnapshotSchema.parse(body);
}

/** Status of a freight, polled every 5 s from the console's Route Handler. */
export function useFreightStatus(reference: string, initial: FreightStatusSnapshot) {
  return useQuery({
    queryKey: ["freight-status", reference],
    queryFn: () => fetchFreightStatus(reference),
    initialData: initial,
    refetchInterval: FREIGHT_STATUS_POLL_MS,
    staleTime: FREIGHT_STATUS_POLL_MS,
  });
}
