"use client";

import { useState } from "react";
import type { ActionErrors } from "@/lib/actions/action-result";
import { Button } from "@/components/ui/Button";
import { MutedText } from "@/components/ui/Typography";
import { useCatalogForm } from "../hooks/useCatalogForm";
import type { CatalogChange } from "../types";
import { catalogStyles } from "./catalog.styles";
import type { CatalogFormAction } from "./catalog.types";
import { FormError } from "./CatalogStates";

export interface CatalogStateButtonProps {
  /** Bound to the item and to the state it moves to: `setXActive.bind(null, code, !isActive)`. */
  action: CatalogFormAction<CatalogChange>;
  /** The state the item is in now. */
  isActive: boolean;
  /** Name of the item, for the button's accessible name. */
  subject: string;
  /**
   * Known consequence of deactivating, asked before the request (`confirm: true` goes with it).
   * The backend can also ask for it (an error on `confirm`).
   */
  deactivationWarning?: string;
}

/** Activates or deactivates one item, asking first when the backend wants a confirmation. */
export function CatalogStateButton({
  action,
  isActive,
  subject,
  deactivationWarning,
}: Readonly<CatalogStateButtonProps>) {
  const [confirming, setConfirming] = useState(false);
  // The last answer stays in the action state: cancelling hides it instead of clearing it
  const [dismissed, setDismissed] = useState<ActionErrors | undefined>();
  const {
    errors: lastErrors,
    formAction,
    isPending,
  } = useCatalogForm(action, {
    onSuccess: () => setConfirming(false),
  });
  const errors = lastErrors === dismissed ? undefined : lastErrors;
  const backendConfirmation = errors?.confirm?.[0];
  const warning = backendConfirmation ?? (confirming ? deactivationWarning : undefined);
  const label = isActive ? "Desativar" : "Ativar";

  if (warning) {
    return (
      <form action={formAction} className={catalogStyles.confirm}>
        <input type="hidden" name="confirm" value="true" />
        <MutedText as="p" className="text-amber-800">
          {warning}
        </MutedText>
        <div className={catalogStyles.footer}>
          <Button
            type="submit"
            size="sm"
            rounded="md"
            variant="danger"
            fullWidth={false}
            isLoading={isPending}
            aria-label={`Desativar mesmo assim: ${subject}`}
          >
            Desativar mesmo assim
          </Button>
          <Button
            type="button"
            size="sm"
            rounded="md"
            variant="outline"
            fullWidth={false}
            disabled={isPending}
            onClick={() => {
              setConfirming(false);
              setDismissed(lastErrors);
            }}
          >
            Cancelar
          </Button>
        </div>
      </form>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-1">
      {isActive && deactivationWarning ? (
        <Button
          type="button"
          size="sm"
          rounded="md"
          variant="outline"
          fullWidth={false}
          onClick={() => setConfirming(true)}
          aria-label={`${label}: ${subject}`}
        >
          {label}
        </Button>
      ) : (
        <Button
          type="submit"
          size="sm"
          rounded="md"
          variant={isActive ? "outline" : "soft"}
          fullWidth={false}
          isLoading={isPending}
          aria-label={`${label}: ${subject}`}
        >
          {label}
        </Button>
      )}
      <FormError message={errors?.general?.[0]} />
    </form>
  );
}
