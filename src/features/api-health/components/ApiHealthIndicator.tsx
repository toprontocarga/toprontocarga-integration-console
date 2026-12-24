"use client";

import Link from "next/link";
import { useApiHealth } from "../hooks/useApiHealth";
import { summarizeApiHealth } from "../utils";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { STATUS_DOT_CLASS } from "./api-health.styles";

const PILL_CLASS =
  "border-border bg-surface text-text-muted inline-flex h-8 items-center gap-2 rounded-full border px-3 text-xs font-medium";

/** Compact health of the APIs for the top bar; links to the overview. */
export function ApiHealthIndicator() {
  const { data: report } = useApiHealth();

  if (!report) {
    return (
      <span className={PILL_CLASS} role="status">
        <span aria-hidden="true" className="bg-grey-300 h-2 w-2 animate-pulse rounded-full" />A
        verificar APIs…
      </span>
    );
  }

  const summary = summarizeApiHealth(report);
  const adminLabel = report.adminSession.status === "active" ? "admin ativo" : "sem admin";

  return (
    <Link
      href={ROUTES.overview}
      className={cn(PILL_CLASS, "hover:bg-surface-soft hover:text-text-base transition-colors")}
      aria-label={`Saúde das APIs: ${summary.upCount} de ${summary.total} operacionais, ${adminLabel}`}
    >
      <span
        aria-hidden="true"
        className={cn("h-2 w-2 rounded-full", STATUS_DOT_CLASS[summary.overall])}
      />
      {summary.upCount}/{summary.total} APIs · {adminLabel}
    </Link>
  );
}
