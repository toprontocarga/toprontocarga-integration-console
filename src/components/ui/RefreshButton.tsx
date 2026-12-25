"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button } from "./Button";

/** Renders the page again on the server, with the freight as it is now. */
export function RefreshButton({ label = "Atualizar" }: Readonly<{ label?: string }>) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      rounded="lg"
      fullWidth={false}
      isLoading={isPending}
      loadingText="A atualizar…"
      leftIcon={<RefreshCw className="size-4" aria-hidden="true" />}
      onClick={() => startTransition(() => router.refresh())}
    >
      {label}
    </Button>
  );
}
