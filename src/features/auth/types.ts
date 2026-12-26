import type { ActionErrors } from "@/lib/actions/action-result";

/**
 * State of the login form: `null` until the first try. A successful login never returns (it
 * redirects), so the state only ever holds a refusal, with the username to keep in the field.
 */
export type LoginFormState = { error: ActionErrors; username: string } | null;
