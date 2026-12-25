import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  getVehicleTypeOptions,
  listPersonas,
  parsePersonaKind,
  PersonasView,
} from "@/features/personas";
import { firstParam, type SearchParamValue } from "@/lib/search-params";

export const metadata: Metadata = { title: "Personas" };

interface PersonasPageProps {
  searchParams: Promise<{ kind?: SearchParamValue }>;
}

export default async function PersonasPage({ searchParams }: Readonly<PersonasPageProps>) {
  const kind = parsePersonaKind(firstParam((await searchParams).kind));
  const [result, vehicleTypes] = await Promise.all([listPersonas(kind), getVehicleTypeOptions()]);

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <PageHeader
        title="Personas"
        description="Contas de teste que a consola usa para fazer de cliente ou de motorista nos simuladores, pelas mesmas rotas das apps."
      />
      <PersonasView kind={kind} result={result} vehicleTypes={vehicleTypes} />
    </div>
  );
}
