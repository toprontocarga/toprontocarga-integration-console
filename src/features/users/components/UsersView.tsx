import { ROUTES } from "@/constants/routes";
import type { UserSearchResult } from "../types";
import { UserResultList } from "./UserResultList";
import { UserSearchForm } from "./UserSearchForm";
import { UserSearchNotice } from "./UserSearchNotice";

/** Users page: find a test account by phone, email or id and see whether something blocks it. */
export function UsersView({ search }: Readonly<{ search: UserSearchResult }>) {
  return (
    <div className="flex flex-col gap-4">
      <UserSearchForm
        action={ROUTES.users}
        defaultValue={search.status === "idle" ? undefined : search.term}
        label="Telefone, email ou ID da conta"
      />
      <UserSearchNotice
        result={search}
        idleMessage="Procura a tua conta de teste para ver o registo, o KYC, a carteira e, nos motoristas, o veículo e a posição."
      />
      {search.status === "ok" && search.users.length > 0 && <UserResultList users={search.users} />}
    </div>
  );
}
