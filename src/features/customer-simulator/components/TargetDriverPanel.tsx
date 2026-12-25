import Form from "next/form";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { DetailRow } from "@/components/ui/DetailRow";
import { Input } from "@/components/ui/Input";
import { MutedText } from "@/components/ui/Typography";
import { personaName, type Persona } from "@/features/personas";
import { DRIVER_STATUS_LABELS, userHref } from "@/features/users";
import { ROUTES } from "@/constants/routes";
import { formatPoint } from "@/lib/geo";
import type { TargetDriverResult } from "../types";
import { customerSimulatorHref } from "../utils";
import { customerSimStyles } from "./customer-simulator.styles";

export interface TargetDriverPanelProps {
  personaId: string;
  term?: string;
  result: TargetDriverResult;
  /** Driver personas, offered as a shortcut. */
  driverPersonas: readonly Persona[];
}

/** The driver the freight is made for: its account in the app, or a driver persona. */
export function TargetDriverPanel({
  personaId,
  term,
  result,
  driverPersonas,
}: Readonly<TargetDriverPanelProps>) {
  return (
    <div className="flex flex-col gap-3">
      <Form action={ROUTES.customerSimulator} className={customerSimStyles.formRow}>
        <input type="hidden" name="persona" value={personaId} />
        <Input
          name="driver"
          type="search"
          label="Motorista alvo (telefone, email ou ID)"
          placeholder="923 456 789"
          defaultValue={term}
          autoComplete="off"
          wrapperClassName="sm:max-w-md"
        />
        <Button type="submit" size="md" fullWidth={false}>
          Procurar motorista
        </Button>
      </Form>
      {driverPersonas.length > 0 && (
        <MutedText as="p">
          Ou uma persona:{" "}
          {driverPersonas.slice(0, 3).map((persona, index) => (
            <span key={persona.userId}>
              {index > 0 && " · "}
              <Link
                href={customerSimulatorHref({ persona: personaId, driver: persona.userId })}
                className={customerSimStyles.link}
              >
                {personaName(persona)}
              </Link>
            </span>
          ))}
        </MutedText>
      )}
      {(result.status === "not-found" || result.status === "error") && (
        <MutedText as="p" role="alert" className="text-error">
          {result.message}
        </MutedText>
      )}
      {result.status === "ok" && (
        <div className="flex flex-col">
          <DetailRow
            label="Motorista"
            value={
              <Link href={userHref(result.driver.userId)} className={customerSimStyles.link}>
                {result.driver.name}
              </Link>
            }
          />
          <DetailRow
            label="Estado"
            value={DRIVER_STATUS_LABELS[result.driver.status] ?? result.driver.status}
          />
          <DetailRow
            label="Posição"
            value={result.driver.position ? formatPoint(result.driver.position) : "Sem posição"}
          />
          <DetailRow
            label="Veículo verificado"
            value={
              result.driver.vehicleTypeName
                ? `${result.driver.vehicleTypeName} (${result.driver.vehicleTypeCode})`
                : "Nenhum: o motorista não recebe ofertas"
            }
          />
        </div>
      )}
    </div>
  );
}
