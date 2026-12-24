import Link from "next/link";
import type { NavItem } from "@/constants/navigation";
import { cn } from "@/lib/utils";

type ItemState = "comingSoon" | "active" | "idle";

const STATE_CLASS: Record<ItemState, string> = {
  comingSoon: "text-text-muted cursor-not-allowed opacity-50",
  active: "bg-surface-muted text-text-base font-semibold",
  idle: "text-text-muted hover:bg-surface-soft hover:text-text-base",
};

export interface SidebarNavItemProps {
  item: NavItem;
  isActive: boolean;
}

/** Sidebar entry: a link, or a disabled module of a later phase ("Brevemente"). */
export function SidebarNavItem({ item, isActive }: Readonly<SidebarNavItemProps>) {
  let state: ItemState = "idle";
  if (item.kind === "comingSoon") state = "comingSoon";
  else if (isActive) state = "active";

  const Icon = item.icon;
  const className = cn(
    "group flex h-9.5 w-full items-center gap-3 rounded-xl px-3 text-left transition-all duration-150",
    STATE_CLASS[state],
  );

  const content = (
    <>
      <Icon
        aria-hidden="true"
        strokeWidth={1.75}
        className={cn(
          "h-4.5 w-4.5 shrink-0 transition-transform duration-150 group-hover:scale-105",
          isActive ? "opacity-100" : "opacity-70",
        )}
      />
      <span className="sidebar-typography truncate">{item.label}</span>
    </>
  );

  if (item.kind === "link") {
    return (
      <Link href={item.href} aria-current={isActive ? "page" : undefined} className={className}>
        {content}
      </Link>
    );
  }

  return (
    <span aria-disabled="true" className={className}>
      {content}
      <span className="bg-surface-muted text-text-subtle ml-auto rounded-full px-2 py-0.5 text-[9.5px] font-semibold">
        Brevemente
      </span>
    </span>
  );
}
