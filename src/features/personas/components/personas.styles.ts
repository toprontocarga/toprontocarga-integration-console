export const personaStyles = {
  card: "flex flex-col gap-4 p-5",
  section: "flex flex-col gap-3",
  grid: "grid grid-cols-1 gap-3 sm:grid-cols-2",
  kindGroup: "flex flex-wrap gap-2",
  kindOption:
    "border-border has-[:checked]:border-primary has-[:checked]:bg-brand-primary-soft flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium",
  tableWrapper: "border-border overflow-x-auto rounded-xl border",
  table: "w-full min-w-[760px] border-collapse text-left text-xs",
  th: "text-text-muted bg-surface-muted px-3 py-2 font-medium",
  td: "border-border border-t px-3 py-2 align-top",
  link: "text-primary font-medium underline-offset-2 hover:underline",
  mono: "font-mono text-[11px]",
  actions: "flex flex-wrap gap-2",
  picker: "flex flex-col gap-3 sm:flex-row sm:items-end",
} as const;
