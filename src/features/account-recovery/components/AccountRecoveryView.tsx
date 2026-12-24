import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { MutedText } from "@/components/ui/Typography";
import { ROUTES } from "@/constants/routes";
import {
  fullName,
  latestVerification,
  UserIdentity,
  UserSearchForm,
  UserSearchNotice,
  VERIFICATION_STATUS_LABELS,
  type UserSearchResult,
} from "@/features/users";
import { releaseAccountRecovery } from "../actions/release-account-recovery";
import { AccountRecoveryForm } from "./AccountRecoveryForm";

/**
 * Account recovery for a customer who lost the phone number (support). The backend keeps no list
 * of requests: the admin starts it, so the team first finds the customer.
 */
export function AccountRecoveryView({ search }: Readonly<{ search: UserSearchResult }>) {
  const customers =
    search.status === "ok" ? search.users.filter((user) => user.role === "CUSTOMER") : [];
  return (
    <div className="flex flex-col gap-4">
      <UserSearchForm
        action={ROUTES.accountRecovery}
        defaultValue={search.status === "idle" ? undefined : search.term}
        label="Telefone antigo, email ou ID do cliente"
      />
      <UserSearchNotice
        result={search}
        idleMessage="Procura o cliente pelo número antigo, pelo email ou pelo ID."
        emptyMessage="A recuperação só existe para clientes; a pesquisa não encontrou nenhum."
        usableCount={customers.length}
      />
      {customers.length > 0 && (
        <ul className="flex flex-col gap-4">
          {customers.map((customer) => {
            const verification = latestVerification(customer);
            return (
              <li key={customer.id}>
                <Card className="flex flex-col gap-4 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <UserIdentity user={customer} />
                    <Badge variant={verification?.status === "APPROVED" ? "success" : "outline"}>
                      KYC:{" "}
                      {verification
                        ? (VERIFICATION_STATUS_LABELS[verification.status] ?? verification.status)
                        : "não submetido"}
                    </Badge>
                  </div>
                  <MutedText>
                    Com KYC aprovado, o número do BI tem de coincidir. O código vai por SMS para o
                    número novo e expira em 15 minutos; as sessões do cliente terminam.
                  </MutedText>
                  <AccountRecoveryForm
                    action={releaseAccountRecovery.bind(null, customer.id)}
                    customerName={fullName(customer)}
                  />
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
