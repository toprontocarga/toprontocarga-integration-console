import { cva } from "class-variance-authority";

/** One trip step: done, the one the backend accepts now, or still ahead. */
export const stepVariants = cva(
  "flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3 py-2",
  {
    variants: {
      state: {
        done: "border-border text-text-muted",
        current: "border-primary bg-brand-primary-soft",
        pending: "border-border text-text-subtle border-dashed",
      },
    },
    defaultVariants: { state: "pending" },
  },
);

export const driverSimStyles = {
  card: "flex flex-col gap-4 p-5",
  section: "flex flex-col gap-3",
  grid: "grid grid-cols-1 gap-4 lg:grid-cols-2",
  header: "flex flex-wrap items-start justify-between gap-3",
  row: "flex flex-wrap items-center gap-2",
  steps: "flex flex-col gap-2",
  stepLabel: "flex items-center gap-2 text-xs font-medium",
  list: "flex flex-col gap-2",
  offer:
    "border-border flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3 py-2",
  mono: "font-mono text-[11px]",
  link: "text-primary font-medium underline-offset-2 hover:underline",
  formRow: "flex flex-col gap-3 sm:flex-row sm:items-end",
  issues: "text-warning flex list-disc flex-col gap-1 pl-5 text-xs",
  events: "border-border ml-2 flex flex-col gap-1 border-l pl-3 text-xs",
} as const;
