import { Mail, MessageSquareText } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { MutedText } from "@/components/ui/Typography";
import { formatDateTime, formatTime } from "@/lib/utils";
import { CHANNEL_LABELS } from "../constants";
import type { OutboxMessage } from "../types";
import { CopyCodeButton } from "./CopyCodeButton";
import { messageCardVariants, outboxStyles } from "./outbox.styles";

export interface OutboxMessageItemProps {
  message: OutboxMessage;
  isNew: boolean;
}

/** One SMS or email: who got it, when, the text and the code ready to copy. */
export function OutboxMessageItem({ message, isNew }: Readonly<OutboxMessageItemProps>) {
  const ChannelIcon = message.channel === "SMS" ? MessageSquareText : Mail;
  return (
    <article
      aria-label={`${CHANNEL_LABELS[message.channel]} para ${message.to}`}
      data-new={isNew}
      className={messageCardVariants({ isNew })}
    >
      <div className={outboxStyles.messageBody}>
        <div className={outboxStyles.messageMeta}>
          <Badge variant={message.channel === "SMS" ? "info" : "default"}>
            <ChannelIcon className="mr-1 size-3" aria-hidden="true" />
            {CHANNEL_LABELS[message.channel]}
          </Badge>
          {isNew && <Badge variant="primary">Nova</Badge>}
          <span className={outboxStyles.recipient}>{message.to}</span>
          <MutedText>
            <time dateTime={message.createdAt} title={formatDateTime(message.createdAt)}>
              {formatTime(message.createdAt)}
            </time>
          </MutedText>
        </div>
        {message.subject && (
          <p className="text-text-base text-xs font-semibold">{message.subject}</p>
        )}
        <p className={outboxStyles.content}>{message.content}</p>
      </div>
      {message.code && (
        <div className={outboxStyles.codeBox}>
          <span className={outboxStyles.code}>
            <span className="sr-only">Código </span>
            {message.code}
          </span>
          <CopyCodeButton code={message.code} recipient={message.to} />
        </div>
      )}
    </article>
  );
}
