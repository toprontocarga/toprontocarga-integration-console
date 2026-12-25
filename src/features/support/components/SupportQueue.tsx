import Link from "next/link";
import { CircleAlert, Headset } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkTabs } from "@/components/ui/LinkTabs";
import { MutedText } from "@/components/ui/Typography";
import { freightHref } from "@/features/freights";
import { formatDateTime } from "@/lib/utils";
import { SUPPORT_STATUSES } from "../constants";
import type { SupportConversationSummary, SupportQueueFilter, SupportQueueResult } from "../types";
import { supportConversationHref, supportQueueHref, supportStatusVariant } from "../utils";
import { supportStyles } from "./support.styles";

/** Status tabs of the queue; the filter lives in the URL. */
export function SupportFilters({ filter }: Readonly<{ filter: SupportQueueFilter }>) {
  return (
    <LinkTabs
      label="Estado da conversa"
      variant="underline"
      size="sm"
      activeTab={filter.status ?? "all"}
      tabs={[
        { id: "all", label: "Todas", href: supportQueueHref() },
        ...SUPPORT_STATUSES.map((status) => ({
          id: status.id,
          label: status.label,
          href: supportQueueHref({ status: status.id }),
        })),
      ]}
    />
  );
}

function ConversationRow({ conversation }: Readonly<{ conversation: SupportConversationSummary }>) {
  return (
    <tr>
      <td className={supportStyles.td}>
        <Link
          href={supportConversationHref(conversation.id)}
          className={`${supportStyles.link} ${supportStyles.mono}`}
        >
          {conversation.code}
        </Link>
      </td>
      <td className={supportStyles.td}>
        <div className={supportStyles.badges}>
          <Badge variant={supportStatusVariant(conversation.status)}>
            {conversation.statusLabel}
          </Badge>
          {conversation.priority === "HIGH" && (
            <Badge variant="error">{conversation.priorityLabel}</Badge>
          )}
        </div>
      </td>
      <td className={supportStyles.td}>
        <div className="flex flex-col">
          <span>{conversation.topicLabel}</span>
          <MutedText>{conversation.originLabel}</MutedText>
        </div>
      </td>
      <td className={supportStyles.td}>
        <div className="flex flex-col">
          <span className="line-clamp-2 break-words">{conversation.lastMessagePreview ?? "—"}</span>
          <MutedText>
            {conversation.messagesCount}{" "}
            {conversation.messagesCount === 1 ? "mensagem" : "mensagens"}
          </MutedText>
        </div>
      </td>
      <td className={supportStyles.td}>
        {conversation.freightId ? (
          <Link href={freightHref(conversation.freightId)} className={supportStyles.link}>
            Ver frete
          </Link>
        ) : (
          <MutedText>—</MutedText>
        )}
      </td>
      <td className={supportStyles.td}>{formatDateTime(conversation.lastMessageAt)}</td>
    </tr>
  );
}

export interface SupportQueueProps {
  result: SupportQueueResult;
  filter: SupportQueueFilter;
}

/** The queue as the backend orders it: high priority first, then the oldest. */
export function SupportQueue({ result, filter }: Readonly<SupportQueueProps>) {
  if (result.status !== "ok") {
    return (
      <EmptyState
        icon={<CircleAlert className="size-6" aria-hidden="true" />}
        title={result.status === "invalid" ? "Filtro inválido" : "Não foi possível carregar a fila"}
        description={result.message}
      />
    );
  }
  if (result.conversations.length === 0) {
    return (
      <EmptyState
        icon={<Headset className="size-6" aria-hidden="true" />}
        title="Sem conversas"
        description={
          filter.status
            ? "Nenhuma conversa com este estado."
            : "As conversas que as apps abrirem no suporte aparecem aqui, em direto."
        }
      />
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <MutedText as="p">
        {result.total === result.conversations.length
          ? `${result.total} ${result.total === 1 ? "conversa" : "conversas"}.`
          : `As primeiras ${result.conversations.length} de ${result.total} conversas.`}
      </MutedText>
      <div className={supportStyles.tableWrapper}>
        <table className={supportStyles.table}>
          <caption className="sr-only">Fila de suporte</caption>
          <thead>
            <tr>
              <th className={supportStyles.th}>Conversa</th>
              <th className={supportStyles.th}>Estado</th>
              <th className={supportStyles.th}>Assunto</th>
              <th className={supportStyles.th}>Última mensagem</th>
              <th className={supportStyles.th}>Frete</th>
              <th className={supportStyles.th}>Atualizada</th>
            </tr>
          </thead>
          <tbody>
            {result.conversations.map((conversation) => (
              <ConversationRow key={conversation.id} conversation={conversation} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
