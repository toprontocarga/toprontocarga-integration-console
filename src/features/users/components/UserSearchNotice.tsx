import { CircleAlert, SearchX } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import type { UserSearchResult } from "../types";

export interface UserSearchNoticeProps {
  result: UserSearchResult;
  /** What the page shows before any search, e.g. "Procura a conta de teste do cliente." */
  idleMessage: string;
  /** Text when the search found accounts, but none the page can use (e.g. no customer). */
  emptyMessage?: string;
  /** Number of accounts the page can use; defaults to every account found. */
  usableCount?: number;
}

/** Everything a user search can say besides the accounts themselves. */
export function UserSearchNotice({
  result,
  idleMessage,
  emptyMessage = "Nenhuma conta corresponde à pesquisa.",
  usableCount,
}: Readonly<UserSearchNoticeProps>) {
  if (result.status === "idle") {
    return <EmptyState description={idleMessage} />;
  }
  if (result.status === "invalid" || result.status === "error") {
    return (
      <EmptyState
        icon={<CircleAlert className="size-6" aria-hidden />}
        title={result.status === "invalid" ? "Pesquisa inválida" : "A pesquisa falhou"}
        description={result.message}
      />
    );
  }
  if ((usableCount ?? result.users.length) === 0) {
    return (
      <EmptyState
        icon={<SearchX className="size-6" aria-hidden />}
        title={`Sem resultados para "${result.term}"`}
        description={emptyMessage}
      />
    );
  }
  return null;
}
