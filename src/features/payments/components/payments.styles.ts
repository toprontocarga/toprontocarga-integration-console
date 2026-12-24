export const paymentStyles = {
  walletCard: "flex flex-col gap-5 p-5",
  balances: "grid grid-cols-1 gap-3 sm:grid-cols-3",
  balance: "bg-surface-muted flex flex-col gap-0.5 rounded-xl px-4 py-3",
  tableWrapper: "border-border overflow-x-auto rounded-xl border",
  table: "w-full min-w-[640px] border-collapse text-left text-xs",
  th: "text-text-muted bg-surface-muted px-3 py-2 font-medium",
  td: "border-border border-t px-3 py-2 align-middle",
  mono: "font-mono text-[11px]",
} as const;
