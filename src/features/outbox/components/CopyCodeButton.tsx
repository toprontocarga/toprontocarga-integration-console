"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { logger } from "@/lib/logger";

export interface CopyCodeButtonProps {
  code: string;
  /** Who got the code, for the accessible name: "Copiar código 123456 de +244923000111". */
  recipient: string;
}

/** Copies a verification or delivery code to the clipboard, so the team pastes it in the app. */
export function CopyCodeButton({ code, recipient }: Readonly<CopyCodeButtonProps>) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success(`Código ${code} copiado.`);
    } catch (error) {
      // Clipboard needs a secure context (https or localhost) and the user's permission
      logger.warn("Clipboard unavailable", { error: String(error) });
      toast.error("Não foi possível copiar. Seleciona o código e copia à mão.");
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      rounded="md"
      fullWidth={false}
      aria-label={`Copiar código ${code} de ${recipient}`}
      leftIcon={
        copied ? (
          <Check className="size-4" aria-hidden="true" />
        ) : (
          <Copy className="size-4" aria-hidden="true" />
        )
      }
      onClick={() => void handleCopy()}
    >
      {copied ? "Copiado" : "Copiar"}
    </Button>
  );
}
