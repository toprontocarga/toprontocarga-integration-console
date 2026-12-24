import { ApiHealthIndicator } from "@/features/api-health";
import { env } from "@/lib/env";
import { ConsoleSidebar } from "@/components/layout/ConsoleSidebar";
import { ConsoleTopbar } from "@/components/layout/ConsoleTopbar";

/** Chrome of every console page: sidebar, top bar with API health and environment badge. */
export default function ConsoleLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="bg-surface-muted text-text-base flex h-screen w-full overflow-hidden">
      <ConsoleSidebar />
      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        <ConsoleTopbar
          environmentLabel={env.NEXT_PUBLIC_ENVIRONMENT_LABEL}
          status={<ApiHealthIndicator />}
        />
        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
