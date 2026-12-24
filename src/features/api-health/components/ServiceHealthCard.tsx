import type { ServiceHealth } from "../types";
import { SERVICE_LABELS, SLOW_RESPONSE_MS, STATUS_LABELS } from "../constants";
import { formatUptime } from "../utils";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { BodyText, MutedText, SectionTitle } from "@/components/ui/Typography";
import { STATUS_BADGE_VARIANT, STATUS_DOT_CLASS } from "./api-health.styles";

export interface ServiceHealthCardProps {
  health: ServiceHealth;
}

/** One backend API: status, response time, uptime and the error when it fails. */
export function ServiceHealthCard({ health }: Readonly<ServiceHealthCardProps>) {
  const label = SERVICE_LABELS[health.service];
  const headingId = `service-health-${health.service}`;
  const isSlow = health.latencyMs !== null && health.latencyMs > SLOW_RESPONSE_MS;

  return (
    <Card className="flex flex-col gap-4 p-5" aria-labelledby={headingId} role="group">
      <div className="flex items-start justify-between gap-3">
        <div>
          <SectionTitle as="h3" id={headingId}>
            {label.name}
          </SectionTitle>
          <MutedText as="p">{label.usedBy}</MutedText>
        </div>
        <Badge variant={STATUS_BADGE_VARIANT[health.status]} className="shrink-0 gap-1.5">
          <span
            aria-hidden="true"
            className={cn("h-1.5 w-1.5 rounded-full", STATUS_DOT_CLASS[health.status])}
          />
          {STATUS_LABELS[health.status]}
        </Badge>
      </div>

      <dl className="grid grid-cols-2 gap-3">
        <div>
          <MutedText as="dt">Resposta</MutedText>
          <BodyText as="dd" className={cn("font-semibold", isSlow && "text-warning")}>
            {health.latencyMs === null ? "—" : `${health.latencyMs} ms`}
          </BodyText>
        </div>
        <div>
          <MutedText as="dt">Ativa há</MutedText>
          <BodyText as="dd" className="font-semibold">
            {health.uptimeSeconds === null ? "—" : formatUptime(health.uptimeSeconds)}
          </BodyText>
        </div>
      </dl>

      {health.error && (
        <MutedText as="p" className="text-error">
          {health.error}
        </MutedText>
      )}
    </Card>
  );
}
