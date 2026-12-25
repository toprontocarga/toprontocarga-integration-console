import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CopyCodeButton } from "../CopyCodeButton";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

afterEach(() => vi.clearAllMocks());

describe("CopyCodeButton", () => {
  it("copies the code and confirms it", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    render(<CopyCodeButton code="123456" recipient="+244923000111" />);

    await user.click(screen.getByRole("button", { name: "Copiar código 123456 de +244923000111" }));

    expect(writeText).toHaveBeenCalledWith("123456");
    expect(toast.success).toHaveBeenCalledWith("Código 123456 copiado.");
    expect(screen.getByRole("button")).toHaveTextContent("Copiado");
  });

  it("asks to copy by hand when the clipboard is refused", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("NotAllowedError"));
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    render(<CopyCodeButton code="123456" recipient="+244923000111" />);

    await user.click(screen.getByRole("button"));

    expect(toast.error).toHaveBeenCalledWith(
      "Não foi possível copiar. Seleciona o código e copia à mão.",
    );
    expect(screen.getByRole("button")).toHaveTextContent("Copiar");
  });
});
