"use client";

import { useActionState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import type { ActionResult, ActionState } from "@/lib/actions/action-result";

const STAR_OPTIONS = [5, 4, 3, 2, 1].map((stars) => ({
  value: String(stars),
  label: stars === 1 ? "1 estrela" : `${stars} estrelas`,
}));

export interface RatingFormProps {
  action: (previous: ActionState<null>, formData: FormData) => Promise<ActionResult<null>>;
  /** "Avaliar o cliente" or "Avaliar o motorista". */
  title: string;
}

/** Rating after the delivery, sent as the persona. */
export function RatingForm({ action, title }: Readonly<RatingFormProps>) {
  const [state, formAction, isPending] = useActionState<ActionState<null>, FormData>(
    async (previous, formData) => {
      const result = await action(previous, formData);
      if (!result.error) toast.success(result.message);
      return result;
    },
    null,
  );
  const errors = state?.error;

  if (state?.data !== undefined) {
    return (
      <p className="text-text-base text-xs" aria-live="polite">
        {state.message}
      </p>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-3" aria-label={title}>
      <Select
        name="stars"
        label="Estrelas"
        options={STAR_OPTIONS}
        defaultValue="5"
        error={errors?.stars?.[0]}
        wrapperClassName="sm:max-w-xs"
      />
      <Textarea
        name="comment"
        label="Comentário"
        placeholder="Opcional"
        maxLength={500}
        error={errors?.comment?.[0]}
      />
      <div>
        <Button type="submit" size="sm" rounded="md" fullWidth={false} isLoading={isPending}>
          {title}
        </Button>
      </div>
      {errors?.general && (
        <p role="alert" className="text-error text-xs">
          {errors.general[0]}
        </p>
      )}
    </form>
  );
}
