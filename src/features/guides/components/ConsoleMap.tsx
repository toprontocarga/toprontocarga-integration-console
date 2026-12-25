import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { SectionTitle } from "@/components/ui/Typography";
import type { ConsolePageSummary } from "../types";
import { guideStyles } from "./guides.styles";

export interface ConsoleMapProps {
  pages: readonly ConsolePageSummary[];
}

/** Every page of the menu with what it solves, so a team finds the right one at a glance. */
export function ConsoleMap({ pages }: Readonly<ConsoleMapProps>) {
  return (
    <Card>
      <section aria-labelledby="console-map-title" className={guideStyles.card}>
        <SectionTitle id="console-map-title">Mapa da consola</SectionTitle>
        <ul className={guideStyles.list}>
          {pages.map((page) => (
            <li key={page.key} className={guideStyles.item}>
              <Link href={page.href} className={guideStyles.itemLink}>
                {page.label}
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
              <p className={guideStyles.itemText}>{page.help}</p>
            </li>
          ))}
        </ul>
      </section>
    </Card>
  );
}
