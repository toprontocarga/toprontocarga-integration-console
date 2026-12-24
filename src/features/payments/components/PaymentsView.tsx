import { SectionTitle } from "@/components/ui/Typography";
import { ROUTES } from "@/constants/routes";
import {
  UserSearchForm,
  UserSearchNotice,
  type DevUser,
  type DevUserWallet,
  type UserSearchResult,
} from "@/features/users";
import { simulateDeposit } from "../actions/simulate-deposit";
import { simulatePayout } from "../actions/simulate-payout";
import { SimulationForm } from "./SimulationForm";
import { WalletActivity } from "./WalletActivity";

function hasWallet(user: DevUser): user is DevUser & { wallet: DevUserWallet } {
  return user.wallet !== null;
}

/** Payments page: by account (references come from the wallet), or typed by hand. */
export function PaymentsView({ search }: Readonly<{ search: UserSearchResult }>) {
  const accounts = search.status === "ok" ? search.users.filter(hasWallet) : [];
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4" aria-labelledby="by-account-title">
        <SectionTitle id="by-account-title">Por conta</SectionTitle>
        <UserSearchForm
          action={ROUTES.payments}
          defaultValue={search.status === "idle" ? undefined : search.term}
          label="Telefone, email ou ID da conta"
        />
        <UserSearchNotice
          result={search}
          idleMessage="Procura a conta de teste para ver a carteira e simular os pagamentos."
          emptyMessage="A conta não tem carteira: a carteira abre quando o KYC é aprovado."
          usableCount={accounts.length}
        />
        {accounts.length > 0 && (
          <ul className="flex flex-col gap-4">
            {accounts.map((user) => (
              <li key={user.id}>
                <WalletActivity user={user} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="by-reference-title">
        <SectionTitle id="by-reference-title">Por referência ou ID</SectionTitle>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <SimulationForm
            action={simulateDeposit}
            title="Carregamento"
            description="Para carteiras que a pesquisa não mostra, como as das empresas."
            field={{
              name: "reference",
              label: "Referência de pagamento",
              placeholder: "A referência que a app mostra",
            }}
            outcomes={[
              { value: "CONFIRMED", label: "Confirmar pagamento" },
              { value: "FAILED", label: "Marcar como falhado", variant: "outline" },
            ]}
          />
          <SimulationForm
            action={simulatePayout}
            title="Transferência de levantamento"
            description="Só para levantamentos em processamento, depois de aprovados."
            field={{
              name: "withdrawalId",
              label: "ID do levantamento",
              placeholder: "UUID do levantamento",
            }}
            outcomes={[
              { value: "COMPLETED", label: "Concluir transferência" },
              { value: "FAILED", label: "Falhar transferência", variant: "outline" },
            ]}
          />
        </div>
      </section>
    </div>
  );
}
