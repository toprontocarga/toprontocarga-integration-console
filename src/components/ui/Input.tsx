"use client";

import React, { forwardRef, useId, useState } from "react";
import { InputError } from "./InputError";
import { cn } from "@/lib/utils";
import { Eye, EyeOff } from "lucide-react";
import { FormLabel } from "./Typography";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  isPassword?: boolean;
  wrapperClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      leftIcon,
      rightIcon,
      isPassword = false,
      type = "text",
      className = "",
      wrapperClassName = "",
      id,
      ...props
    },
    ref,
  ) => {
    const [showPassword, setShowPassword] = useState(false);
    // Always link the label to the field, even when no id is passed
    const generatedId = useId();
    const inputId = id ?? generatedId;

    const inputType = isPassword ? (showPassword ? "text" : "password") : type;

    return (
      <div className={cn("w-full", wrapperClassName)}>
        {label ? <FormLabel htmlFor={inputId}>{label}</FormLabel> : null}

        <div className="relative w-full">
          {leftIcon ? (
            <span className="text-text-subtle pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2">
              {leftIcon}
            </span>
          ) : null}

          <input
            ref={ref}
            id={inputId}
            type={inputType}
            className={cn(
              "bg-surface text-text-base placeholder:text-text-placeholder focus:border-border-focus h-11.5 w-full rounded-[14px] border font-sans text-[14px] transition outline-none",
              leftIcon ? "pl-11" : "pl-4",
              isPassword || rightIcon ? "pr-11" : "pr-4",
              error ? "border-error focus:border-error" : "border-border focus:border-border-focus",
              className,
            )}
            {...props}
          />

          {isPassword ? (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              tabIndex={-1}
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              className="text-text-muted hover:text-text-base absolute top-1/2 right-3.5 -translate-y-1/2 cursor-pointer transition"
            >
              {showPassword ? (
                <Eye size={18} strokeWidth={1.6} aria-hidden="true" />
              ) : (
                <EyeOff size={18} strokeWidth={1.6} aria-hidden="true" />
              )}
            </button>
          ) : rightIcon ? (
            <span className="text-text-subtle pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2">
              {rightIcon}
            </span>
          ) : null}
        </div>

        {error ? <InputError message={error} /> : null}
      </div>
    );
  },
);

Input.displayName = "Input";
