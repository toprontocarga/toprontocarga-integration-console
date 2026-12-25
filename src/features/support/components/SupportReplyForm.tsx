"use client";

import { useActionState, useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Textarea } from "@/components/ui/Textarea";
import type { ActionResult, ActionState } from "@/lib/actions/action-result";
import { SUPPORT_MESSAGE_MAX_LENGTH } from "../constants";

export interface SupportReplyFormProps {
  /** Sends the reply as the service admin (bound to the conversation). */
  action: (previous: ActionState<null>, formData: FormData) => Promise<ActionResult<null>>;
  /** A closed conversation opens again when support writes in it. */
  closed: boolean;
}

/**
 * Reply of the console, optionally closing the conversation. Text and checkbox are controlled:
 * React resets a form after its action, and a refused reply must stay to be fixed.
 */
export function SupportReplyForm({ action, closed }: Readonly<SupportReplyFormProps>) {
  const [message, setMessage] = useState("");
  const [closeConversation, setCloseConversation] = useState(false);
  const [state, formAction, isPending] = useActionState<ActionState<null>, FormData>(
    async (previous, formData) => {
      const result = await action(previous, formData);
      if (!result.error) {
        toast.success(result.message);
        setMessage("");
        setCloseConversation(false);
      }
      return result;
    },
    null,
  );
  const messageError = state?.error?.message?.[0];
  const generalError = state?.error?.general?.[0];

  return (
    <form action={formAction} className="flex flex-col gap-3" aria-label="Responder na conversa">
      <Textarea
        name="message"
        label="Resposta"
        placeholder="Olá! Já estamos a verificar a situação."
        maxLength={SUPPORT_MESSAGE_MAX_LENGTH}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        error={messageError}
      />
      <Checkbox
        name="closeConversation"
        label="Encerrar a conversa depois de enviar"
        description={
          closed
            ? "A conversa está encerrada: responder volta a abri-la."
            : "Sem texto, o backend escreve a mensagem de encerramento."
        }
        checked={closeConversation}
        onChange={(event) => setCloseConversation(event.target.checked)}
      />
      {generalError && (
        <p role="alert" className="text-error text-xs">
          {generalError}
        </p>
      )}
      <Button
        type="submit"
        size="md"
        fullWidth={false}
        isLoading={isPending}
        leftIcon={<Send className="size-4" aria-hidden="true" />}
      >
        {closeConversation ? "Enviar e encerrar" : "Enviar resposta"}
      </Button>
    </form>
  );
}
