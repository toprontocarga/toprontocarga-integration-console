"use server";

import { revalidatePath } from "next/cache";
import { ROUTES } from "@/constants/routes";
import {
  actionFailure,
  validationFailure,
  type ActionResult,
  type ActionState,
} from "@/lib/actions/action-result";
import { adminRequest } from "@/lib/api/admin-client";
import {
  operationalSettingListSchema,
  operationalSettingsFormSchema,
  SETTING_FIELD_PREFIX,
} from "../schemas/operational-settings.schema";

export interface OperationalSettingsUpdate {
  /** Names of the parameters that were saved. */
  changed: string[];
}

/**
 * `PATCH admin/settings/operational` (UC-ADM-12) with the fields of the form, which sends only the
 * parameters that changed. New values apply to new requests and events.
 */
export async function updateOperationalSettings(
  _previous: ActionState<OperationalSettingsUpdate>,
  formData: FormData,
): Promise<ActionResult<OperationalSettingsUpdate>> {
  const fields: Record<string, string> = {};
  for (const [name, value] of formData.entries()) {
    if (name.startsWith(SETTING_FIELD_PREFIX) && typeof value === "string") {
      fields[name.slice(SETTING_FIELD_PREFIX.length)] = value;
    }
  }
  const form = operationalSettingsFormSchema.safeParse(fields);
  if (!form.success) return validationFailure(form.error);

  try {
    const { message } = await adminRequest({
      path: "admin/settings/operational",
      method: "PATCH",
      body: form.data,
      schema: operationalSettingListSchema,
    });
    revalidatePath(ROUTES.settings);
    return { data: { changed: Object.keys(form.data) }, message };
  } catch (error) {
    return actionFailure(error, {
      action: "updateOperationalSettings",
      settings: Object.keys(form.data).join(","),
    });
  }
}
