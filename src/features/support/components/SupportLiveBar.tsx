"use client";

import { Badge } from "@/components/ui/Badge";
import { MutedText } from "@/components/ui/Typography";
import { useSupportLive } from "../hooks/useSupportLive";
import type { SupportLinkStatus } from "../types";
import { supportStyles } from "./support.styles";

const STATUS_COPY: Record<
  SupportLinkStatus,
  { label: string; variant: "success" | "default" | "error"; hint?: string }
> = {
  live: { label: "Em direto", variant: "success" },
  connecting: { label: "A ligar ao suporte…", variant: "default" },
  down: {
    label: "Sem tempo real",
    variant: "error",
    hint: "A consola não chega ao gateway de suporte: atualiza a página para ver as novidades.",
  },
};

export interface SupportLiveBarProps {
  /** On a conversation page: only its messages refresh the page. */
  conversationId?: string;
}

/**
 * State of the live link and, on the queue, the conversations that arrived while the page was
 * open. Each new conversation or message renders the page again with the backend's data.
 */
export function SupportLiveBar({ conversationId }: Readonly<SupportLiveBarProps>) {
  const { status, newConversationCodes } = useSupportLive({ conversationId });
  const copy = STATUS_COPY[status];
  const count = newConversationCodes.length;

  return (
    <div className={supportStyles.liveBar}>
      <Badge variant={copy.variant} data-status={status}>
        {copy.label}
      </Badge>
      {copy.hint && <MutedText>{copy.hint}</MutedText>}
      <MutedText aria-live="polite">
        {count > 0 &&
          (count === 1
            ? `1 conversa nova desde que abriste a página: ${newConversationCodes[0]}.`
            : `${count} conversas novas desde que abriste a página: ${newConversationCodes.join(", ")}.`)}
      </MutedText>
    </div>
  );
}
