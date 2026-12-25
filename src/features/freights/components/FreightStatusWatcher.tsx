"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { MutedText } from "@/components/ui/Typography";
import { FREIGHT_STATUS_POLL_MS } from "../constants";
import { useFreightStatus, type FreightStatusSnapshot } from "../hooks/useFreightStatus";
import { freightStatusLabel } from "../utils";

export interface FreightStatusWatcherProps {
  reference: string;
  /** The freight as the page rendered it. */
  initial: FreightStatusSnapshot;
}

/**
 * Watches the freight while the page is open: when the other side moves it (the app, the bot or
 * the other simulator), the page renders again on the server with the new state.
 */
export function FreightStatusWatcher({ reference, initial }: Readonly<FreightStatusWatcherProps>) {
  const router = useRouter();
  const { data, isError, error } = useFreightStatus(reference, initial);
  const refreshedFor = useRef(initial.updatedAt);

  useEffect(() => {
    if (data.updatedAt === initial.updatedAt || data.updatedAt === refreshedFor.current) return;
    refreshedFor.current = data.updatedAt;
    router.refresh();
  }, [data.updatedAt, initial.updatedAt, router]);

  return (
    <MutedText as="p" aria-live="polite" className={isError ? "text-error" : undefined}>
      {isError
        ? `Não foi possível ver o estado: ${error.message}`
        : `Estado: ${freightStatusLabel(data.status)} · verifica a cada ${FREIGHT_STATUS_POLL_MS / 1000} s`}
    </MutedText>
  );
}
