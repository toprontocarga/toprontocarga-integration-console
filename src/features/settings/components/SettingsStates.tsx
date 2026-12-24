import { CircleAlert } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SETTING_SOURCES } from "../constants";
import type { SettingSource } from "../types";
import { settingsStyles } from "./settings.styles";

/** A read that failed: the backend's message, in place of the panel. */
export function LoadErrorState({ title, message }: Readonly<{ title: string; message: string }>) {
  return (
    <EmptyState
      icon={<CircleAlert className="size-6" aria-hidden />}
      title={title}
      description={message}
    />
  );
}

/** Where a value comes from (backoffice, `.env` or code default). */
export function SourceBadge({ source }: Readonly<{ source: SettingSource }>) {
  const { label, variant } = SETTING_SOURCES[source];
  return <Badge variant={variant}>{label}</Badge>;
}

/** The form-level error (backend refusal, nothing changed), announced to screen readers. */
export function FormError({ message }: Readonly<{ message?: string }>) {
  if (!message) return null;
  return (
    <p role="alert" className={settingsStyles.formError}>
      {message}
    </p>
  );
}
