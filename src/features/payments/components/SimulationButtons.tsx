"use client";

import { useActionState, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import type { ActionState } from "@/lib/actions/action-result";
import type { SimulationAction, SimulationOutcome } from "./simulation.types";

export interface SimulationButtonsProps<T> {
  action: SimulationAction<T>;
  /** The deposit reference or withdrawal id, e.g. `{ reference: "123 456 789" }`. */
  fields: Readonly<Record<string, string>>;
  outcomes: readonly SimulationOutcome[];
  /** What the buttons act on, for their accessible names. */
  subject: string;
}

/** Row buttons of the wallet tables: the result (or the refusal) comes as a toast. */
export function SimulationButtons<T>({
  action,
  fields,
  outcomes,
  subject,
}: Readonly<SimulationButtonsProps<T>>) {
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [, formAction, isPending] = useActionState<ActionState<T>, FormData>(
    async (previous, formData) => {
      const result = await action(previous, formData);
      if (result.error) toast.error(result.error.general?.[0] ?? "A simulação falhou.");
      else toast.success(result.message);
      return result;
    },
    null,
  );

  return (
    <form action={formAction} className="flex flex-wrap justify-end gap-2">
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {outcomes.map((outcome) => (
        <Button
          fullWidth={false}
          key={outcome.value}
          type="submit"
          name="outcome"
          value={outcome.value}
          size="sm"
          rounded="md"
          variant={outcome.variant ?? "soft"}
          isLoading={isPending && submitted === outcome.value}
          disabled={isPending}
          onClick={() => setSubmitted(outcome.value)}
          aria-label={`${outcome.label}: ${subject}`}
        >
          {outcome.label}
        </Button>
      ))}
    </form>
  );
}
