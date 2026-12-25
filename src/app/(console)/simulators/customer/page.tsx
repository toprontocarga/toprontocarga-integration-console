import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { ROUTES } from "@/constants/routes";
import {
  CustomerSimulatorView,
  findTargetDriver,
  getCustomerTrip,
  listPersonaFreights,
} from "@/features/customer-simulator";
import { listPersonas, PersonaPicker } from "@/features/personas";
import { firstParam, type SearchParamValue } from "@/lib/search-params";

export const metadata: Metadata = { title: "Cliente simulado" };

interface CustomerSimulatorPageProps {
  searchParams: Promise<{
    persona?: SearchParamValue;
    driver?: SearchParamValue;
    freight?: SearchParamValue;
  }>;
}

export default async function CustomerSimulatorPage({
  searchParams,
}: Readonly<CustomerSimulatorPageProps>) {
  const params = await searchParams;
  const personaId = firstParam(params.persona);
  const driverTerm = firstParam(params.driver)?.trim() || undefined;
  const freightRef = firstParam(params.freight)?.trim() || undefined;

  const [customers, drivers] = await Promise.all([
    listPersonas("CUSTOMER"),
    listPersonas("DRIVER"),
  ]);
  const persona =
    customers.status === "ok"
      ? customers.personas.find((item) => item.userId === personaId)
      : undefined;
  const [target, trip, recent] = persona
    ? await Promise.all([
        findTargetDriver(driverTerm),
        freightRef ? getCustomerTrip(persona.userId, freightRef) : Promise.resolve(null),
        listPersonaFreights(persona.userId),
      ])
    : [null, null, null];

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <PageHeader
        title="Cliente simulado"
        description="Para a equipa do motorista: a consola faz de cliente, cria um frete perto do motorista, mostra o código de entrega, confirma a receção e avalia."
      />
      <PersonaPicker
        action={ROUTES.customerSimulator}
        kind="CUSTOMER"
        result={customers}
        selectedId={persona?.userId}
        keep={{ driver: driverTerm }}
      />
      {personaId && !persona && customers.status === "ok" && (
        <p role="alert" className="text-error text-xs">
          Esta conta não é uma persona de cliente da consola.
        </p>
      )}
      {persona && target && recent && (
        <CustomerSimulatorView
          persona={persona}
          driverPersonas={drivers.status === "ok" ? drivers.personas : []}
          driverTerm={driverTerm}
          target={target}
          trip={trip}
          recent={recent}
        />
      )}
    </div>
  );
}
