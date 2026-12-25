import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { ROUTES } from "@/constants/routes";
import {
  DriverSimulatorView,
  getDriverSimulation,
  listBotSimulations,
} from "@/features/driver-simulator";
import { listPersonas, PersonaPicker } from "@/features/personas";
import { firstParam, type SearchParamValue } from "@/lib/search-params";

export const metadata: Metadata = { title: "Motorista simulado" };

interface DriverSimulatorPageProps {
  searchParams: Promise<{ persona?: SearchParamValue }>;
}

export default async function DriverSimulatorPage({
  searchParams,
}: Readonly<DriverSimulatorPageProps>) {
  const personaId = firstParam((await searchParams).persona);
  const personas = await listPersonas("DRIVER");
  const persona =
    personas.status === "ok"
      ? personas.personas.find((item) => item.userId === personaId)
      : undefined;
  const [simulation, bot] = persona
    ? await Promise.all([getDriverSimulation(persona), listBotSimulations()])
    : [null, null];

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <PageHeader
        title="Motorista simulado"
        description="Para a equipa do cliente: a consola faz de motorista, aceita o frete criado na app e leva-o até à entrega, com GPS a partir deste separador."
      />
      <PersonaPicker
        action={ROUTES.driverSimulator}
        kind="DRIVER"
        result={personas}
        selectedId={persona?.userId}
      />
      {personaId && !persona && personas.status === "ok" && (
        <p role="alert" className="text-error text-xs">
          Esta conta não é uma persona de motorista da consola.
        </p>
      )}
      {simulation && bot && <DriverSimulatorView simulation={simulation} bot={bot} />}
    </div>
  );
}
