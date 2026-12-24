"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { NAV_SECTIONS, isNavItemActive } from "@/constants/navigation";
import { cn } from "@/lib/utils";
import { MutedText } from "@/components/ui/Typography";
import { SidebarNavItem } from "./SidebarNavItem";

/** Fixed sidebar: logo, console name and the modules of the plan by section. */
export function ConsoleSidebar() {
  const pathname = usePathname();

  return (
    <aside className="border-border bg-surface hidden h-screen w-60 shrink-0 flex-col border-r md:flex">
      <div className="flex h-15 flex-col justify-center px-4">
        <Image
          src="/img/topronto.png"
          alt="ToPronto Carga"
          width={110}
          height={44}
          className="h-auto w-27.5 object-contain"
          priority
        />
      </div>
      <MutedText as="p" className="text-text-subtle px-4 pb-3 text-[11px] font-medium">
        Consola de integração
      </MutedText>

      <div className="flex-1 overflow-y-auto px-3 pb-4">
        {NAV_SECTIONS.map((section, index) => (
          <div key={section.title} className={cn(index > 0 && "border-border mt-3 border-t pt-3")}>
            <MutedText
              as="p"
              className="text-text-subtle mb-2 px-1 text-[10.5px] font-semibold tracking-wider uppercase"
            >
              {section.title}
            </MutedText>
            <nav aria-label={section.title} className="space-y-1">
              {section.items.map((item) => (
                <SidebarNavItem
                  key={item.key}
                  item={item}
                  isActive={isNavItemActive(pathname, item)}
                />
              ))}
            </nav>
          </div>
        ))}
      </div>
    </aside>
  );
}
