"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { PageTitle, PageDescription } from "@/components/ui/Typography";
import { logger } from "@/lib/logger";
import { CircleAlert } from "lucide-react";

interface ErrorBoundaryProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorBoundary({ error, reset }: Readonly<ErrorBoundaryProps>) {
  useEffect(() => {
    logger.error("Unhandled application error", error, { scope: "root" });
  }, [error]);

  return (
    <main className="bg-surface-muted flex min-h-screen flex-col items-center justify-center px-6 py-12 text-center">
      <div className="border-border bg-surface w-full max-w-md rounded-2xl border p-8 shadow-xs">
        <div className="bg-error-light text-error mx-auto flex h-12 w-12 items-center justify-center rounded-full">
          <CircleAlert className="h-6 w-6" strokeWidth={1.5} aria-hidden="true" />
        </div>
        <PageTitle as="h1" className="mt-4">
          Ocorreu um erro inesperado
        </PageTitle>
        <PageDescription className="mt-2">
          Não foi possível concluir o carregamento desta página. Por favor, tente novamente.
        </PageDescription>
        <div className="mt-6 flex justify-center">
          <Button
            type="button"
            variant="primary"
            fullWidth={false}
            onClick={() => reset()}
            className="px-6"
          >
            Tentar novamente
          </Button>
        </div>
      </div>
    </main>
  );
}
