import { cva } from "class-variance-authority";

/** One chat line: customer on one side, driver on the other, status changes in the middle. */
export const chatBubbleVariants = cva("flex max-w-[85%] flex-col gap-0.5 rounded-2xl px-3 py-2", {
  variants: {
    side: {
      customer: "bg-surface-muted self-start",
      driver: "bg-brand-primary-soft self-end",
      system: "text-text-muted self-center bg-transparent text-center",
    },
  },
  defaultVariants: { side: "customer" },
});

export const freightStyles = {
  card: "flex flex-col gap-4 p-5",
  section: "flex flex-col gap-3",
  header: "flex flex-wrap items-start justify-between gap-3",
  headerTitle: "flex flex-wrap items-center gap-2",
  trackingCode: "text-text-base font-mono text-base font-semibold",
  grid: "grid grid-cols-1 gap-4 lg:grid-cols-2",
  details: "flex flex-col",
  tableWrapper: "border-border overflow-x-auto rounded-xl border",
  table: "w-full min-w-[720px] border-collapse text-left text-xs",
  th: "text-text-muted bg-surface-muted px-3 py-2 font-medium",
  td: "border-border border-t px-3 py-2 align-top",
  mono: "font-mono text-[11px]",
  link: "text-primary font-medium underline-offset-2 hover:underline",
  timeline: "border-border ml-2 flex flex-col gap-4 border-l pl-5",
  timelineItem: "relative flex flex-col gap-0.5",
  timelineDot: "bg-primary absolute top-1 -left-[25.5px] size-2.5 rounded-full",
  chat: "flex flex-col gap-2",
  filters: "flex flex-col gap-4",
  // "Abrir frete" on the left, the status filter on the right; stacked on small screens
  toolbar: "flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between",
  toolbarForm: "flex flex-col gap-3 sm:flex-row sm:items-start",
} as const;
