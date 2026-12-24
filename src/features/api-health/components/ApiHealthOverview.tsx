"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import type { ApiHealthReport } from "../types";
import { useApiHealth } from "../hooks/useApiHealth";
import { API_HEALTH_REFRESH_MS } from "../constants";
import { formatTime } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { MutedText } from "@/components/ui/Typography";
import { AdminSessionCard } from "./AdminSessionCard";
import { ServiceHealthCard } from "./ServiceHealthCard";

export interface ApiHealthOverviewProps {
  /** Report rendered on the server, so the page shows data before the first poll. */
  initialReport: ApiHealthReport;
}

/** Health of the four APIs and of the admin session, refreshed by polling. */
export function ApiHealthOverview({ initialReport }: Readonly<ApiHealthOverviewProps>) {
  // Spinner only for a check the user asked for: polling stays silent, and the server and the
  // client render the button the same way (the query may already be fetching on hydration)
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { data: report = initialReport, isError, refetch } = useApiHealth(initialReport);

  const handleRefresh = () => {
    setIsRefreshing(true);
    void refetch().finally(() => setIsRefreshing(false));
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <MutedText as="p" aria-live="polite">
          Última verificação às {formatTime(report.checkedAt)} · atualiza a cada{" "}
          {API_HEALTH_REFRESH_MS / 1000} s
        </MutedText>
        <Button
          type="button"
          variant="outline"
          size="sm"
          rounded="lg"
          fullWidth={false}
          isLoading={isRefreshing}
          loadingText="A verificar…"
          leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          onClick={handleRefresh}
        >
          Verificar agora
        </Button>
      </div>

      {isError && (
        <MutedText as="p" role="alert" className="text-error">
          Não foi possível atualizar. A mostrar a última verificação.
        </MutedText>
      )}

      <section aria-label="Saúde das APIs" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {report.services.map((health) => (
          <ServiceHealthCard key={health.service} health={health} />
        ))}
      </section>

      <AdminSessionCard session={report.adminSession} />
    </div>
  );
}
