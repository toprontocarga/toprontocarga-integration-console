"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/actions/action-result";
import { Button, type ButtonProps } from "./Button";

export interface ActionButtonProps extends Omit<ButtonProps, "onClick" | "type" | "isLoading"> {
  /** A Server Action bound to its arguments. */
  action: () => Promise<ActionResult<unknown>>;
}

/** Runs one Server Action and reports the backend's answer in a toast. */
export function ActionButton({ action, children, ...props }: Readonly<ActionButtonProps>) {
  const [isPending, startTransition] = useTransition();

  const handleClick = () => {
    startTransition(async () => {
      const result = await action();
      if (result.error) {
        toast.error(
          result.error.general?.[0] ?? Object.values(result.error).flat()[0] ?? "Pedido recusado.",
        );
      } else {
        toast.success(result.message);
      }
    });
  };

  return (
    <Button type="button" {...props} isLoading={isPending} onClick={handleClick}>
      {children}
    </Button>
  );
}
