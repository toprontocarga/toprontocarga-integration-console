import { act, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { toast } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ActionResult, ActionState } from "@/lib/actions/action-result";
import { buildFreightDetail } from "@/tests/fixtures/freight";
import { buildPersona } from "@/tests/fixtures/persona";
import { useGpsReplay } from "@/features/driver-simulator/hooks/useGpsReplay";
import type { BotSimulation, DriverStatus } from "@/features/driver-simulator/types";
import { tripSteps } from "@/features/driver-simulator/utils";
import { BotPanel } from "../BotPanel";
import { DeliveryForm } from "../DeliveryForm";
import { DriverStatusPanel } from "../DriverStatusPanel";
import { OffersPanel } from "../OffersPanel";
import { TripSteps } from "../TripSteps";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const PERSONA = buildPersona().userId;
const START = { lat: -8.8383, lng: 13.2344 };

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("TripSteps", () => {
  it("offers only the step the backend accepts now", () => {
    const freight = buildFreightDetail({ status: "en_route_to_pickup" });
    render(
      <TripSteps
        personaId={PERSONA}
        freight={freight}
        steps={tripSteps("en_route_to_pickup", false)}
        position={START}
        deliveryCode={null}
      />,
    );

    const items = within(screen.getByRole("list", { name: "Etapas da viagem" })).getAllByRole(
      "listitem",
    );
    expect(items[0]).toHaveTextContent("Ir para a recolha (feita)");
    expect(items[1]).toHaveAttribute("aria-current", "step");
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Registar a chegada" })).toBeInTheDocument();
    expect(screen.queryByRole("form", { name: "Prova de entrega" })).not.toBeInTheDocument();
  });

  it("fills the delivery code found in the outbox on a heavy freight", () => {
    const freight = buildFreightDetail();
    render(
      <TripSteps
        personaId={PERSONA}
        freight={freight}
        steps={tripSteps("in_transit", true)}
        position={START}
        deliveryCode="482913"
      />,
    );

    const delivery = screen.getByRole("form", { name: "Prova de entrega" });
    expect(within(delivery).getByLabelText("Recebido por")).toHaveValue("Carlos Dias");
    expect(within(delivery).getByLabelText("Código de entrega")).toHaveValue("482913");
  });
});

describe("DeliveryForm", () => {
  it("delivers and confirms with the backend's message", async () => {
    const action = vi
      .fn<(previous: ActionState<null>, formData: FormData) => Promise<ActionResult<null>>>()
      .mockResolvedValue({ data: null, message: "Entrega registada com sucesso." });
    render(
      <DeliveryForm
        action={action}
        recipientName="Carlos Dias"
        needsCode={false}
        deliveryCode={null}
      />,
    );

    expect(screen.queryByLabelText("Código de entrega")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Entregar" }));

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Entrega registada com sucesso."),
    );
    const sent = action.mock.calls[0]?.[1] as FormData;
    expect(sent.get("recipientName")).toBe("Carlos Dias");
  });

  it("explains that the code arrives when the trip starts", async () => {
    const action = vi
      .fn<(previous: ActionState<null>, formData: FormData) => Promise<ActionResult<null>>>()
      .mockResolvedValue({ error: { general: ["O código de entrega não está correto."] } });
    render(
      <DeliveryForm action={action} recipientName="Carlos Dias" needsCode deliveryCode={null} />,
    );

    expect(screen.getByText(/O código ainda não está na caixa de saída/)).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Código de entrega"), "000000");
    await userEvent.click(screen.getByRole("button", { name: "Entregar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "O código de entrega não está correto.",
    );
  });
});

describe("OffersPanel", () => {
  it("asks to go online before polling", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    renderWithQuery(<OffersPanel personaId={PERSONA} enabled={false} accept={vi.fn()} />);

    expect(screen.getByText("Fica online para receber ofertas.")).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("lists the offers from the route handler and accepts one", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({
        offers: [
          {
            freightId: "freight-1",
            trackingCode: "TP-20261225-AA11BB",
            priceCents: 375_000,
            recipientName: "Carlos Dias",
            weightKg: 50,
            pickupLat: -8.835,
            pickupLng: 13.238,
            distanceKm: 0.5,
            createdAt: "2026-12-25T10:00:00.000Z",
          },
        ],
        fetchedAt: "2026-12-25T10:00:05.000Z",
      }),
    );
    const accept = vi
      .fn()
      .mockResolvedValue({ data: null, message: "Frete TP-20261225-AA11BB aceite." });
    renderWithQuery(<OffersPanel personaId={PERSONA} enabled accept={accept} />);

    const offers = await screen.findByRole("list", { name: "Ofertas de frete" });
    expect(offers).toHaveTextContent("TP-20261225-AA11BB");
    expect(globalThis.fetch).toHaveBeenCalledWith(
      `/api/simulators/driver/offers?persona=${PERSONA}`,
      {
        cache: "no-store",
      },
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Aceitar o frete TP-20261225-AA11BB" }),
    );

    expect(accept).toHaveBeenCalledWith("freight-1");
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("Frete TP-20261225-AA11BB aceite."),
    );
  });

  it("shows why the offers failed", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ message: "Esta conta não é uma persona de teste da consola." }, 502),
    );
    renderWithQuery(<OffersPanel personaId={PERSONA} enabled accept={vi.fn()} />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível ver as ofertas: Esta conta não é uma persona de teste da consola.",
    );
  });
});

describe("useGpsReplay", () => {
  it("sends one point every 3 s up to the target, then arrives", async () => {
    vi.useFakeTimers();
    const target = { lat: -8.8353, lng: 13.2374 };
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      const body = JSON.parse(String(init?.body)) as { lat: number; lng: number };
      return jsonResponse({
        position: { lat: body.lat, lng: body.lng },
        updatedAt: "2026-12-25T10:00:00.000Z",
      });
    });
    const onArrive = vi.fn();
    const { result } = renderHook(() =>
      useGpsReplay({ personaId: PERSONA, from: START, to: target, seconds: 15, onArrive }),
    );

    expect(result.current).toMatchObject({ phase: "idle", total: 5, sent: 0 });
    act(() => result.current.start());
    await act(() => vi.advanceTimersByTimeAsync(3000 * 2));
    expect(result.current).toMatchObject({ phase: "running", sent: 2 });

    act(() => result.current.pause());
    await act(() => vi.advanceTimersByTimeAsync(3000 * 3));
    expect(result.current.sent).toBe(2);

    act(() => result.current.resume());
    await act(() => vi.advanceTimersByTimeAsync(3000 * 3));
    expect(result.current).toMatchObject({ phase: "done", sent: 5, position: target });
    expect(onArrive).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledTimes(5);
    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(url).toBe("/api/simulators/driver/location");
    expect(JSON.parse(String(init?.body))).toMatchObject({ personaId: PERSONA });
  });

  it("stops at the first refused point with its message", async () => {
    vi.useFakeTimers();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ message: "Coordenadas inválidas." }, 422),
    );
    const { result } = renderHook(() =>
      useGpsReplay({ personaId: PERSONA, from: START, to: START, seconds: 15, onArrive: vi.fn() }),
    );

    act(() => result.current.start());
    await act(() => vi.advanceTimersByTimeAsync(3000));

    expect(result.current).toMatchObject({
      phase: "error",
      error: "Coordenadas inválidas.",
      sent: 0,
    });
  });
});

describe("DriverStatusPanel", () => {
  const status = (overrides: Partial<DriverStatus> = {}): DriverStatus => ({
    status: "OFFLINE",
    isVerified: true,
    inMatchingPool: false,
    lastOnlineAt: null,
    eligibility: { isAccountApproved: true, hasExpiredDocuments: false, hasVerifiedVehicle: true },
    ...overrides,
  });

  it("lists what keeps the driver out of matching", () => {
    render(
      <DriverStatusPanel
        persona={buildPersona()}
        status={{
          status: "ok",
          driver: status({
            eligibility: {
              isAccountApproved: false,
              hasExpiredDocuments: true,
              hasVerifiedVehicle: false,
            },
          }),
        }}
      />,
    );

    const issues = screen.getByRole("list", { name: "O que impede ficar online" });
    expect(within(issues).getAllByRole("listitem")).toHaveLength(3);
    expect(issues).toHaveTextContent("Sem veículo verificado.");
  });

  it("shows the driver in matching and the buttons", () => {
    render(
      <DriverStatusPanel
        persona={buildPersona()}
        status={{ status: "ok", driver: status({ status: "AVAILABLE", inMatchingPool: true }) }}
      />,
    );

    expect(screen.getByText("Recebe ofertas")).toBeInTheDocument();
    expect(
      screen.queryByRole("list", { name: "O que impede ficar online" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ficar online" })).toBeInTheDocument();
    expect(screen.getByRole("form", { name: "Posição do motorista" })).toBeInTheDocument();
  });
});

describe("BotPanel", () => {
  const simulation = (overrides: Partial<BotSimulation> = {}): BotSimulation => ({
    id: "0f1e2d3c-0000-4000-8000-000000000099",
    driverUserId: PERSONA,
    status: "RUNNING",
    phase: "DRIVE_TO_PICKUP",
    requestedFreightRef: null,
    freight: { id: "freight-1", trackingCode: "TP-20261225-AA11BB" },
    settings: { legSeconds: 90, pauseSeconds: 10, waitForOfferMinutes: 10 },
    position: START,
    events: [{ at: "2026-12-25T10:00:00.000Z", phase: "ACCEPT", message: "Frete aceite." }],
    error: null,
    createdAt: "2026-12-25T10:00:00.000Z",
    updatedAt: "2026-12-25T10:00:10.000Z",
    finishedAt: null,
    ...overrides,
  });

  it("offers to start the bot when none is running", () => {
    render(<BotPanel personaId={PERSONA} result={{ status: "ok", simulations: [] }} />);

    expect(screen.getByRole("form", { name: "Pôr o bot a conduzir" })).toBeInTheDocument();
    expect(screen.getByText("Esta persona ainda não foi conduzida pelo bot.")).toBeInTheDocument();
  });

  it("follows the running bot of this persona only and lets it stop", () => {
    render(
      <BotPanel
        personaId={PERSONA}
        result={{
          status: "ok",
          simulations: [
            simulation(),
            simulation({
              id: "other",
              driverUserId: "someone-else",
              freight: { id: "freight-2", trackingCode: "TP-20261225-ZZ99YY" },
            }),
          ],
        }}
      />,
    );

    const runs = screen.getByRole("list", { name: "Simulações do bot" });
    expect(runs).toHaveTextContent("TP-20261225-AA11BB");
    expect(runs).not.toHaveTextContent("TP-20261225-ZZ99YY");
    expect(screen.getByRole("button", { name: "Parar o bot" })).toBeInTheDocument();
    expect(screen.queryByRole("form", { name: "Pôr o bot a conduzir" })).not.toBeInTheDocument();
  });
});
