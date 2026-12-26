"use server";

import { redirect } from "next/navigation";
import { ROUTES } from "@/constants/routes";
import { endConsoleSession, getConsoleUser } from "@/lib/auth/console-session";
import { logger } from "@/lib/logger";

/** Ends the console session and goes to the login page. */
export async function logout(): Promise<void> {
  const user = await getConsoleUser();
  await endConsoleSession();
  if (user) logger.audit("Console logout", { consoleUser: user.username });
  redirect(ROUTES.login);
}
