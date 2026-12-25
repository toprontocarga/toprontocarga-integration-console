import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { DetailRow } from "@/components/ui/DetailRow";
import { MutedText, SectionTitle } from "@/components/ui/Typography";
import { freightHref } from "@/features/freights";
import { userHref } from "@/features/users";
import { formatDateTime } from "@/lib/utils";
import { replySupportConversation } from "../actions/reply-support";
import type { SupportConversationDetail } from "../types";
import { supportStatusVariant } from "../utils";
import { SupportMessageList } from "./SupportMessageList";
import { SupportReplyForm } from "./SupportReplyForm";
import { supportStyles } from "./support.styles";

/** Who wrote in and about what: the context support needs before answering (UC-ADM-22 step 3). */
function ConversationDetails({
  conversation,
}: Readonly<{ conversation: SupportConversationDetail }>) {
  return (
    <div className={supportStyles.details}>
      <DetailRow label="Estado" value={conversation.statusLabel} hasBorder labelWidth="w-32" />
      <DetailRow
        label="Prioridade"
        value={conversation.priorityLabel}
        hasBorder
        labelWidth="w-32"
      />
      <DetailRow label="Origem" value={conversation.originLabel} hasBorder labelWidth="w-32" />
      <DetailRow label="Assunto" value={conversation.topicLabel} hasBorder labelWidth="w-32" />
      <DetailRow
        label="Conta"
        value={
          <Link href={userHref(conversation.requesterUserId)} className={supportStyles.link}>
            Ver a conta
          </Link>
        }
        hasBorder
        labelWidth="w-32"
      />
      <DetailRow
        label="Frete"
        value={
          conversation.freightId ? (
            <Link href={freightHref(conversation.freightId)} className={supportStyles.link}>
              Ver o frete
            </Link>
          ) : (
            "Sem frete associado"
          )
        }
        hasBorder
        labelWidth="w-32"
      />
      <DetailRow
        label="Atribuída"
        value={conversation.assignedAdminId ? "Sim, ao suporte" : "Ainda não"}
        hasBorder
        labelWidth="w-32"
      />
      <DetailRow
        label="Aberta em"
        value={formatDateTime(conversation.createdAt)}
        hasBorder
        labelWidth="w-32"
      />
      {conversation.closedAt && (
        <DetailRow
          label="Encerrada em"
          value={formatDateTime(conversation.closedAt)}
          labelWidth="w-32"
        />
      )}
    </div>
  );
}

/** One conversation: context on one side, the messages and the reply on the other. */
export function SupportConversationView({
  conversation,
}: Readonly<{ conversation: SupportConversationDetail }>) {
  const closed = conversation.status === "CLOSED";
  return (
    <div className={supportStyles.grid}>
      <Card className={supportStyles.card}>
        <section className={supportStyles.section} aria-labelledby="support-context-title">
          <div className="flex flex-wrap items-center gap-2">
            <SectionTitle id="support-context-title">Contexto</SectionTitle>
            <Badge variant={supportStatusVariant(conversation.status)}>
              {conversation.statusLabel}
            </Badge>
            {conversation.priority === "HIGH" && <Badge variant="error">Prioridade alta</Badge>}
          </div>
          <ConversationDetails conversation={conversation} />
        </section>
      </Card>
      <Card className={supportStyles.card}>
        <section className={supportStyles.section} aria-labelledby="support-messages-title">
          <SectionTitle id="support-messages-title">Mensagens</SectionTitle>
          <SupportMessageList
            messages={conversation.messages}
            label={`Mensagens da conversa ${conversation.code}`}
          />
          <MutedText as="p">
            A primeira resposta atribui a conversa à consola; o motorista recebe-a na app em direto
            e por notificação.
          </MutedText>
          <SupportReplyForm
            action={replySupportConversation.bind(null, conversation.id)}
            closed={closed}
          />
        </section>
      </Card>
    </div>
  );
}
