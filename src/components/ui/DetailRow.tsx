import React from "react";
import { cn } from "@/lib/utils";

export interface DetailRowProps {
  label: string | React.ReactNode;
  value: React.ReactNode;
  className?: string;
  labelClassName?: string;
  valueClassName?: string;
  hasBorder?: boolean;
  showColon?: boolean;
  labelWidth?: string;
}

export function DetailRow({
  label,
  value,
  className = "",
  labelClassName = "",
  valueClassName = "",
  hasBorder = false,
  showColon = true,
  labelWidth,
}: Readonly<DetailRowProps>) {
  if (showColon) {
    return (
      <div
        className={cn(
          "flex items-start py-2.5 text-xs",
          hasBorder ? "border-border/40 border-b" : "",
          className,
        )}
      >
        <span
          className={cn(
            "text-text-muted shrink-0 font-normal",
            labelWidth || "w-44",
            labelClassName,
          )}
        >
          {label}
        </span>
        <span className="text-text-muted mr-3 font-normal">:</span>
        <span className={cn("text-text-base flex-1 font-semibold", valueClassName)}>{value}</span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center justify-between py-2.5 text-xs",
        hasBorder ? "border-border/40 border-b" : "",
        className,
      )}
    >
      <span className={cn("text-text-muted", labelClassName)}>{label}</span>
      <span className={cn("text-text-base font-medium", valueClassName)}>{value}</span>
    </div>
  );
}
