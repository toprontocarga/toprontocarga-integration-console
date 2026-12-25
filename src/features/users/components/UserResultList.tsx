import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Card } from "@/components/ui/Card";
import { accountChecks, accountSummary } from "../account-checks";
import { userHref } from "../links";
import type { DevUser } from "../types";
import { fullName } from "../utils";
import { UserIdentity } from "./UserIdentity";
import { userStyles } from "./users.styles";

function SummaryBadges({ user }: Readonly<{ user: DevUser }>) {
  const { blocked, pending } = accountSummary(accountChecks(user));
  if (blocked === 0 && pending === 0) return <Badge variant="success">Tudo em ordem</Badge>;
  return (
    <>
      {blocked > 0 && (
        <Badge variant="error">{blocked === 1 ? "1 bloqueio" : `${blocked} bloqueios`}</Badge>
      )}
      {pending > 0 && (
        <Badge variant="warning">{pending === 1 ? "1 pendente" : `${pending} pendentes`}</Badge>
      )}
    </>
  );
}

/** Accounts the search found, each with how far it is from working and a link to its page. */
export function UserResultList({ users }: Readonly<{ users: readonly DevUser[] }>) {
  return (
    <ul className={userStyles.list} aria-label="Contas encontradas">
      {users.map((user) => (
        <li key={user.id}>
          <Card className={userStyles.resultCard}>
            <UserIdentity user={user} />
            <div className={userStyles.summary}>
              <SummaryBadges user={user} />
              <ButtonLink
                href={userHref(user.id)}
                aria-label={`Ver o estado da conta de ${fullName(user)}`}
                variant="outline"
                size="sm"
                rounded="md"
                fullWidth={false}
              >
                Ver estado
              </ButtonLink>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}
