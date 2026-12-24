"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { SectionTitle, MutedText } from "@/components/ui/Typography";
import { logger } from "@/lib/logger";

export interface RouteErrorStateProps {
  error: Error & { digest?: string };
  reset: () => void;
  /** Area that failed, used in the title and in the log (e.g. "os fretes"). */
  title: string;
  /** Identifies the route segment in the logs. */
  scope: string;
}

/**
 * Body of the dashboard `error.tsx` boundaries: logs the error once and offers a retry.
 * The raw error message is not shown — in production Next.js replaces it anyway;
 * the digest lets support find the matching server log.
 */
export function RouteErrorState({ error, reset, title, scope }: Readonly<RouteErrorStateProps>) {
  useEffect(() => {
    logger.error(`Route error in ${scope}`, error, { scope });
  }, [error, scope]);

  return (
    <div
      role="alert"
      className="bg-surface flex h-full min-h-0 w-full flex-1 flex-col items-center justify-center gap-4 p-6"
    >
      <SectionTitle className="text-center">{title}</SectionTitle>
      <MutedText className="text-center text-xs">
        Não foi possível carregar esta secção. Tente novamente dentro de instantes.
        {error.digest ? ` (código: ${error.digest})` : null}
      </MutedText>
      <Button variant="primary" size="sm" rounded="full" onClick={() => reset()}>
        Tentar novamente
      </Button>
    </div>
  );
}
