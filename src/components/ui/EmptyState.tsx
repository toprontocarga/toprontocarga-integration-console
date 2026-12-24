import React from "react";
import { BodyText, MutedText } from "./Typography";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className = "",
}: Readonly<EmptyStateProps>) {
  return (
    <div
      className={cn(
        "border-border bg-surface flex flex-col items-center justify-center rounded-xl border border-dashed p-8 text-center",
        className,
      )}
    >
      {icon && <div className="text-text-subtle mb-3">{icon}</div>}
      {title && <BodyText className="font-semibold">{title}</BodyText>}
      {description && <MutedText className="mt-1 max-w-sm">{description}</MutedText>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
