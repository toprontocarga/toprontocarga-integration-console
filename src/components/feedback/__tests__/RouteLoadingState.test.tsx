import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { RouteLoadingState } from "../RouteLoadingState";

describe("RouteLoadingState", () => {
  it("announces the loading message", () => {
    render(<RouteLoadingState message="A carregar fretes..." />);

    expect(screen.getByRole("status")).toHaveTextContent("A carregar fretes...");
  });
});
