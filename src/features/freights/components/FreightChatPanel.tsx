import { CircleAlert, MessagesSquare } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { MutedText } from "@/components/ui/Typography";
import { formatDateTime } from "@/lib/utils";
import type { FreightChatMessage, FreightChatResult } from "../types";
import { chatMessageText, chatSenderText, chatSide } from "../utils";
import { chatBubbleVariants, freightStyles } from "./freights.styles";

function ChatLine({ message }: Readonly<{ message: FreightChatMessage }>) {
  const sender = chatSenderText(message);
  return (
    <li className={chatBubbleVariants({ side: chatSide(message) })}>
      {sender && <span className="text-text-base text-[11px] font-semibold">{sender}</span>}
      <span className="text-xs break-words">{chatMessageText(message)}</span>
      {message.photoUrl && (
        <a href={message.photoUrl} target="_blank" rel="noreferrer" className={freightStyles.link}>
          Abrir fotografia
        </a>
      )}
      <MutedText className="text-[10.5px]">
        <time dateTime={message.createdAt}>{formatDateTime(message.createdAt)}</time>
      </MutedText>
    </li>
  );
}

/** Chat between customer and driver, read only, with the status changes in between. */
export function FreightChatPanel({ result }: Readonly<{ result: FreightChatResult }>) {
  if (result.status === "error") {
    return (
      <EmptyState
        icon={<CircleAlert className="size-6" aria-hidden="true" />}
        title="Não foi possível carregar o chat"
        description={result.message}
      />
    );
  }
  if (result.messages.length === 0) {
    return (
      <EmptyState
        icon={<MessagesSquare className="size-6" aria-hidden="true" />}
        title="Sem mensagens"
        description="O cliente e o motorista ainda não trocaram mensagens."
      />
    );
  }
  return (
    <ol className={freightStyles.chat} aria-label="Chat do frete">
      {result.messages.map((message) => (
        <ChatLine key={message.id} message={message} />
      ))}
    </ol>
  );
}
