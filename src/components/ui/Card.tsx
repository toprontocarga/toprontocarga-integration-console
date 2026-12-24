import React from "react";
import { cn } from "@/lib/utils";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  variant?: "default" | "muted" | "outline";
}

export function Card({
  children,
  className = "",
  variant = "default",
  ...props
}: Readonly<CardProps>) {
  const variantClasses = {
    default: "border-border/80 bg-surface shadow-2xs",
    muted: "border-border/60 bg-surface-muted shadow-none",
    outline: "border-border bg-transparent shadow-none",
  };

  return (
    <div className={cn("rounded-2xl border", variantClasses[variant], className)} {...props}>
      {children}
    </div>
  );
}
