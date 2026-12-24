import type { ButtonVariant } from "@/components/ui/Button.styles";
import type { ActionResult, ActionState } from "@/lib/actions/action-result";

export type SimulationAction<T> = (
  previous: ActionState<T>,
  formData: FormData,
) => Promise<ActionResult<T>>;

/** One outcome the provider can report, as a submit button (`name="outcome"`). */
export interface SimulationOutcome {
  value: string;
  label: string;
  variant?: ButtonVariant;
}
