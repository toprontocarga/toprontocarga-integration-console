import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { toast } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ActionResult, ActionState } from "@/lib/actions/action-result";
import {
  chatMessageFormSchema,
  ratingFormSchema,
} from "@/features/freights/schemas/freight-actions.schema";
import { ChatComposer } from "../ChatComposer";
import { FreightStatusWatcher } from "../FreightStatusWatcher";
import { RatingForm } from "../RatingForm";

const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }));

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/simulators/driver",
  useSearchParams: () => new URLSearchParams(),
}));

type FormAction = (previous: ActionState<null>, formData: FormData) => Promise<ActionResult<null>>;

function snapshot(status: string, updatedAt: string, httpStatus = 200) {
  return new Response(
    JSON.stringify(httpStatus === 200 ? { status, updatedAt } : { message: status }),
    {
      status: httpStatus,
    },
  );
}

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  refresh.mockClear();
});

describe("FreightStatusWatcher", () => {
  const initial = { status: "driver_assigned", updatedAt: "2026-12-25T10:00:00.000Z" };

  it("renders the page again when the other side moves the freight", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(snapshot("en_route_to_pickup", "2026-12-25T10:01:00.000Z"));
    renderWithQuery(<FreightStatusWatcher reference="TP-20261225-AA11BB" initial={initial} />);

    expect(screen.getByText(/Estado: .* · verifica a cada 5 s/)).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(5_100));

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(fetchSpy).toHaveBeenCalledWith("/api/freights/TP-20261225-AA11BB/status", {
      cache: "no-store",
    });
  });

  it("does not render again while nothing changed, and shows a failure", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(snapshot(initial.status, initial.updatedAt));
    renderWithQuery(<FreightStatusWatcher reference="TP-1" initial={initial} />);

    await act(() => vi.advanceTimersByTimeAsync(5_100));
    await waitFor(() => expect(fetchSpy).toHaveBeenCalled());
    expect(refresh).not.toHaveBeenCalled();

    fetchSpy.mockResolvedValue(snapshot("Frete não encontrado.", "", 404));
    await act(() => vi.advanceTimersByTimeAsync(5_100));

    expect(
      await screen.findByText("Não foi possível ver o estado: Frete não encontrado."),
    ).toBeInTheDocument();
  });
});

describe("ChatComposer", () => {
  it("sends the line as the persona and clears the field", async () => {
    const action = vi
      .fn<FormAction>()
      .mockResolvedValue({ data: null, message: "Mensagem enviada." });
    render(<ChatComposer action={action} sideLabel="motorista" />);

    const input = screen.getByLabelText("Mensagem como motorista");
    await userEvent.type(input, "Estou a chegar.");
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Mensagem enviada."));
    expect((action.mock.calls[0]?.[1] as FormData).get("text")).toBe("Estou a chegar.");
    expect(input).toHaveValue("");
  });

  it("keeps the text when the backend refuses it", async () => {
    const action = vi
      .fn<FormAction>()
      .mockResolvedValue({ error: { general: ["O chat deste frete já está fechado."] } });
    render(<ChatComposer action={action} sideLabel="cliente" />);

    await userEvent.type(screen.getByLabelText("Mensagem como cliente"), "Olá");
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    expect(await screen.findByText("O chat deste frete já está fechado.")).toBeInTheDocument();
    expect(screen.getByLabelText("Mensagem como cliente")).toHaveValue("Olá");
  });
});

describe("RatingForm", () => {
  it("sends five stars by default and then shows the confirmation", async () => {
    const action = vi
      .fn<FormAction>()
      .mockResolvedValue({ data: null, message: "Avaliação registada." });
    render(<RatingForm action={action} title="Avaliar o cliente" />);

    await userEvent.type(screen.getByLabelText("Comentário"), "Carga pronta a horas.");
    await userEvent.click(screen.getByRole("button", { name: "Avaliar o cliente" }));

    expect(await screen.findByText("Avaliação registada.")).toBeInTheDocument();
    expect(screen.queryByRole("form", { name: "Avaliar o cliente" })).not.toBeInTheDocument();
    const sent = action.mock.calls[0]?.[1] as FormData;
    expect(Object.fromEntries(sent.entries())).toEqual({
      stars: "5",
      comment: "Carga pronta a horas.",
    });
  });
});

describe("chat and rating schemas", () => {
  it("keep the backend's limits", () => {
    expect(chatMessageFormSchema.safeParse({ text: "   " }).success).toBe(false);
    expect(chatMessageFormSchema.safeParse({ text: "x".repeat(1001) }).success).toBe(false);
    expect(ratingFormSchema.parse({ stars: "4" })).toEqual({ stars: 4 });
    expect(ratingFormSchema.safeParse({ stars: "6" }).error?.issues[0]?.message).toBe(
      "Escolhe de 1 a 5 estrelas.",
    );
    expect(ratingFormSchema.safeParse({ stars: "3", comment: "x".repeat(501) }).success).toBe(
      false,
    );
  });
});
