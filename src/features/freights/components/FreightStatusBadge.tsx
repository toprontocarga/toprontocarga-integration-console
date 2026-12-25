import { Badge } from "@/components/ui/Badge";
import { freightStatusLabel, freightStatusVariant } from "../utils";

/** Status of a freight with the label the apps show. */
export function FreightStatusBadge({ status }: Readonly<{ status: string }>) {
  return <Badge variant={freightStatusVariant(status)}>{freightStatusLabel(status)}</Badge>;
}
