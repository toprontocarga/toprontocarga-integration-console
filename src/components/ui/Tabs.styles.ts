import { cva } from "class-variance-authority";

/** Container of the tab buttons. */
export const tabListVariants = cva("flex items-center", {
  variants: {
    variant: {
      underline: "border-border gap-6 overflow-x-auto border-b",
      segmented: "border-border bg-surface-muted rounded-xl border p-1",
      pill: "border-border/80 bg-surface gap-1 rounded-full border p-1 shadow-2xs",
    },
    fullWidth: { true: "w-full", false: "" },
  },
  defaultVariants: { variant: "pill", fullWidth: false },
});

/** One tab button. */
export const tabVariants = cva("flex cursor-pointer items-center transition-all select-none", {
  variants: {
    variant: {
      underline: "group gap-2 border-b-2 font-semibold tracking-wide",
      segmented: "justify-center gap-1.5 rounded-lg font-medium",
      pill: "justify-center gap-1.5 rounded-full font-semibold tracking-wide",
    },
    size: { sm: "text-[11px]", md: "text-xs" },
    active: { true: "", false: "" },
    fullWidth: { true: "", false: "" },
    disabled: { true: "cursor-not-allowed opacity-40", false: "" },
  },
  compoundVariants: [
    { variant: "underline", size: "sm", className: "py-2" },
    { variant: "underline", size: "md", className: "py-3" },
    { variant: "underline", active: true, className: "border-primary text-primary" },
    {
      variant: "underline",
      active: false,
      className: "text-text-muted hover:border-border hover:text-text-base border-transparent",
    },

    { variant: "segmented", size: "sm", className: "px-2.5 py-1" },
    { variant: "segmented", size: "md", className: "px-3.5 py-1.5" },
    {
      variant: "segmented",
      active: true,
      className: "bg-surface text-text-base font-semibold shadow-2xs",
    },
    { variant: "segmented", active: false, className: "text-text-muted hover:text-text-base" },

    { variant: "pill", size: "sm", className: "px-3 py-1" },
    { variant: "pill", size: "md", className: "px-4 py-1.5" },
    { variant: "pill", active: true, className: "bg-primary text-white shadow-xs" },
    {
      variant: "pill",
      active: false,
      className: "text-text-muted hover:text-text-base hover:bg-surface-muted",
    },

    { variant: ["segmented", "pill"], fullWidth: true, className: "flex-1" },
  ],
  defaultVariants: {
    variant: "pill",
    size: "md",
    active: false,
    fullWidth: false,
    disabled: false,
  },
});

/** Counter shown next to a tab label. */
export const tabBadgeVariants = cva("rounded-full text-[10px] font-bold", {
  variants: {
    variant: {
      underline: "px-1.5 py-0.5",
      segmented: "bg-surface-muted text-text-muted px-1.5",
      pill: "flex h-4 min-w-4 items-center justify-center px-1",
    },
    active: { true: "", false: "" },
  },
  compoundVariants: [
    { variant: "underline", active: true, className: "bg-brand-primary-soft text-primary" },
    { variant: "underline", active: false, className: "bg-surface-muted text-text-muted" },
    { variant: "pill", active: true, className: "text-primary bg-white" },
    { variant: "pill", active: false, className: "bg-surface-muted text-text-muted" },
  ],
  defaultVariants: { variant: "pill", active: false },
});
