export const guideStyles = {
  card: "flex flex-col gap-4 p-5",
  subheading: "text-text-base text-sm font-semibold",
  team: "flex flex-col gap-4",
  teamApp: "text-primary text-xs font-semibold tracking-wide uppercase",
  recipes: "flex flex-col gap-4",
  recipeTitle: "text-text-base text-base font-semibold",
  recipeWhen: "text-text-muted text-xs",
  steps: "marker:text-text-subtle list-decimal space-y-2 pl-5 text-sm",
  step: "text-text-base leading-relaxed",
  stepLink:
    "text-primary ml-1 inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap underline-offset-2 hover:underline",
  list: "flex flex-col gap-3",
  item: "flex flex-col gap-0.5",
  itemLink:
    "text-primary inline-flex items-center gap-1 text-sm font-medium underline-offset-2 hover:underline",
  itemText: "text-text-muted text-xs leading-relaxed",
  note: "text-text-muted text-xs leading-relaxed",
} as const;
