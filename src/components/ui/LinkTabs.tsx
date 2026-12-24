import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { tabBadgeVariants, tabListVariants, tabVariants } from "./Tabs.styles";

export interface LinkTabItem {
  id: string;
  label: string;
  href: string;
  icon?: ReactNode;
  badge?: number | string;
}

export interface LinkTabsProps {
  tabs: readonly LinkTabItem[];
  activeTab: string;
  /** Accessible name of the tab row, e.g. "Filas de aprovação". */
  label: string;
  variant?: "pill" | "segmented" | "underline";
  size?: "sm" | "md";
  className?: string;
}

/**
 * Same look as the `Tabs` of the design system, but each tab is a link: the active tab lives in the
 * URL (e.g. `?queue=vehicles`), so the page that renders it stays a Server Component.
 */
export function LinkTabs({
  tabs,
  activeTab,
  label,
  variant = "underline",
  size = "md",
  className,
}: Readonly<LinkTabsProps>) {
  return (
    <nav
      aria-label={label}
      className={cn(tabListVariants({ variant }), "overflow-x-auto", className)}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <Link
            key={tab.id}
            href={tab.href}
            scroll={false}
            aria-current={isActive ? "page" : undefined}
            data-active={isActive}
            className={cn(tabVariants({ variant, size, active: isActive }), "group shrink-0")}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <>
                {/* Separates label and badge in the accessible name; flex layout ignores it */}{" "}
                <span className={tabBadgeVariants({ variant, active: isActive })}>{tab.badge}</span>
              </>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
