import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { toast } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ActionResult, ActionState } from "@/lib/actions/action-result";
import { buildFreightChat, buildFreightDetail } from "@/tests/fixtures/freight";
import { buildPersona } from "@/tests/fixtures/persona";
import type { CreatedOrder, CustomerTrip } from "@/features/customer-simulator/types";
import { CustomerTripPanel } from "../CustomerTripPanel";
import { FreightOrderForm } from "../FreightOrderForm";
import { TargetDriverPanel } from "../TargetDriverPanel";

const { push, refresh } = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh, replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/simulators/customer",
  useSearchParams: () => new URLSearchParams(),
}));

type OrderAction = (
  previous: ActionState<CreatedOrder>,
  formData: FormData,
) => Promise<ActionResult<CreatedOrder>>;

const CUSTOMER = buildPersona({ kind: "CUSTOMER" }).userId;
const DRIVER = buildPersona();

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

afterEach(() => {
  vi.restoreAllMocks();
  push.mockClear();
});

describe("FreightOrderForm", () => {
  function renderForm(action: OrderAction) {
    render(
      <FreightOrderForm
        action={action}
        personaId={CUSTOMER}
        driverTerm={DRIVER.userId}
        pickup={{ lat: -8.835121, lng: 13.237612 }}
        dropoff={{ lat: -8.854201, lng: 13.256703 }}
        vehicleTypeCode="moto"
        weightKg={20}
        recipientPhone="+244923999888"
      />,
    );
  }

  it("proposes the addresses and lets a known place be the destination", async () => {
    renderForm(vi.fn<OrderAction>());

    expect(screen.getByLabelText("Latitude de recolha")).toHaveValue(-8.835121);
    await userEvent.selectOptions(screen.getByLabelText("Destino conhecido"), "talatona");

    expect(screen.getByLabelText("Latitude de entrega")).toHaveValue(-8.9167);
    expect(screen.getByLabelText("Longitude de entrega")).toHaveValue(13.1833);
  });

  it("orders the freight and follows it", async () => {
    const action = vi.fn<OrderAction>().mockResolvedValue({
      data: {
        freightId: "f-1",
        trackingCode: "TP-20261225-AA11BB",
        totalPriceCents: 275_000,
        vehicleTypeName: "Motorizada",
      },
      message: "Frete TP-20261225-AA11BB criado: a oferta vai para os motoristas perto da recolha.",
    });
    renderForm(action);

    await userEvent.click(screen.getByRole("button", { name: "Cotar e criar frete" }));

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(
        `/simulators/customer?persona=${CUSTOMER}&driver=${DRIVER.userId}&freight=TP-20261225-AA11BB`,
      ),
    );
    expect(toast.success).toHaveBeenCalledWith(
      "Frete TP-20261225-AA11BB criado: a oferta vai para os motoristas perto da recolha.",
    );
    const sent = Object.fromEntries((action.mock.calls[0]?.[1] as FormData).entries());
    expect(sent).toMatchObject({
      vehicleTypeCode: "moto",
      weightKg: "20",
      recipientPhone: "+244923999888",
    });
  });

  it("shows the backend refusal and stays on the form", async () => {
    const action = vi
      .fn<OrderAction>()
      .mockResolvedValue({ error: { general: ["Saldo insuficiente na carteira."] } });
    renderForm(action);

    await userEvent.click(screen.getByRole("button", { name: "Cotar e criar frete" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Saldo insuficiente na carteira.");
    expect(push).not.toHaveBeenCalled();
  });
});

describe("TargetDriverPanel", () => {
  it("shows the target driver and the driver personas as shortcuts", () => {
    render(
      <TargetDriverPanel
        personaId={CUSTOMER}
        term={DRIVER.phone ?? undefined}
        driverPersonas={[DRIVER]}
        result={{
          status: "ok",
          driver: {
            userId: DRIVER.userId,
            name: "Duarte Persona",
            phone: DRIVER.phone,
            status: "AVAILABLE",
            position: { lat: -8.8383, lng: 13.2344 },
            vehicleTypeCode: "moto",
            vehicleTypeName: "Motorizada",
            capacityKg: 100,
          },
        }}
      />,
    );

    expect(screen.getByLabelText("Motorista alvo (telefone, email ou ID)")).toHaveValue(
      DRIVER.phone,
    );
    expect(screen.getByRole("link", { name: "Motorista moto da consola" })).toHaveAttribute(
      "href",
      `/simulators/customer?persona=${CUSTOMER}&driver=${DRIVER.userId}`,
    );
    expect(screen.getByText("-8.83830, 13.23440")).toBeInTheDocument();
    expect(screen.getByText(/Motorizada/)).toBeInTheDocument();
  });

  it("explains a search with no driver", () => {
    render(
      <TargetDriverPanel
        personaId={CUSTOMER}
        term="+244900000150"
        driverPersonas={[]}
        result={{ status: "not-found", message: "A pesquisa não encontrou nenhum motorista." }}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "A pesquisa não encontrou nenhum motorista.",
    );
  });
});

describe("CustomerTripPanel", () => {
  function trip(
    overrides: Partial<CustomerTrip> = {},
    freight: Record<string, unknown> = {},
  ): CustomerTrip {
    return {
      freight: buildFreightDetail(freight),
      isOwnFreight: true,
      deliveryCode: "482913",
      chat: { status: "ok", messages: buildFreightChat() },
      rating: null,
      ...overrides,
    };
  }

  function renderPanel(value: CustomerTrip) {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ status: value.freight.status, updatedAt: value.freight.updatedAt }),
      ),
    );
    renderWithQuery(<CustomerTripPanel personaId={CUSTOMER} trip={value} />);
  }

  it("follows a freight on the road: code, chat, no receipt yet", () => {
    renderPanel(trip());

    expect(screen.getByText("482913")).toBeInTheDocument();
    expect(screen.getByRole("form", { name: "Escrever como cliente" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Confirmar receção" })).not.toBeInTheDocument();
    expect(screen.queryByText("Avaliação do motorista")).not.toBeInTheDocument();
  });

  it("asks for the receipt and the rating once delivered", () => {
    renderPanel(
      trip(
        { deliveryCode: null, rating: { canRate: true, reason: null, rating: null } },
        { status: "delivered", deliveryCode: null },
      ),
    );

    expect(screen.getByRole("button", { name: "Confirmar receção" })).toBeInTheDocument();
    expect(screen.getByRole("form", { name: "Avaliar o motorista" })).toBeInTheDocument();
    expect(screen.queryByRole("form", { name: "Escrever como cliente" })).not.toBeInTheDocument();
  });

  it("warns that another customer's freight refuses the actions", () => {
    renderPanel(trip({ isOwnFreight: false }));

    expect(screen.getByRole("alert")).toHaveTextContent("Este frete não é desta persona");
  });
});
