import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { RouteErrorState } from "../RouteErrorState";
import { logger } from "@/lib/logger";

afterEach(() => vi.restoreAllMocks());

describe("RouteErrorState", () => {
  it("logs the error with its scope and hides the raw message", () => {
    const logSpy = vi.spyOn(logger, "error").mockImplementation(() => {});
    const error = Object.assign(new Error("db connection refused"), { digest: "d1g3st" });

    render(<RouteErrorState error={error} reset={vi.fn()} title="Falhou" scope="freight" />);

    expect(logSpy).toHaveBeenCalledWith("Route error in freight", error, { scope: "freight" });
    expect(screen.getByRole("alert")).toHaveTextContent("Falhou");
    expect(screen.getByRole("alert")).toHaveTextContent("código: d1g3st");
    expect(screen.queryByText(/db connection refused/)).not.toBeInTheDocument();
  });

  it("retries with reset", () => {
    vi.spyOn(logger, "error").mockImplementation(() => {});
    const reset = vi.fn();

    render(<RouteErrorState error={new Error("x")} reset={reset} title="Falhou" scope="x" />);
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(reset).toHaveBeenCalled();
  });
});
