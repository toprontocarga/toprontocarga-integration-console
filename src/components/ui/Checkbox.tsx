"use client";

import React, { forwardRef, useId } from "react";
import { cn } from "@/lib/utils";
import { InputError } from "./InputError";

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: React.ReactNode;
  /** Helper text under the label. */
  description?: string;
  error?: string;
  wrapperClassName?: string;
}

/** Native checkbox with its label; same tokens as `Input`. */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, description, error, wrapperClassName = "", className = "", id, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const descriptionId = description ? `${inputId}-description` : undefined;

    return (
      <div className={cn("flex flex-col", wrapperClassName)}>
        <div className="flex items-start gap-2.5">
          <input
            ref={ref}
            id={inputId}
            type="checkbox"
            aria-describedby={descriptionId}
            className={cn(
              "accent-primary border-border mt-0.5 size-4 shrink-0 cursor-pointer rounded disabled:cursor-not-allowed",
              className,
            )}
            {...props}
          />
          <div className="flex flex-col gap-0.5">
            <label
              htmlFor={inputId}
              className="text-text-base cursor-pointer text-[13px] font-medium"
            >
              {label}
            </label>
            {description ? (
              <span id={descriptionId} className="text-text-muted text-xs">
                {description}
              </span>
            ) : null}
          </div>
        </div>
        {error ? <InputError message={error} /> : null}
      </div>
    );
  },
);

Checkbox.displayName = "Checkbox";
