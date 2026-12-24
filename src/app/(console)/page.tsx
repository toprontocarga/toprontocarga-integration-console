import type { Metadata } from "next";
import { connection } from "next/server";
import { ApiHealthOverview, getApiHealth } from "@/features/api-health";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = { title: "Visão geral" };

export default async function OverviewPage() {
  // The health is checked on every request, never at build time
  await connection();
  const report = await getApiHealth();

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <PageHeader
        title="Visão geral"
        description="Estado das quatro APIs do backend e da sessão admin que a consola usa."
      />
      <ApiHealthOverview initialReport={report} />
    </div>
  );
}
