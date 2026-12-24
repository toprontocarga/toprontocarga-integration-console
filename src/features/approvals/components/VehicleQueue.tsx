import { Card } from "@/components/ui/Card";
import { BodyText, MutedText } from "@/components/ui/Typography";
import { formatDateTime } from "@/lib/utils";
import { reviewVehicle } from "../actions/review-vehicle";
import type { PendingVehicle, QueueResult } from "../types";
import { approvalStyles } from "./approvals.styles";
import { DocumentLinks } from "./DocumentLinks";
import { QueueState } from "./QueueState";
import { ReviewDecision } from "./ReviewDecision";

function describe(vehicle: PendingVehicle): string {
  const parts = [vehicle.brand, vehicle.model, vehicle.color, vehicle.year?.toString()];
  return parts.filter(Boolean).join(" · ") || "Sem marca nem modelo";
}

/** New vehicles and vehicles with a sensitive change, waiting for verification (UC-ADM-07). */
export function VehicleQueue({ result }: Readonly<{ result: QueueResult<PendingVehicle> }>) {
  return (
    <QueueState result={result} emptyMessage="Nenhum veículo à espera de verificação.">
      {(items) => (
        <ul className={approvalStyles.list}>
          {items.map((vehicle) => (
            <li key={vehicle.id}>
              <Card className={approvalStyles.card}>
                <div className={approvalStyles.details}>
                  <BodyText className="font-semibold">{vehicle.plate}</BodyText>
                  <div className={approvalStyles.meta}>
                    <MutedText>{describe(vehicle)}</MutedText>
                    <MutedText>{vehicle.capacityKg.toLocaleString("pt-AO")} kg</MutedText>
                    <MutedText>Alterado a {formatDateTime(vehicle.updatedAt)}</MutedText>
                  </div>
                  <DocumentLinks
                    links={vehicle.photoUrls.map((url, index) => ({
                      label: `Foto ${index + 1}`,
                      url,
                    }))}
                  />
                </div>
                <div className={approvalStyles.decision}>
                  <ReviewDecision
                    action={reviewVehicle.bind(null, vehicle.id)}
                    subject={`veículo ${vehicle.plate}`}
                    reasonMinLength={1}
                  />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </QueueState>
  );
}
