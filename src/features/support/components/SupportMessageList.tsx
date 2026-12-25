import { MessagesSquare } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { MutedText } from "@/components/ui/Typography";
import { formatDateTime } from "@/lib/utils";
import type { SupportMessage } from "../types";
import { mapHref } from "@/lib/geo";
import { supportMessageSide } from "../utils";
import { supportBubbleVariants, supportStyles } from "./support.styles";

function MessageLine({ message }: Readonly<{ message: SupportMessage }>) {
  return (
    <li className={supportBubbleVariants({ side: supportMessageSide(message) })}>
      <span className="text-text-base text-[11px] font-semibold">{message.senderDisplayName}</span>
      {message.text && (
        <span className="text-xs break-words whitespace-pre-line">{message.text}</span>
      )}
      {message.photoUrls.map((url, index) => (
        <a key={url} href={url} target="_blank" rel="noreferrer" className={supportStyles.link}>
          Abrir fotografia {message.photoUrls.length > 1 ? index + 1 : ""}
        </a>
      ))}
      {message.location && (
        <a
          href={mapHref({ lat: message.location.latitude, lng: message.location.longitude })}
          target="_blank"
          rel="noreferrer"
          className={supportStyles.link}
        >
          Localização enviada
        </a>
      )}
      <MutedText className="text-[10.5px]">
        <time dateTime={message.createdAt}>{formatDateTime(message.createdAt)}</time>
      </MutedText>
    </li>
  );
}

export interface SupportMessageListProps {
  messages: readonly SupportMessage[];
  /** Accessible name of the list. */
  label: string;
  emptyDescription?: string;
}

/** Messages of a conversation, oldest first: support on the right, the requester on the left. */
export function SupportMessageList({
  messages,
  label,
  emptyDescription = "Ainda ninguém escreveu nesta conversa.",
}: Readonly<SupportMessageListProps>) {
  if (messages.length === 0) {
    return (
      <EmptyState
        icon={<MessagesSquare className="size-6" aria-hidden="true" />}
        title="Sem mensagens"
        description={emptyDescription}
      />
    );
  }
  return (
    <ol className={supportStyles.messages} aria-label={label}>
      {messages.map((message) => (
        <MessageLine key={message.id} message={message} />
      ))}
    </ol>
  );
}
