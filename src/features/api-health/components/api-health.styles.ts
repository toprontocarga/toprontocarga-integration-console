import type { BadgeVariant } from "@/components/ui/Badge";
import type { ServiceHealthStatus } from "../types";

export const STATUS_DOT_CLASS: Record<ServiceHealthStatus, string> = {
  up: "bg-success",
  degraded: "bg-warning",
  down: "bg-error",
};

export const STATUS_BADGE_VARIANT: Record<ServiceHealthStatus, BadgeVariant> = {
  up: "success",
  degraded: "warning",
  down: "error",
};
