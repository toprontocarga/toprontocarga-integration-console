import { Badge } from "@/components/ui/Badge";
import { ActionButton } from "@/components/ui/ActionButton";
import { DetailRow } from "@/components/ui/DetailRow";
import { MutedText } from "@/components/ui/Typography";
import { DEFAULT_DRIVER_POSITION, type Persona } from "@/features/personas";
import { DRIVER_STATUS_LABELS } from "@/features/users";
import { formatPoint } from "@/lib/geo";
import { formatDateTime } from "@/lib/utils";
import { setDriverOffline, setDriverOnline, setDriverPosition } from "../actions/driver-status";
import type { DriverSimulation, DriverStatus } from "../types";
import { driverSimStyles } from "./driver-simulator.styles";
import { PositionForm } from "./PositionForm";

/** Why the backend keeps the driver out of matching, in the words of UC-MOT-06. */
function eligibilityIssues(driver: DriverStatus): string[] {
  const { eligibility } = driver;
  const issues: string[] = [];
  if (!eligibility.isAccountApproved) issues.push("Conta de motorista por aprovar.");
  if (eligibility.hasExpiredDocuments) issues.push("Há documentos expirados.");
  if (eligibility.isSuspended) issues.push("Motorista suspenso.");
  if (eligibility.hasActiveWallet === false) issues.push("Carteira inativa.");
  if (eligibility.hasVerifiedVehicle === false) issues.push("Sem veículo verificado.");
  return issues;
}

export interface DriverStatusPanelProps {
  persona: Persona;
  status: DriverSimulation["status"];
}

/** Online or offline, why not in matching, and where the driver is. */
export function DriverStatusPanel({ persona, status }: Readonly<DriverStatusPanelProps>) {
  const position = persona.driver?.position ?? DEFAULT_DRIVER_POSITION;
  const driver = status.status === "ok" ? status.driver : null;
  const issues = driver ? eligibilityIssues(driver) : [];

  return (
    <div className="flex flex-col gap-3">
      {driver ? (
        <div className="flex flex-col">
          <DetailRow
            label="Estado"
            value={
              <span className={driverSimStyles.row}>
                {DRIVER_STATUS_LABELS[driver.status] ?? driver.status}
                {driver.inMatchingPool && <Badge variant="success">Recebe ofertas</Badge>}
              </span>
            }
          />
          <DetailRow
            label="Última vez online"
            value={driver.lastOnlineAt ? formatDateTime(driver.lastOnlineAt) : "—"}
          />
          <DetailRow
            label="Veículos verificados"
            value={persona.driver?.vehicleTypeCodes.join(", ") || "—"}
          />
          <DetailRow
            label="Posição"
            value={persona.driver?.position ? formatPoint(persona.driver.position) : "Sem posição"}
          />
        </div>
      ) : (
        <MutedText as="p" role="alert" className="text-error">
          Não foi possível ler o estado do motorista:{" "}
          {status.status === "error" ? status.message : ""}
        </MutedText>
      )}
      {issues.length > 0 && (
        <ul className={driverSimStyles.issues} aria-label="O que impede ficar online">
          {issues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      )}
      <div className={driverSimStyles.row}>
        <ActionButton
          action={setDriverOnline.bind(null, persona.userId)}
          size="sm"
          rounded="md"
          fullWidth={false}
        >
          Ficar online
        </ActionButton>
        <ActionButton
          action={setDriverOffline.bind(null, persona.userId)}
          variant="outline"
          size="sm"
          rounded="md"
          fullWidth={false}
        >
          Ficar offline
        </ActionButton>
      </div>
      <PositionForm action={setDriverPosition.bind(null, persona.userId)} position={position} />
    </div>
  );
}
