import { CircleAlert, UserRoundCog } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkTabs } from "@/components/ui/LinkTabs";
import { MutedText, SectionTitle } from "@/components/ui/Typography";
import { createPersona } from "../actions/create-persona";
import { PERSONA_KIND_TABS } from "../constants";
import type { PersonaKind, PersonaListResult, VehicleTypeOption } from "../types";
import { personasHref } from "../utils";
import { CreatePersonaForm } from "./CreatePersonaForm";
import { PersonaTable } from "./PersonaTable";
import { personaStyles } from "./personas.styles";

export interface PersonasViewProps {
  kind?: PersonaKind;
  result: PersonaListResult;
  vehicleTypes: readonly VehicleTypeOption[];
}

/** Create a persona and list them: the accounts the console acts as in the simulators. */
export function PersonasView({ kind, result, vehicleTypes }: Readonly<PersonasViewProps>) {
  return (
    <div className="flex flex-col gap-4">
      <Card className={personaStyles.card}>
        <section className={personaStyles.section} aria-labelledby="create-persona-title">
          <SectionTitle id="create-persona-title">Criar persona</SectionTitle>
          <MutedText as="p">
            O cliente fica com o KYC aprovado e a carteira com saldo; o motorista fica aprovado, com
            documentos, veículo verificado, carteira ativa e posição. Os SMS vão para um número +244
            900 que não chega a ninguém e ficam na caixa de saída.
          </MutedText>
          <CreatePersonaForm action={createPersona} vehicleTypes={vehicleTypes} />
        </section>
      </Card>

      <section className="flex flex-col gap-3" aria-labelledby="personas-title">
        <SectionTitle id="personas-title">Personas</SectionTitle>
        <LinkTabs
          label="Tipo de persona"
          variant="pill"
          size="sm"
          className="self-start"
          activeTab={kind ?? "all"}
          tabs={PERSONA_KIND_TABS.map((tab) => ({
            id: tab.id,
            label: tab.label,
            href: personasHref(tab.id === "all" ? undefined : tab.id),
          }))}
        />
        {result.status === "error" ? (
          <EmptyState
            icon={<CircleAlert className="size-6" aria-hidden="true" />}
            title="Não foi possível carregar as personas"
            description={result.message}
          />
        ) : result.personas.length === 0 ? (
          <EmptyState
            icon={<UserRoundCog className="size-6" aria-hidden="true" />}
            title="Sem personas"
            description="Cria uma persona acima para a consola fazer de cliente ou de motorista."
          />
        ) : (
          <PersonaTable personas={result.personas} />
        )}
      </section>
    </div>
  );
}
