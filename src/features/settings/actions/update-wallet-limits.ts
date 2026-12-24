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
  WALLET_LIMIT_AMOUNT_KEYS,
  walletLimitsFormSchema,
  walletLimitVersionSchema,
  walletTypeSchema,
} from "../schemas/wallet-limits.schema";
import type { WalletLimitVersion } from "../types";
import { toWalletLimitsBody } from "../utils";

const FORM_FIELDS = ["expectedVersion", ...WALLET_LIMIT_AMOUNT_KEYS, "freeWithdrawalsPerWeek"];

function textOf(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/**
 * `PUT admin/payments/wallet-limits/:walletType` (UC-ADM-23): saves a new version of a wallet
 * type's limits and fees. The backend refuses limits above the provider's, a minimum above its
 * maximum, and a version that someone else saved first (409).
 */
export async function updateWalletLimits(
  walletType: string,
  _previous: ActionState<WalletLimitVersion>,
  formData: FormData,
): Promise<ActionResult<WalletLimitVersion>> {
  // Bound on the server but sent back by the browser: never trusted as part of the URL
  const type = walletTypeSchema.safeParse(walletType);
  if (!type.success) return validationFailure(type.error);

  const form = walletLimitsFormSchema.safeParse(
    Object.fromEntries(FORM_FIELDS.map((name) => [name, textOf(formData, name)])),
  );
  if (!form.success) return validationFailure(form.error);

  try {
    const { data, message } = await adminRequest({
      path: `admin/payments/wallet-limits/${type.data}`,
      method: "PUT",
      body: toWalletLimitsBody(form.data),
      schema: walletLimitVersionSchema,
    });
    revalidatePath(ROUTES.settings);
    return { data, message };
  } catch (error) {
    return actionFailure(error, { action: "updateWalletLimits", walletType: type.data });
  }
}
