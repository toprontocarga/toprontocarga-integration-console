import { CheckCircle2, Circle, CircleDot } from "lucide-react";
import { ActionButton } from "@/components/ui/ActionButton";
import type { FreightDetail } from "@/features/freights";
import type { GeoPoint } from "@/lib/geo";
import {
  capturePickupProof,
  deliverFreight,
  goToPickup,
  registerArrival,
  startTrip,
} from "../actions/trip-steps";
import type { TripStep, TripStepId } from "../types";
import { DeliveryForm } from "./DeliveryForm";
import { driverSimStyles, stepVariants } from "./driver-simulator.styles";

const STATE_ICONS = {
  done: <CheckCircle2 className="text-success size-4" aria-hidden="true" />,
  current: <CircleDot className="text-primary size-4" aria-hidden="true" />,
  pending: <Circle className="size-4" aria-hidden="true" />,
} as const;

const STATE_NAMES = { done: "feita", current: "agora", pending: "por fazer" } as const;

export interface TripStepsProps {
  personaId: string;
  freight: FreightDetail;
  steps: readonly TripStep[];
  /** Where the driver is: "Ir para a recolha" starts from here. */
  position: GeoPoint;
  deliveryCode: string | null;
}

function stepAction(id: TripStepId, personaId: string, freightId: string, position: GeoPoint) {
  switch (id) {
    case "go-to-pickup":
      return goToPickup.bind(null, personaId, freightId, position);
    case "arrival":
      return registerArrival.bind(null, personaId, freightId);
    case "pickup-proof":
      return capturePickupProof.bind(null, personaId, freightId);
    case "start-trip":
      return startTrip.bind(null, personaId, freightId);
    case "delivery":
      return null;
  }
}

/** One button per step; only the step valid for the current status can be pressed. */
export function TripSteps({
  personaId,
  freight,
  steps,
  position,
  deliveryCode,
}: Readonly<TripStepsProps>) {
  return (
    <ol className={driverSimStyles.steps} aria-label="Etapas da viagem">
      {steps.map((step) => {
        const action = stepAction(step.id, personaId, freight.id, position);
        return (
          <li
            key={step.id}
            className={stepVariants({ state: step.state })}
            aria-current={step.state === "current" ? "step" : undefined}
          >
            <span className={driverSimStyles.stepLabel}>
              {STATE_ICONS[step.state]}
              {step.label}
              <span className="sr-only"> ({STATE_NAMES[step.state]})</span>
            </span>
            {step.state === "current" && action && (
              <ActionButton action={action} size="sm" rounded="md" fullWidth={false}>
                {step.label}
              </ActionButton>
            )}
            {step.state === "current" && step.id === "delivery" && (
              <DeliveryForm
                action={deliverFreight.bind(null, personaId, freight.id)}
                recipientName={freight.recipientName}
                needsCode={freight.deliveryCode !== null}
                deliveryCode={deliveryCode}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
