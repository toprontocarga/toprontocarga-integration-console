"use client";

import { forwardRef, useId } from "react";
import { ChevronDown } from "lucide-react";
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
  /** First, empty option (e.g. "Escolhe uma persona"). */
  placeholder?: string;
  wrapperClassName?: string;
}

/** Native select with the look of `Input`: keyboard and screen reader support come for free. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    { label, error, options, placeholder, className = "", wrapperClassName = "", id, ...props },
    ref,
  ) => {
    const generatedId = useId();
    const selectId = id ?? generatedId;

    return (
      <div className={cn("w-full", wrapperClassName)}>
        {label ? <FormLabel htmlFor={selectId}>{label}</FormLabel> : null}
        <div className="relative w-full">
          <select
            ref={ref}
            id={selectId}
            aria-invalid={error ? true : undefined}
            className={cn(
              "bg-surface text-text-base focus:border-border-focus h-11.5 w-full cursor-pointer appearance-none rounded-[14px] border pr-10 pl-4 font-sans text-[14px] transition outline-none",
              error ? "border-error focus:border-error" : "border-border focus:border-border-focus",
              className,
            )}
            {...props}
          >
            {placeholder !== undefined && <option value="">{placeholder}</option>}
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="text-text-subtle pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2"
            aria-hidden="true"
          />
        </div>
        {error ? <InputError message={error} /> : null}
      </div>
    );
  },
);

Select.displayName = "Select";
