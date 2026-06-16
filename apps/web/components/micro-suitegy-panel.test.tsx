import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { MicroSuitegyPanel } from "./micro-suitegy-panel";

const defaultProps = {
  configState: "ready" as const,
  treasurySuiText: "42,000 SUI",
  totalMintedText: "4,200,000 MSUI",
  walletMsuiText: "0 MSUI",
  mintRateText: "1,000 MSUI / SUI",
  isMintEnabled: true,
  isMintPending: false,
  onMint: vi.fn(),
};

function renderPanel(overrides: Partial<ComponentProps<typeof MicroSuitegyPanel>> = {}) {
  return render(<MicroSuitegyPanel {...defaultProps} {...overrides} />);
}

describe("MicroSuitegyPanel", () => {
  it("shows the setup state when Micro SUItegy is not configured", () => {
    renderPanel({ configState: "missing", isMintEnabled: false });

    expect(screen.getByRole("status", { name: "Micro SUItegy configuration" })).toHaveTextContent("Setup required");
    expect(screen.getByText("Micro SUItegy config is not deployed.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mint MSUI" })).toBeDisabled();
  });

  it("shows treasury metrics and disables minting while the wallet is disconnected", () => {
    renderPanel();

    const metrics = screen.getByTestId("micro-suitegy-metrics");
    expect(within(metrics).getByText("42,000 SUI")).toBeInTheDocument();
    expect(within(metrics).getByText("4,200,000 MSUI")).toBeInTheDocument();
    expect(within(metrics).getByText("0 MSUI")).toBeInTheDocument();
    expect(within(metrics).getByText("1,000 MSUI / SUI")).toBeInTheDocument();
    expect(screen.getByLabelText("SUI amount")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Mint MSUI" })).toBeDisabled();
  });

  it("enables the SUI amount input for connected wallets when minting is open", () => {
    renderPanel({ accountAddress: "0xabc" });

    expect(screen.getByLabelText("SUI amount")).toBeEnabled();
    expect(screen.getByRole("button", { name: "Mint MSUI" })).toBeDisabled();
  });

  it("shows phase-one product, risk, and governance disclaimers without ownership or fiduciary claims", () => {
    renderPanel({ accountAddress: "0xabc" });

    expect(screen.queryByText(/redemption claim/i)).not.toBeInTheDocument();
    expect(screen.getByText("MSUI is transferable and market-priced.")).toBeInTheDocument();
    expect(screen.getByText("Mint rate is not NAV.")).toBeInTheDocument();
    expect(screen.queryByText(/treasury ownership/i)).not.toBeInTheDocument();
    expect(screen.getByText("Treasury value can go down.")).toBeInTheDocument();
    expect(screen.getByText("2x SUI exposure can lose money quickly and may be liquidated.")).toBeInTheDocument();
    expect(screen.getByText("Not investment advice.")).toBeInTheDocument();
    expect(screen.queryByText(/fiduciary/i)).not.toBeInTheDocument();
    expect(screen.getByText("Redeem disabled.")).toBeInTheDocument();
    expect(screen.getByText("Risk sleeve disabled.")).toBeInTheDocument();
    expect(screen.getByText("This is not staking.")).toBeInTheDocument();
    expect(screen.getByText("MVP votes are holder signals.")).toBeInTheDocument();
    expect(
      screen.getByText("Future redemption, burn, and 2x policy require governance and additional protocol work."),
    ).toBeInTheDocument();
  });

  it("renders initial signal-only governance proposals without automatic execution language", () => {
    renderPanel({ accountAddress: "0xabc" });

    const governance = screen.getByTestId("micro-suitegy-governance");
    for (const title of [
      "continue accumulation",
      "pause issuance",
      "buyback/burn research",
      "keep 2x disabled",
      "research 2x activation",
    ]) {
      const proposal = within(governance).getByText(title).closest("li");
      expect(proposal).toHaveTextContent("signal-only");
    }
    expect(governance).toHaveTextContent("Holder signals only");
    expect(governance).not.toHaveTextContent(/automatic execution/i);
  });

  it("estimates MSUI for one SUI and submits the current amount", () => {
    const onMint = vi.fn();
    renderPanel({ accountAddress: "0xabc", onMint });

    fireEvent.change(screen.getByLabelText("SUI amount"), { target: { value: "1" } });

    expect(screen.getByText("1,000 MSUI")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mint MSUI" }));

    expect(onMint).toHaveBeenCalledWith("1");
  });

  it("shows digest and error states", () => {
    renderPanel({
      accountAddress: "0xabc",
      digest: "4suiDigest",
      error: "Mint failed.",
    });

    expect(screen.getByText("Digest: 4suiDigest")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Mint failed.");
  });
});
