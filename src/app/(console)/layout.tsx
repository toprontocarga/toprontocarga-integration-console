import { redirect } from "next/navigation";
import { ApiHealthIndicator } from "@/features/api-health";
import { SessionMenu } from "@/features/auth";
import { ROUTES } from "@/constants/routes";
import { getConsoleUser } from "@/lib/auth/console-session";
import { env } from "@/lib/env";
import { ConsoleSidebar } from "@/components/layout/ConsoleSidebar";
import { ConsoleTopbar } from "@/components/layout/ConsoleTopbar";

/**
 * Chrome of every console page: sidebar, top bar with API health, environment badge and session.
 * The proxy already sends visitors without a session to the login; this is the second check.
 */
export default async function ConsoleLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getConsoleUser();
  if (!user) redirect(ROUTES.login);

  return (
    <div className="bg-surface-muted text-text-base flex h-screen w-full overflow-hidden">
      <ConsoleSidebar />
      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        <ConsoleTopbar
          environmentLabel={env.NEXT_PUBLIC_ENVIRONMENT_LABEL}
          status={<ApiHealthIndicator />}
          account={<SessionMenu username={user.username} />}
        />
        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
