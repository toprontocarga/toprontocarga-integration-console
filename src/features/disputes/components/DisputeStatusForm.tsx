"use client";

import { useActionState, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import type { ActionResult, ActionState } from "@/lib/actions/action-result";
import { DISPUTE_NOTE_MAX_LENGTH, DISPUTE_STATUS_LABELS, type DisputeStatusId } from "../constants";

export interface DisputeStatusFormProps {
  /** Changes the ticket's state as the service admin (bound to the ticket). */
  action: (previous: ActionState<null>, formData: FormData) => Promise<ActionResult<null>>;
  /** States the ticket can move to from where it is now. */
  nextStatuses: readonly DisputeStatusId[];
}

/**
 * New state of the ticket with a note; resolving requires the decision taken (UC-CLI-32). The
 * fields are controlled so a refused change stays on screen to be fixed.
 */
export function DisputeStatusForm({ action, nextStatuses }: Readonly<DisputeStatusFormProps>) {
  const [status, setStatus] = useState<string>(nextStatuses[0] ?? "");
  const [note, setNote] = useState("");
  const [state, formAction, isPending] = useActionState<ActionState<null>, FormData>(
    async (previous, formData) => {
      const result = await action(previous, formData);
      if (!result.error) {
        toast.success(result.message);
        setNote("");
      }
      return result;
    },
    null,
  );
  const resolving = status === "RESOLVED";

  return (
    <form action={formAction} className="flex flex-col gap-3" aria-label="Mudar o estado do ticket">
      <Select
        name="status"
        label="Novo estado"
        options={nextStatuses.map((id) => ({ value: id, label: DISPUTE_STATUS_LABELS[id] ?? id }))}
        value={status}
        onChange={(event) => setStatus(event.target.value)}
        error={state?.error?.status?.[0]}
      />
      <Textarea
        name="note"
        label={resolving ? "Decisão tomada" : "Nota (opcional)"}
        placeholder={
          resolving
            ? "Reembolso parcial de 2 500 Kz pela caixa danificada."
            : "A verificar as fotografias com o motorista."
        }
        maxLength={DISPUTE_NOTE_MAX_LENGTH}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        required={resolving}
        error={state?.error?.note?.[0]}
      />
      {state?.error?.general?.[0] && (
        <p role="alert" className="text-error text-xs">
          {state.error.general[0]}
        </p>
      )}
      <Button type="submit" size="md" fullWidth={false} isLoading={isPending}>
        {resolving ? "Resolver o ticket" : "Passar a em análise"}
      </Button>
    </form>
  );
}
