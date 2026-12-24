"use client";

import React, { forwardRef, useId } from "react";
import { InputError } from "./InputError";
import { cn } from "@/lib/utils";
import { FormLabel } from "./Typography";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  wrapperClassName?: string;
  minRows?: number;
}

/**
 * Shared Textarea component.
 * Mirrors the visual language of Input.tsx — same border radius, tokens and
 * error state. Supports an optional left icon (same slot as Input).
 */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    { label, error, leftIcon, wrapperClassName = "", minRows = 3, className = "", id, ...props },
    ref,
  ) => {
    // Always link the label to the field, even when no id is passed
    const generatedId = useId();
    const textareaId = id ?? generatedId;

    return (
      <div className={cn("w-full", wrapperClassName)}>
        {label ? <FormLabel htmlFor={textareaId}>{label}</FormLabel> : null}

        <div className="relative w-full">
          {leftIcon ? (
            <span className="text-text-subtle pointer-events-none absolute top-3.5 left-3.5">
              {leftIcon}
            </span>
          ) : null}

          <textarea
            ref={ref}
            id={textareaId}
            rows={minRows}
            className={cn(
              "bg-surface text-text-base placeholder:text-text-placeholder focus:border-border-focus w-full resize-none rounded-[14px] border py-3 font-sans text-[14px] transition outline-none",
              leftIcon ? "pl-11" : "pl-4",
              "pr-4",
              error ? "border-error focus:border-error" : "border-border focus:border-border-focus",
              className,
            )}
            {...props}
          />
        </div>

        {error ? <InputError message={error} /> : null}
      </div>
    );
  },
);

Textarea.displayName = "Textarea";
