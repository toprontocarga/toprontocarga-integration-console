import { CircleAlert } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import type { OutboxFilter, OutboxResult } from "../types";
import { outboxQueryString } from "../utils";
import { OutboxFeed } from "./OutboxFeed";

export interface OutboxViewProps {
  filter: OutboxFilter;
  /** First list, rendered on the server. */
  result: OutboxResult;
}

/** Outbox page body: a refused filter stops here; otherwise the polled list takes over. */
export function OutboxView({ filter, result }: Readonly<OutboxViewProps>) {
  if (result.status === "invalid") {
    return (
      <EmptyState
        icon={<CircleAlert className="size-6" aria-hidden="true" />}
        title="Filtro inválido"
        description={result.message}
      />
    );
  }

  return (
    <OutboxFeed
      // A new filter starts a new list: what counts as "new" restarts with it
      key={outboxQueryString(filter)}
      filter={filter}
      initialSnapshot={
        result.status === "ok"
          ? { messages: result.messages, fetchedAt: result.fetchedAt }
          : undefined
      }
      initialError={result.status === "error" ? result.message : undefined}
    />
  );
}
