import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/dapp-client", () => ({
  DappClient: ({ initialChapter, respectVisitState }: { initialChapter?: string; respectVisitState?: boolean }) => (
    <div
      data-initial-chapter={initialChapter}
      data-respect-visit-state={String(respectVisitState)}
      data-testid="dapp-client"
    />
  ),
}));

import MsuiPage from "./page";

describe("MSUI page", () => {
  it("opens Micro SUItegy directly", () => {
    render(<MsuiPage />);

    expect(screen.getByTestId("dapp-client")).toHaveAttribute("data-initial-chapter", "strategy");
    expect(screen.getByTestId("dapp-client")).toHaveAttribute("data-respect-visit-state", "false");
  });
});
