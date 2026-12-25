"use client";

import React, { forwardRef, useId } from "react";
import { cn } from "@/lib/utils";
import { InputError } from "./InputError";
import { FormLabel } from "./Typography";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: readonly SelectOption[];
  wrapperClassName?: string;
}

/** Native select with the look of `Input`. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, options, wrapperClassName = "", className = "", id, ...props }, ref) => {
    const generatedId = useId();
    const selectId = id ?? generatedId;

    return (
      <div className={cn("w-full", wrapperClassName)}>
        {label ? <FormLabel htmlFor={selectId}>{label}</FormLabel> : null}
        <select
          ref={ref}
          id={selectId}
          className={cn(
            "bg-surface text-text-base h-11.5 w-full cursor-pointer rounded-[14px] border px-4 font-sans text-[14px] transition outline-none",
            error ? "border-error focus:border-error" : "border-border focus:border-border-focus",
            className,
          )}
          {...props}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {error ? <InputError message={error} /> : null}
      </div>
    );
  },
);

Select.displayName = "Select";
