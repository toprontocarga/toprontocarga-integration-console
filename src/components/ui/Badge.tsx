import React from "react";
import { cn } from "@/lib/utils";
import { badgeVariants, type BadgeVariant } from "./Badge.styles";

export type { BadgeVariant };

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

/** Small rounded label (status, tag or counter). */
export function Badge({
  variant = "default",
  children,
  className,
  ...props
}: Readonly<BadgeProps>) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {children}
    </span>
  );
}
