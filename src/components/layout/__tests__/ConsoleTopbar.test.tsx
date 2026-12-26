import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { ConsoleTopbar } from "../ConsoleTopbar";

describe("ConsoleTopbar", () => {
  it("shows the environment badge and the live status", () => {
    render(<ConsoleTopbar environmentLabel="HML" status={<span>4/4 APIs</span>} />);

    expect(screen.getByRole("banner")).toHaveTextContent("4/4 APIs");
    expect(screen.getByTitle("Ambiente: HML")).toHaveTextContent("Ambiente: HML");
  });

  it("shows the session after the environment badge", () => {
    render(<ConsoleTopbar environmentLabel="HML" account={<span>equipa-cliente</span>} />);

    expect(screen.getByRole("banner")).toHaveTextContent(/HML.*equipa-cliente/);
  });
});
