"use client";

import { useActionState, useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import type { ActionResult, ActionState } from "@/lib/actions/action-result";
import { DRIVER_SUPPORT_MESSAGE_MAX_LENGTH, DRIVER_SUPPORT_TOPICS } from "../constants";

export interface DriverSupportFormProps {
  /** Sends as the driver persona (bound to the persona and the open conversation, if any). */
  action: (previous: ActionState<null>, formData: FormData) => Promise<ActionResult<null>>;
  /** Writing in an open conversation: no topic to choose. */
  inConversation: boolean;
}

/** A message to support as the driver; the text is controlled so a refused one stays. */
export function DriverSupportForm({ action, inConversation }: Readonly<DriverSupportFormProps>) {
  const [message, setMessage] = useState("");
  const [state, formAction, isPending] = useActionState<ActionState<null>, FormData>(
    async (previous, formData) => {
      const result = await action(previous, formData);
      if (!result.error) {
        toast.success(result.message);
        setMessage("");
      }
      return result;
    },
    null,
  );

  return (
    <form action={formAction} className="flex flex-col gap-3" aria-label="Escrever ao suporte">
      {!inConversation && (
        <Select
          name="topic"
          label="Assunto"
          options={DRIVER_SUPPORT_TOPICS.map((topic) => ({ value: topic.id, label: topic.label }))}
          defaultValue="OTHER"
          error={state?.error?.topic?.[0]}
        />
      )}
      <Textarea
        name="message"
        label="Mensagem ao suporte"
        placeholder="O cliente não está no local de recolha."
        maxLength={DRIVER_SUPPORT_MESSAGE_MAX_LENGTH}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        required
        error={state?.error?.message?.[0]}
      />
      {state?.error?.general?.[0] && (
        <p role="alert" className="text-error text-xs">
          {state.error.general[0]}
        </p>
      )}
      <Button
        type="submit"
        size="md"
        fullWidth={false}
        isLoading={isPending}
        leftIcon={<Send className="size-4" aria-hidden="true" />}
      >
        {inConversation ? "Enviar ao suporte" : "Abrir conversa com o suporte"}
      </Button>
    </form>
  );
}
