"use client";

import { RouteErrorState } from "@/components/feedback";

export default function ConsoleError({
  error,
  reset,
}: Readonly<{ error: Error & { digest?: string }; reset: () => void }>) {
  return (
    <RouteErrorState
      error={error}
      reset={reset}
      scope="console"
      title="Ocorreu um erro na consola"
    />
  );
}
