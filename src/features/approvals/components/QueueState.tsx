import { CircleAlert, CircleCheck } from "lucide-react";
import type { ReactNode } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import type { QueueResult } from "../types";

export interface QueueStateProps<T> {
  result: QueueResult<T>;
  /** Shown when the queue is empty, e.g. "Nenhum veículo à espera de verificação." */
  emptyMessage: string;
  children: (items: T[]) => ReactNode;
}

/** Error and empty states of a queue; the items themselves come from `children`. */
export function QueueState<T>({ result, emptyMessage, children }: Readonly<QueueStateProps<T>>) {
  if (result.status === "error") {
    return (
      <EmptyState
        icon={<CircleAlert className="size-6" aria-hidden />}
        title="Não foi possível carregar a fila"
        description={result.message}
      />
    );
  }
  if (result.items.length === 0) {
    return (
      <EmptyState
        icon={<CircleCheck className="size-6" aria-hidden />}
        title="Fila vazia"
        description={emptyMessage}
      />
    );
  }
  return <>{children(result.items)}</>;
}
