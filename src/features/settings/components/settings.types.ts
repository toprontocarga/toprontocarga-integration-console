import type { ActionResult, ActionState } from "@/lib/actions/action-result";

/** A Server Action as the settings forms call it (already bound to its ids, if any). */
export type SettingsFormAction<T> = (
  previous: ActionState<T>,
  formData: FormData,
) => Promise<ActionResult<T>>;
