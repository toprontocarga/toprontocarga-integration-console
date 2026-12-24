export type ButtonVariant = "primary" | "soft" | "outline" | "secondary" | "social" | "danger";
export type ButtonSize = "sm" | "md" | "lg";
export type ButtonRounded = "full" | "lg" | "md";

export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  rounded?: ButtonRounded;
  fullWidth?: boolean;
  /** primary/soft only: `false` renders the soft "not ready" look, `true` the solid one. */
  isActive?: boolean;
}

// btn-typography applies font-family/size/weight/tracking from globals.css
const BASE =
  "inline-flex items-center justify-center transition-all duration-200 outline-none select-none active:scale-[0.99] btn-typography";

const ROUNDED: Record<ButtonRounded, string> = {
  full: "rounded-full",
  lg: "rounded-[14px]",
  md: "rounded-[10px]",
};

const SIZE: Record<ButtonSize, string> = {
  sm: "h-9.5 px-4",
  md: "h-11 px-5",
  lg: "h-12 px-6",
};

function variantClasses(variant: ButtonVariant, isActive?: boolean): string {
  switch (variant) {
    case "primary":
      if (isActive === false)
        return "bg-brand-primary-soft text-brand-primary-text hover:bg-brand-primary-soft-hover disabled:opacity-75 disabled:cursor-not-allowed";
      if (isActive === true)
        return "bg-primary text-white hover:bg-primary-700 shadow-sm cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed";
      return "bg-primary text-white hover:bg-primary-700 shadow-sm disabled:bg-brand-primary-soft disabled:text-brand-primary-text disabled:cursor-not-allowed";
    case "soft":
      return isActive
        ? "bg-brand-primary-soft-hover text-brand-primary hover:bg-primary-100 shadow-sm cursor-pointer disabled:opacity-70"
        : "bg-brand-primary-soft text-brand-primary-text hover:bg-brand-primary-soft-hover cursor-pointer disabled:opacity-70";
    case "outline":
      return "border border-border bg-surface text-text-base hover:bg-surface-soft disabled:opacity-50 disabled:cursor-not-allowed";
    case "social":
      return "border border-border bg-surface text-text-base hover:bg-surface-soft gap-3 disabled:opacity-50";
    case "secondary":
      return "bg-surface-soft text-text-base hover:bg-border-light disabled:opacity-50 disabled:cursor-not-allowed";
    case "danger":
      return "bg-[#C00000] text-white hover:bg-[#a00000] shadow-sm disabled:opacity-50 disabled:cursor-not-allowed";
  }
}

/** Class list of a button — also usable on links that must look like buttons. */
export function buttonClassName({
  variant = "primary",
  size = "lg",
  rounded = "full",
  fullWidth = true,
  isActive,
}: ButtonStyleOptions = {}): string {
  return [
    BASE,
    ROUNDED[rounded],
    SIZE[size],
    fullWidth ? "w-full" : "",
    variantClasses(variant, isActive),
  ].join(" ");
}
