import type { z } from "zod";
import type { devUserSchema } from "./schemas/dev-user.schema";

export type DevUser = z.infer<typeof devUserSchema>;
export type DevUserRole = DevUser["role"];
export type DevUserWallet = NonNullable<DevUser["wallet"]>;
export type DevUserDeposit = DevUserWallet["recentDeposits"][number];
export type DevUserWithdrawal = DevUserWallet["recentWithdrawals"][number];
export type DevUserVerification = DevUser["identityVerifications"][number];
export type DevUserDriver = NonNullable<DevUser["driver"]>;
export type DevUserVehicle = DevUserDriver["vehicles"][number];
export type DevUserCompany = DevUser["companies"][number];

/** Result of opening one account by id (`/users/[id]`). */
export type UserLookupResult =
  { status: "ok"; user: DevUser } | { status: "not-found" } | { status: "error"; message: string };

/**
 * One line of the account state: what the apps' team needs to know, and the console page that
 * acts on it, when there is one.
 * - `ok`: nothing to do;
 * - `pending`: waits for someone (the app, the team or an approval);
 * - `blocked`: stops the account from going on until it is solved;
 * - `info`: context, never a problem.
 */
export type AccountCheckTone = "ok" | "pending" | "blocked" | "info";

export interface AccountCheck {
  id: string;
  tone: AccountCheckTone;
  title: string;
  description?: string;
  action?: { label: string; href: string };
}

/** Filter of `GET admin/dev/users`: exactly one way of finding the account. */
export type UserSearchFilter = { userId: string } | { phone: string } | { email: string };

export type UserSearchResult =
  | { status: "idle" }
  | { status: "invalid"; term: string; message: string }
  | { status: "error"; term: string; message: string }
  | { status: "ok"; term: string; users: DevUser[] };
