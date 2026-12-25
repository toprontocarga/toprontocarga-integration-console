"use client";

import { useActionState } from "react";
import { toast } from "sonner";
import type { ActionErrors, ActionState } from "@/lib/actions/action-result";
import type { CatalogFormAction } from "../components/catalog.types";

export interface UseCatalogFormOptions<T> {
  /** Runs after a save the backend accepted (e.g. to clear a creation form). */
  onSuccess?: (data: T) => void;
}

export interface CatalogFormState {
  errors: ActionErrors | undefined;
  formAction: (formData: FormData) => void;
  isPending: boolean;
}

function warningsOf(data: unknown): string[] {
  if (typeof data !== "object" || data === null || !("warnings" in data)) return [];
  const { warnings } = data as { warnings: unknown };
  return Array.isArray(warnings) ? warnings.filter((item) => typeof item === "string") : [];
}

/**
 * A catalog form driven by its Server Action: the backend's confirmation as a toast, and each
 * warning it sent back (e.g. "no active vehicle can carry this cargo") as a warning toast.
 */
export function useCatalogForm<T>(
  action: CatalogFormAction<T>,
  options: UseCatalogFormOptions<T> = {},
): CatalogFormState {
  const [state, formAction, isPending] = useActionState<ActionState<T>, FormData>(
    async (previous, formData) => {
      const result = await action(previous, formData);
      if (!result.error) {
        // Here, not in an effect: the item may change place in the same render
        toast.success(result.message);
        for (const warning of warningsOf(result.data)) toast.warning(warning);
        options.onSuccess?.(result.data);
      }
      return result;
    },
    null,
  );
  return { errors: state?.error, formAction, isPending };
}
