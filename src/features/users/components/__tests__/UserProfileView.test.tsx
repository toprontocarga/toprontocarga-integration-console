import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UserProfileView, UsersView } from "@/features/users";
import { buildDevUser, buildDriver, buildWallet } from "@/tests/fixtures/dev-user";

const driver = buildDevUser({
  id: "drv-1",
  firstName: "Bruno",
  lastName: "Mendes",
  phone: "+244923000222",
  role: "DRIVER",
  driver: buildDriver({ isVerified: false, position: null, rating: 4.26 }),
});

describe("UserProfileView", () => {
  it("lists what blocks the account, each problem linking to the page that solves it", () => {
    render(<UserProfileView user={driver} />);

    const state = screen.getByRole("list", { name: "Estado da conta" });
    expect(within(state).getByText("Conta de motorista por aprovar")).toBeInTheDocument();
    expect(
      within(state).getByRole("link", { name: "Aprovar: Conta de motorista por aprovar" }),
    ).toHaveAttribute("href", "/approvals?queue=driver-kyc&q=drv-1");
    expect(within(state).getByText("Bloqueado:", { exact: false })).toBeInTheDocument();
    expect(screen.getByText("Bloqueios: 1")).toBeInTheDocument();
    expect(screen.getByText("Pendentes: 3")).toBeInTheDocument();
  });

  it("links the actions of the account", () => {
    render(<UserProfileView user={driver} />);

    const actions = screen.getByRole("navigation", { name: "Ações sobre a conta" });
    expect(within(actions).getByRole("link", { name: "Mensagens enviadas" })).toHaveAttribute(
      "href",
      "/outbox?to=%2B244923000222",
    );
    expect(within(actions).getByRole("link", { name: "Fretes" })).toHaveAttribute(
      "href",
      "/freights?userId=drv-1",
    );
  });

  it("shows the driver profile and the vehicles", () => {
    render(<UserProfileView user={driver} />);

    expect(screen.getByRole("heading", { name: "Motorista" })).toBeInTheDocument();
    expect(screen.getByText("4.3")).toBeInTheDocument();
    expect(screen.getByText("A app ainda não enviou")).toBeInTheDocument();
    const vehicles = screen.getByRole("table", { name: "Veículos do motorista" });
    expect(within(vehicles).getByText("LD-12-34-AB")).toBeInTheDocument();
    expect(within(vehicles).getByText("Verificado")).toBeInTheDocument();
    expect(screen.getByText("Nenhum documento submetido.")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Carteira" })).not.toBeInTheDocument();
  });

  it("shows the wallet with a link to the payments page, and the companies", () => {
    render(
      <UserProfileView
        user={buildDevUser({
          id: "user-ana",
          wallet: buildWallet({ balanceCents: 1_500_050 }),
          companies: [
            {
              companyId: "c1",
              name: "Transportes Kianda",
              nif: "5417000000",
              permissionLevel: "OWNER",
              memberStatus: "ACTIVE",
              documents: [
                {
                  documentTypeCode: "alvara",
                  status: "PENDING",
                  uploadedAt: "2026-12-24T09:30:00.000Z",
                },
              ],
            },
          ],
        })}
      />,
    );

    expect(
      screen.getByRole("link", { name: "Ver movimentos e simular pagamentos" }),
    ).toHaveAttribute("href", "/payments?q=user-ana");
    expect(screen.getByText("Transportes Kianda")).toBeInTheDocument();
    expect(screen.getByText("Documentos: alvara (por rever)")).toBeInTheDocument();
  });

  it("says when nothing blocks the account", () => {
    render(
      <UserProfileView
        user={buildDevUser({
          identityVerifications: [
            {
              id: "v-1",
              documentTypeCode: "BI",
              documentTypeName: "Bilhete de Identidade",
              status: "APPROVED",
              hasSelfie: true,
              requiresManualReview: false,
              manualReviewReason: null,
              rejectionReason: null,
              expirationDate: null,
              createdAt: "2026-12-24T09:30:00.000Z",
            },
          ],
          wallet: buildWallet(),
        })}
      />,
    );

    expect(screen.getByText("Nada bloqueia esta conta")).toBeInTheDocument();
    const verifications = screen.getByRole("table", { name: "Verificações de identidade" });
    expect(within(verifications).getByText("Aprovada")).toBeInTheDocument();
  });
});

describe("UsersView", () => {
  it("shows each account found with its summary and a link to its page", () => {
    render(
      <UsersView
        search={{
          status: "ok",
          term: "923",
          users: [
            driver,
            buildDevUser({
              id: "user-ana",
              identityVerifications: [
                {
                  id: "v-1",
                  documentTypeCode: "BI",
                  documentTypeName: "Bilhete de Identidade",
                  status: "APPROVED",
                  hasSelfie: true,
                  requiresManualReview: false,
                  manualReviewReason: null,
                  rejectionReason: null,
                  expirationDate: null,
                  createdAt: "2026-12-24T09:30:00.000Z",
                },
              ],
              wallet: buildWallet(),
            }),
          ],
        }}
      />,
    );

    const [bruno, ana] = screen.getAllByRole("listitem");
    expect(within(bruno!).getByText("1 bloqueio")).toBeInTheDocument();
    expect(within(bruno!).getByText("3 pendentes")).toBeInTheDocument();
    expect(
      within(bruno!).getByRole("link", { name: "Ver o estado da conta de Bruno Mendes" }),
    ).toHaveAttribute("href", "/users/drv-1");
    expect(within(ana!).getByText("Tudo em ordem")).toBeInTheDocument();
  });

  it("asks for a search before any", () => {
    render(<UsersView search={{ status: "idle" }} />);

    expect(screen.getByText(/Procura a tua conta de teste/)).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Contas encontradas" })).not.toBeInTheDocument();
  });
});
