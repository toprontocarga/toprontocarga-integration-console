import type { ActionResult, ActionState } from "@/lib/actions/action-result";

/** A Server Action as the catalog forms call it (already bound to its item, if any). */
export type CatalogFormAction<T> = (
  previous: ActionState<T>,
  formData: FormData,
) => Promise<ActionResult<T>>;

/** One field of a catalog form, named as the backend names it in the request body. */
export interface CatalogFieldConfig {
  name: string;
  label: string;
  kind: "text" | "textarea" | "decimal" | "whole" | "checkbox";
  required?: boolean;
  placeholder?: string;
  /** Helper text under the field. */
  hint?: string;
  maxLength?: number;
}
