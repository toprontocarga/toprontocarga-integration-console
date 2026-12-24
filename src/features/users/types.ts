import type { z } from "zod";
import type { devUserSchema } from "./schemas/dev-user.schema";

export type DevUser = z.infer<typeof devUserSchema>;
export type DevUserRole = DevUser["role"];
export type DevUserWallet = NonNullable<DevUser["wallet"]>;
export type DevUserDeposit = DevUserWallet["recentDeposits"][number];
export type DevUserWithdrawal = DevUserWallet["recentWithdrawals"][number];
export type DevUserVerification = DevUser["identityVerifications"][number];

/** Filter of `GET admin/dev/users`: exactly one way of finding the account. */
export type UserSearchFilter = { userId: string } | { phone: string } | { email: string };

export type UserSearchResult =
  | { status: "idle" }
  | { status: "invalid"; term: string; message: string }
  | { status: "error"; term: string; message: string }
  | { status: "ok"; term: string; users: DevUser[] };
