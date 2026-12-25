"use client";

import { useState } from "react";
import { CircleAlert, Inbox, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { MutedText } from "@/components/ui/Typography";
import { RouteLoadingState } from "@/components/feedback";
import { formatTime } from "@/lib/utils";
import { OUTBOX_REFRESH_MS } from "../constants";
import { useOutboxMessages } from "../hooks/useOutboxMessages";
import { useUnseenMessages } from "../hooks/useUnseenMessages";
import type { OutboxFilter, OutboxSnapshot } from "../types";
import { OutboxMessageItem } from "./OutboxMessageItem";
import { outboxStyles } from "./outbox.styles";

export interface OutboxFeedProps {
  filter: OutboxFilter;
  /** List rendered on the server; absent when that first request failed. */
  initialSnapshot?: OutboxSnapshot;
  /** Why the first request failed, shown until a poll succeeds. */
  initialError?: string;
}

function unseenLabel(count: number): string {
  return count === 1
    ? "1 mensagem nova desde que abriste a página."
    : `${count} mensagens novas desde que abriste a página.`;
}

/** The outbox list, polled every few seconds, with the messages that arrived meanwhile marked. */
export function OutboxFeed({ filter, initialSnapshot, initialError }: Readonly<OutboxFeedProps>) {
  // Spinner only for a refresh the team asked for: polling stays silent
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { data, error, isError, refetch } = useOutboxMessages(filter, initialSnapshot);
  const { unseenIds, markAllSeen } = useUnseenMessages(data?.messages);

  const failure = isError ? error.message : data ? undefined : initialError;
  const hasFilter = Boolean(filter.to || filter.channel);

  const handleRefresh = () => {
    setIsRefreshing(true);
    void refetch().finally(() => setIsRefreshing(false));
  };

  return (
    <div className="flex flex-col gap-4">
      <div className={outboxStyles.toolbar}>
        <MutedText as="p">
          {data
            ? `Última atualização às ${formatTime(data.fetchedAt)} · atualiza a cada ${OUTBOX_REFRESH_MS / 1000} s`
            : `Atualiza a cada ${OUTBOX_REFRESH_MS / 1000} s`}
        </MutedText>
        <Button
          type="button"
          variant="outline"
          size="sm"
          rounded="lg"
          fullWidth={false}
          isLoading={isRefreshing}
          loadingText="A atualizar…"
          leftIcon={<RefreshCw className="size-4" aria-hidden="true" />}
          onClick={handleRefresh}
        >
          Atualizar agora
        </Button>
      </div>

      <div aria-live="polite">
        {unseenIds.size > 0 && (
          <div className={outboxStyles.unseenBanner}>
            <MutedText as="p" className="text-text-base font-medium">
              {unseenLabel(unseenIds.size)}
            </MutedText>
            <Button
              type="button"
              variant="soft"
              size="sm"
              rounded="md"
              fullWidth={false}
              onClick={markAllSeen}
            >
              Marcar como vistas
            </Button>
          </div>
        )}
      </div>

      {failure && data && (
        <MutedText as="p" role="alert" className="text-error">
          Não foi possível atualizar: {failure} A mostrar a última lista.
        </MutedText>
      )}

      {!data && failure && (
        <EmptyState
          icon={<CircleAlert className="size-6" aria-hidden="true" />}
          title="A caixa de saída não respondeu"
          description={failure}
        />
      )}

      {!data && !failure && <RouteLoadingState message="A carregar a caixa de saída..." />}

      {data && data.messages.length === 0 && (
        <EmptyState
          icon={<Inbox className="size-6" aria-hidden="true" />}
          title="Sem mensagens"
          description={
            hasFilter
              ? "Nenhum SMS ou email corresponde ao filtro nas últimas 24 horas. A lista atualiza sozinha."
              : "O backend ainda não enviou SMS nem emails nas últimas 24 horas. A lista atualiza sozinha."
          }
        />
      )}

      {data && data.messages.length > 0 && (
        <ul className={outboxStyles.list} aria-label="Mensagens enviadas">
          {data.messages.map((message) => (
            <li key={message.id}>
              <OutboxMessageItem message={message} isNew={unseenIds.has(message.id)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
