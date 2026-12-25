import { cva } from "class-variance-authority";

/** Icon colour of an account check, by tone. */
export const checkIconVariants = cva("mt-0.5 size-4 shrink-0", {
  variants: {
    tone: {
      ok: "text-emerald-600",
      pending: "text-amber-600",
      blocked: "text-error",
      info: "text-blue-600",
    },
  },
});

export const userStyles = {
  list: "flex flex-col gap-3",
  resultCard: "flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between",
  summary: "flex flex-wrap items-center gap-2",
  profileCard: "flex flex-col gap-4 p-5",
  section: "flex flex-col gap-3",
  checks: "divide-border/60 flex flex-col divide-y",
  check: "flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between",
  checkBody: "flex min-w-0 gap-3",
  actions: "flex flex-wrap gap-2",
  details: "grid grid-cols-1 gap-x-8 md:grid-cols-2",
  tableWrapper: "border-border overflow-x-auto rounded-xl border",
  table: "w-full min-w-[640px] border-collapse text-left text-xs",
  th: "text-text-muted bg-surface-muted px-3 py-2 font-medium",
  td: "border-border border-t px-3 py-2 align-top",
  mono: "font-mono text-[11px]",
} as const;
