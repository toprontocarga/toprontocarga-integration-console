import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { MutedText } from "@/components/ui/Typography";
import { supportConversationHref, SupportMessageList } from "@/features/support";
import { writeToSupport } from "../actions/driver-support";
import type { DriverSupportResult } from "../types";
import { DriverSupportForm } from "./DriverSupportForm";

export interface DriverSupportPanelProps {
  personaId: string;
  support: DriverSupportResult;
}

/**
 * The driver side of support: the persona's latest conversation as the app shows it, and a
 * message to support. A closed conversation stays closed: writing opens a new one.
 */
export function DriverSupportPanel({ personaId, support }: Readonly<DriverSupportPanelProps>) {
  if (support.status === "error") {
    return (
      <MutedText as="p" role="alert" className="text-error">
        Não foi possível ver as conversas de suporte: {support.message}
      </MutedText>
    );
  }
  const { conversation } = support;
  const open = conversation !== null && conversation.status !== "CLOSED";

  return (
    <div className="flex flex-col gap-3">
      {conversation ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={supportConversationHref(conversation.id)}
              className="text-primary font-mono text-[11px] font-medium underline-offset-2 hover:underline"
            >
              {conversation.code}
            </Link>
            <Badge variant={open ? "info" : "default"}>{conversation.statusLabel}</Badge>
            <MutedText>{conversation.topicLabel}</MutedText>
          </div>
          <SupportMessageList
            messages={conversation.messages}
            label={`Conversa de suporte ${conversation.code} vista pelo motorista`}
          />
          {!open && (
            <MutedText as="p">Conversa encerrada: escrever abre uma conversa nova.</MutedText>
          )}
        </>
      ) : (
        <MutedText as="p">
          Ainda sem conversas de suporte. A mensagem abre uma conversa na fila da consola.
        </MutedText>
      )}
      <DriverSupportForm
        key={open ? conversation.id : "new"}
        action={writeToSupport.bind(null, personaId, open ? conversation.id : null)}
        inConversation={open}
      />
    </div>
  );
}
