import type { ActionResult, ActionState } from "@/lib/actions/action-result";

/** A Server Action already bound to the item it decides (`reviewVehicle.bind(null, id)`). */
export type DecisionAction<T> = (
  previous: ActionState<T>,
  formData: FormData,
) => Promise<ActionResult<T>>;

export interface ReviewDecisionProps<T> {
  action: DecisionAction<T>;
  /** What is decided, for the buttons' accessible names, e.g. "KYC de Ana Lopes". */
  subject: string;
  approveLabel?: string;
  /** Value of `decision` when approving; driver KYC uses "APPROVE_DUPLICATE". */
  approveDecision?: string;
  /** Mandatory note that "Aprovar" asks for before submitting. */
  approveNote?: { name: string; label: string; placeholder?: string };
  /** Shortest rejection reason the backend accepts. */
  reasonMinLength: number;
  reasonMaxLength?: number;
}
