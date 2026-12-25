"use client";

import { useQuery } from "@tanstack/react-query";
import { OUTBOX_REFRESH_MS } from "../constants";
import { outboxFailureSchema, outboxSnapshotSchema } from "../schemas/outbox.schema";
import type { OutboxFilter, OutboxSnapshot } from "../types";
import { outboxQueryString } from "../utils";

export const outboxKeys = {
  all: ["outbox"] as const,
  list: (filter: OutboxFilter) => [...outboxKeys.all, outboxQueryString(filter)] as const,
};

async function fetchOutbox(filter: OutboxFilter): Promise<OutboxSnapshot> {
  const query = outboxQueryString(filter);
  const response = await fetch(query ? `/api/outbox?${query}` : "/api/outbox", {
    cache: "no-store",
  });
  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const failure = outboxFailureSchema.safeParse(body);
    throw new Error(
      failure.success ? failure.data.message : "Não foi possível atualizar a caixa de saída.",
    );
  }
  return outboxSnapshotSchema.parse(body);
}

/**
 * Outbox kept fresh by polling the console's Route Handler. A failed poll keeps the last list
 * (`data`) and reports the error, so a code already on screen never disappears.
 */
export function useOutboxMessages(filter: OutboxFilter, initialSnapshot?: OutboxSnapshot) {
  return useQuery({
    queryKey: outboxKeys.list(filter),
    queryFn: () => fetchOutbox(filter),
    initialData: initialSnapshot,
    initialDataUpdatedAt: initialSnapshot ? Date.parse(initialSnapshot.fetchedAt) : undefined,
    refetchInterval: OUTBOX_REFRESH_MS,
    staleTime: OUTBOX_REFRESH_MS,
  });
}
