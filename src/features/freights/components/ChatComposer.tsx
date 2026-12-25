"use client";

import { useActionState, useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { ActionResult, ActionState } from "@/lib/actions/action-result";

export interface ChatComposerProps {
  /** Sends the text as the persona (bound to the persona and the freight). */
  action: (previous: ActionState<null>, formData: FormData) => Promise<ActionResult<null>>;
  /** "motorista" or "cliente": who the console writes as. */
  sideLabel: string;
}

/**
 * One line of chat written by the console as the persona. The text is controlled: React resets the
 * uncontrolled fields of a form after its action, and a refused message must stay to be fixed.
 */
export function ChatComposer({ action, sideLabel }: Readonly<ChatComposerProps>) {
  const [text, setText] = useState("");
  const [state, formAction, isPending] = useActionState<ActionState<null>, FormData>(
    async (previous, formData) => {
      const result = await action(previous, formData);
      if (!result.error) {
        toast.success(result.message);
        setText("");
      }
      return result;
    },
    null,
  );
  const error = state?.error?.text?.[0] ?? state?.error?.general?.[0];

  return (
    <form
      action={formAction}
      className="flex flex-col gap-2 sm:flex-row sm:items-start"
      aria-label={`Escrever como ${sideLabel}`}
    >
      <Input
        name="text"
        label={`Mensagem como ${sideLabel}`}
        placeholder="Estou a chegar."
        maxLength={1000}
        value={text}
        onChange={(event) => setText(event.target.value)}
        required
        error={error}
        autoComplete="off"
      />
      <Button
        type="submit"
        size="md"
        fullWidth={false}
        className="sm:mt-7"
        isLoading={isPending}
        leftIcon={<Send className="size-4" aria-hidden="true" />}
      >
        Enviar
      </Button>
    </form>
  );
}
