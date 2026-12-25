"use client";

import { Check, X } from "lucide-react";
import { useActionState, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import type { ActionResult, ActionState } from "@/lib/actions/action-result";
import type { ReviewDecisionProps } from "./ReviewDecision.types";

type Mode = "idle" | "approving" | "rejecting";

/**
 * Approve or reject one item of a queue. "Aprovar" submits at once, unless the approval needs a
 * note (e.g. the justification for a duplicate ID card); "Recusar" first asks for the reason.
 */
export function ReviewDecision<T>({
  action,
  subject,
  approveLabel = "Aprovar",
  approveDecision = "APPROVE",
  approveNote,
  reasonMinLength,
  reasonMaxLength = 500,
}: Readonly<ReviewDecisionProps<T>>) {
  const [mode, setMode] = useState<Mode>("idle");
  const [state, formAction, isPending] = useActionState<ActionState<T>, FormData>(
    async (previous, formData) => {
      const result: ActionResult<T> = await action(previous, formData);
      if (!result.error) {
        // Here, not in an effect: the item may leave the list in the same render
        toast.success(result.message);
        setMode("idle");
      }
      return result;
    },
    null,
  );
  const errors = state?.error;

  return (
    <div className="flex flex-col gap-3">
      {mode === "idle" && (
        <form action={formAction} className="flex flex-wrap gap-2">
          <input type="hidden" name="decision" value={approveDecision} />
          {approveNote ? (
            <Button
              fullWidth={false}
              type="button"
              size="sm"
              rounded="md"
              leftIcon={<Check className="size-4" aria-hidden />}
              onClick={() => setMode("approving")}
              aria-label={`${approveLabel}: ${subject}`}
            >
              {approveLabel}
            </Button>
          ) : (
            <Button
              fullWidth={false}
              type="submit"
              size="sm"
              rounded="md"
              isLoading={isPending}
              leftIcon={<Check className="size-4" aria-hidden />}
              aria-label={`${approveLabel}: ${subject}`}
            >
              {approveLabel}
            </Button>
          )}
          <Button
            fullWidth={false}
            type="button"
            size="sm"
            rounded="md"
            variant="outline"
            disabled={isPending}
            leftIcon={<X className="size-4" aria-hidden />}
            onClick={() => setMode("rejecting")}
            aria-label={`Recusar: ${subject}`}
          >
            Recusar
          </Button>
        </form>
      )}

      {mode === "approving" && approveNote && (
        <form action={formAction} className="flex flex-col gap-2">
          <input type="hidden" name="decision" value={approveDecision} />
          <Textarea
            name={approveNote.name}
            label={approveNote.label}
            placeholder={approveNote.placeholder}
            error={errors?.[approveNote.name]?.[0]}
            required
            maxLength={1000}
            autoFocus
          />
          <div className="flex gap-2">
            <Button fullWidth={false} type="submit" size="sm" rounded="md" isLoading={isPending}>
              Confirmar aprovação
            </Button>
            <Button
              fullWidth={false}
              type="button"
              size="sm"
              rounded="md"
              variant="outline"
              disabled={isPending}
              onClick={() => setMode("idle")}
            >
              Cancelar
            </Button>
          </div>
        </form>
      )}

      {mode === "rejecting" && (
        <form action={formAction} className="flex flex-col gap-2">
          <input type="hidden" name="decision" value="REJECT" />
          <Textarea
            name="reason"
            label="Motivo da recusa"
            placeholder="O motivo aparece ao utilizador na app."
            error={errors?.reason?.[0]}
            required
            minLength={reasonMinLength}
            maxLength={reasonMaxLength}
            autoFocus
          />
          <div className="flex gap-2">
            <Button
              fullWidth={false}
              type="submit"
              size="sm"
              rounded="md"
              variant="danger"
              isLoading={isPending}
            >
              Confirmar recusa
            </Button>
            <Button
              fullWidth={false}
              type="button"
              size="sm"
              rounded="md"
              variant="outline"
              disabled={isPending}
              onClick={() => setMode("idle")}
            >
              Cancelar
            </Button>
          </div>
        </form>
      )}

      {errors?.general && (
        <p role="alert" className="text-error text-xs">
          {errors.general[0]}
        </p>
      )}
    </div>
  );
}
