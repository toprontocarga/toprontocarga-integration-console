"use client";

import { useActionState, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { BodyText, MutedText } from "@/components/ui/Typography";
import type { ActionState } from "@/lib/actions/action-result";
import type { SimulationAction, SimulationOutcome } from "./simulation.types";

export interface SimulationFormProps<T> {
  action: SimulationAction<T>;
  title: string;
  description: string;
  field: { name: string; label: string; placeholder: string };
  outcomes: readonly SimulationOutcome[];
}

/** Simulates the provider for a top-up or a withdrawal typed by hand (reference or id). */
export function SimulationForm<T>({
  action,
  title,
  description,
  field,
  outcomes,
}: Readonly<SimulationFormProps<T>>) {
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [state, formAction, isPending] = useActionState<ActionState<T>, FormData>(
    async (previous, formData) => {
      const result = await action(previous, formData);
      if (!result.error) toast.success(result.message);
      return result;
    },
    null,
  );
  const errors = state?.error;

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div>
        <BodyText className="font-semibold">{title}</BodyText>
        <MutedText>{description}</MutedText>
      </div>
      <form action={formAction} className="flex flex-col gap-3">
        <Input
          name={field.name}
          label={field.label}
          placeholder={field.placeholder}
          error={errors?.[field.name]?.[0]}
          required
          autoComplete="off"
        />
        <Input
          name="reason"
          label="Motivo (opcional, para falhas)"
          maxLength={200}
          error={errors?.reason?.[0]}
          autoComplete="off"
        />
        <div className="flex flex-wrap gap-2">
          {outcomes.map((outcome) => (
            <Button
              fullWidth={false}
              key={outcome.value}
              type="submit"
              name="outcome"
              value={outcome.value}
              size="sm"
              rounded="md"
              variant={outcome.variant ?? "primary"}
              isLoading={isPending && submitted === outcome.value}
              disabled={isPending}
              onClick={() => setSubmitted(outcome.value)}
            >
              {outcome.label}
            </Button>
          ))}
        </div>
        {errors?.general && (
          <p role="alert" className="text-error text-xs">
            {errors.general[0]}
          </p>
        )}
      </form>
    </Card>
  );
}
