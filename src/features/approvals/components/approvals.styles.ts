export const approvalStyles = {
  list: "flex flex-col gap-4",
  card: "flex flex-col gap-4 p-5 lg:flex-row lg:items-start lg:justify-between",
  details: "flex min-w-0 flex-1 flex-col gap-2",
  decision: "w-full shrink-0 lg:w-80",
  meta: "flex flex-wrap gap-x-4 gap-y-1",
  links: "flex flex-wrap gap-x-3 gap-y-1 text-xs",
  link: "text-primary font-medium underline-offset-2 hover:underline",
} as const;
