import { DetailRow } from "@/components/ui/DetailRow";
import { MutedText } from "@/components/ui/Typography";
import { formatDateTime } from "@/lib/utils";
import { DRIVER_STATUS_LABELS } from "../constants";
import type { DevUserDriver } from "../types";
import { driverPositionText, driverSuspensionText } from "../utils";
import { userStyles } from "./users.styles";

function VehicleTable({ vehicles }: Readonly<{ vehicles: DevUserDriver["vehicles"] }>) {
  if (vehicles.length === 0) return <MutedText>Nenhum veículo registado.</MutedText>;
  return (
    <div className={userStyles.tableWrapper}>
      <table className={userStyles.table}>
        <caption className="sr-only">Veículos do motorista</caption>
        <thead>
          <tr>
            <th className={userStyles.th}>Matrícula</th>
            <th className={userStyles.th}>Tipo</th>
            <th className={userStyles.th}>Capacidade</th>
            <th className={userStyles.th}>Estado</th>
            <th className={userStyles.th}>Registado</th>
          </tr>
        </thead>
        <tbody>
          {vehicles.map((vehicle) => (
            <tr key={vehicle.id}>
              <td className={`${userStyles.td} ${userStyles.mono}`}>{vehicle.plate}</td>
              <td className={userStyles.td}>
                {vehicle.vehicleTypeName}{" "}
                <span className="text-text-muted">({vehicle.vehicleTypeCode})</span>
              </td>
              <td className={userStyles.td}>{vehicle.capacityKg.toLocaleString("pt-AO")} kg</td>
              <td className={userStyles.td}>{vehicle.verified ? "Verificado" : "Por verificar"}</td>
              <td className={userStyles.td}>{formatDateTime(vehicle.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Driver profile: availability, rating, position, suspension and vehicles. */
export function DriverProfile({ driver }: Readonly<{ driver: DevUserDriver }>) {
  return (
    <div className="flex flex-col gap-4">
      <div className={userStyles.details}>
        <DetailRow label="Estado" value={DRIVER_STATUS_LABELS[driver.status] ?? driver.status} />
        <DetailRow label="KYC aprovado" value={driver.isVerified ? "Sim" : "Não"} />
        <DetailRow label="Avaliação" value={driver.rating.toFixed(1)} />
        <DetailRow
          label="Última vez online"
          value={driver.lastOnlineAt ? formatDateTime(driver.lastOnlineAt) : "Nunca"}
        />
        <DetailRow label="Posição" value={driverPositionText(driver)} />
        <DetailRow label="Suspensão" value={driverSuspensionText(driver)} />
      </div>
      <VehicleTable vehicles={driver.vehicles} />
    </div>
  );
}
