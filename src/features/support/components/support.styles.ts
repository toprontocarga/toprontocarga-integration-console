import { cva } from "class-variance-authority";

/** One message: support on the right, the person who wrote in on the left. */
export const supportBubbleVariants = cva(
  "flex max-w-[85%] flex-col gap-0.5 rounded-2xl px-3 py-2",
  {
    variants: {
      side: {
        requester: "bg-surface-muted self-start",
        support: "bg-brand-primary-soft self-end",
      },
    },
    defaultVariants: { side: "requester" },
  },
);

export const supportStyles = {
  card: "flex flex-col gap-4 p-5",
  section: "flex flex-col gap-3",
  grid: "grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]",
  details: "flex flex-col",
  tableWrapper: "border-border overflow-x-auto rounded-xl border",
  table: "w-full min-w-[760px] border-collapse text-left text-xs",
  th: "text-text-muted bg-surface-muted px-3 py-2 font-medium",
  td: "border-border border-t px-3 py-2 align-top",
  mono: "font-mono text-[11px]",
  link: "text-primary font-medium underline-offset-2 hover:underline",
  messages: "flex flex-col gap-2",
  liveBar: "flex flex-wrap items-center gap-2",
  badges: "flex flex-wrap gap-1",
} as const;
