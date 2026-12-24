"use client";

import React, { forwardRef } from "react";
import {
  buttonClassName,
  type ButtonRounded,
  type ButtonSize,
  type ButtonVariant,
} from "./Button.styles";
import { cn } from "@/lib/utils";
import { SpinnerIcon } from "@/components/icons/SpinnerIcon";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  rounded?: ButtonRounded;
  fullWidth?: boolean;
  isLoading?: boolean;
  loadingText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  isActive?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = "primary",
      size = "lg",
      rounded = "full",
      fullWidth = true,
      isLoading = false,
      loadingText,
      leftIcon,
      rightIcon,
      isActive,
      disabled,
      className = "",
      type = "button",
      ...props
    },
    ref,
  ) => {
    const isButtonDisabled = disabled || isLoading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isButtonDisabled}
        className={cn(
          buttonClassName({ variant, size, rounded, fullWidth, isActive }),
          isButtonDisabled ? "cursor-not-allowed" : "cursor-pointer",
          className,
        )}
        {...props}
      >
        {isLoading ? (
          <span className="flex items-center justify-center gap-2">
            <SpinnerIcon />
            <span>{loadingText || "A carregar..."}</span>
          </span>
        ) : (
          <span className="flex items-center justify-center gap-2 text-center">
            {leftIcon ? (
              <span className="inline-flex shrink-0 items-center">{leftIcon}</span>
            ) : null}
            <span className="inline-flex items-center gap-1.5">{children}</span>
            {rightIcon ? (
              <span className="inline-flex shrink-0 items-center">{rightIcon}</span>
            ) : null}
          </span>
        )}
      </button>
    );
  },
);

Button.displayName = "Button";
