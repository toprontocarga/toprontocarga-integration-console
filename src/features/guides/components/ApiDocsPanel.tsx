import { ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { SectionTitle } from "@/components/ui/Typography";
import type { ApiDocsLink } from "../types";
import { guideStyles } from "./guides.styles";

export interface ApiDocsPanelProps {
  links: readonly ApiDocsLink[];
  postmanUrl: string;
}

/** API reference of each API and the ways into Postman; every link opens in a new tab. */
export function ApiDocsPanel({ links, postmanUrl }: Readonly<ApiDocsPanelProps>) {
  return (
    <Card>
      <section aria-labelledby="api-docs-title" className={guideStyles.card}>
        <SectionTitle id="api-docs-title">Documentação das APIs</SectionTitle>
        <ul className={guideStyles.list}>
          {links.map((link) => (
            <li key={link.id} className={guideStyles.item}>
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className={guideStyles.itemLink}
              >
                {link.name}
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
              <p className={guideStyles.itemText}>{link.usedBy}</p>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-2">
          <h3 className={guideStyles.subheading}>Postman</h3>
          <p className={guideStyles.note}>
            Em cada página de referência, o botão de download do documento OpenAPI dá o JSON ou o
            YAML da API, que o Postman importa em «Import».
          </p>
          <p className={guideStyles.note}>
            A equipa do backend mantém também uma{" "}
            <a
              href={postmanUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={guideStyles.itemLink}
            >
              coleção Postman
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>{" "}
            no repositório do backend: abre-se só com acesso a esse repositório, que se pede à
            equipa do backend.
          </p>
        </div>
      </section>
    </Card>
  );
}
