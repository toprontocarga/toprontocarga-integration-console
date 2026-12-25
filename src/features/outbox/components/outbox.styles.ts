import { cva } from "class-variance-authority";

/** A message card: new messages (arrived after the page opened) stand out until marked as seen. */
export const messageCardVariants = cva(
  "flex flex-col gap-3 rounded-2xl border p-4 transition-colors duration-300 sm:flex-row sm:items-start sm:justify-between",
  {
    variants: {
      isNew: {
        true: "border-primary/40 bg-brand-primary-soft",
        false: "border-border/80 bg-surface",
      },
    },
    defaultVariants: { isNew: false },
  },
);

export const outboxStyles = {
  list: "flex flex-col gap-3",
  toolbar: "flex flex-wrap items-center justify-between gap-3",
  unseenBanner:
    "border-primary/30 bg-brand-primary-soft flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3",
  messageBody: "flex min-w-0 flex-1 flex-col gap-1.5",
  messageMeta: "flex flex-wrap items-center gap-2",
  recipient: "text-text-base font-mono text-xs font-semibold break-all",
  content: "text-text-base text-xs leading-5 break-words whitespace-pre-wrap",
  codeBox: "flex shrink-0 items-center gap-2 sm:flex-col sm:items-end",
  code: "text-text-base font-mono text-xl font-semibold tracking-[0.2em]",
} as const;
