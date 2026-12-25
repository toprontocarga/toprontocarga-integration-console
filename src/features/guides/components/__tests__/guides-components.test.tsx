import { render, screen, within } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { COMMON_RECIPES } from "@/features/guides/content/common";
import { CUSTOMER_GUIDE } from "@/features/guides/content/customer";
import { DRIVER_GUIDE } from "@/features/guides/content/driver";
import type { ApiDocsLink } from "@/features/guides/types";
import { buildConsoleMap } from "@/features/guides/utils";
import { ApiDocsPanel } from "../ApiDocsPanel";
import { ConsoleMap } from "../ConsoleMap";
import { GuidesTabs } from "../GuidesTabs";
import { TeamGuide } from "../TeamGuide";

const docs: ApiDocsLink[] = [
  { id: "customer", name: "Customer API", usedBy: "App do cliente", url: "https://c.test/ref" },
  { id: "driver", name: "Driver API", usedBy: "App do motorista", url: "https://d.test/ref" },
];

describe("GuidesTabs", () => {
  it("links both teams and marks the active one", () => {
    render(<GuidesTabs activeTeam="driver" />);

    const tabs = screen.getByRole("navigation", { name: "Guias por equipa" });
    expect(within(tabs).getByRole("link", { name: "Equipa do cliente" })).toHaveAttribute(
      "href",
      "/guides?team=customer",
    );
    expect(within(tabs).getByRole("link", { name: "Equipa do motorista" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});

describe("TeamGuide", () => {
  it("shows the customer recipes, then the shared ones, with links to the pages", () => {
    render(<TeamGuide team={CUSTOMER_GUIDE} commonRecipes={COMMON_RECIPES} />);

    const team = screen.getByRole("region", { name: "Equipa do cliente" });
    expect(within(team).getByText("App do cliente")).toBeInTheDocument();
    const topUp = within(team).getByRole("article", { name: "Carregar a carteira" });
    expect(within(topUp).getAllByRole("listitem")).toHaveLength(4);
    expect(within(topUp).getByRole("link", { name: "Pagamentos" })).toHaveAttribute(
      "href",
      "/payments",
    );
    const kyc = within(team).getByRole("article", { name: "Aprovar o KYC do cliente" });
    expect(within(kyc).getAllByRole("link", { name: "Aprovações" })[0]).toHaveAttribute(
      "href",
      "/approvals?queue=customer-kyc",
    );

    const common = screen.getByRole("region", { name: "Para as duas equipas" });
    expect(
      within(common).getByRole("article", { name: "Ler um código de SMS ou email" }),
    ).toBeInTheDocument();
  });

  it("shows the driver recipes for the driver team", () => {
    render(<TeamGuide team={DRIVER_GUIDE} commonRecipes={[]} />);

    const team = screen.getByRole("region", { name: "Equipa do motorista" });
    const support = within(team).getByRole("article", { name: "Responder no suporte" });
    expect(support).toHaveTextContent("«Enviar resposta»");
    expect(within(support).getByRole("link", { name: "Suporte" })).toHaveAttribute(
      "href",
      "/support",
    );
    expect(
      within(team).queryByRole("article", { name: "Carregar a carteira" }),
    ).not.toBeInTheDocument();
  });
});

describe("ApiDocsPanel", () => {
  it("opens each API reference and the Postman collection in a new tab", () => {
    render(<ApiDocsPanel links={docs} postmanUrl="https://github.test/postman.json" />);

    const panel = screen.getByRole("region", { name: "Documentação das APIs" });
    const driver = within(panel).getByRole("link", { name: "Driver API" });
    expect(driver).toHaveAttribute("href", "https://d.test/ref");
    expect(driver).toHaveAttribute("target", "_blank");
    expect(driver).toHaveAttribute("rel", "noopener noreferrer");
    expect(within(panel).getByText("App do motorista")).toBeInTheDocument();
    expect(within(panel).getByRole("link", { name: "coleção Postman" })).toHaveAttribute(
      "href",
      "https://github.test/postman.json",
    );
    expect(panel).toHaveTextContent("documento OpenAPI");
  });
});

describe("ConsoleMap", () => {
  it("links every page of the menu with what it solves", () => {
    render(<ConsoleMap pages={buildConsoleMap()} />);

    const map = screen.getByRole("region", { name: "Mapa da consola" });
    expect(within(map).getByRole("link", { name: "Caixa de saída" })).toHaveAttribute(
      "href",
      "/outbox",
    );
    expect(within(map).queryByRole("link", { name: "Guias" })).not.toBeInTheDocument();
    expect(map).toHaveTextContent("só para consulta");
  });
});
