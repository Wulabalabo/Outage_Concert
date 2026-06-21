import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MicroSuitegyPanel } from "./micro-suitegy-panel";

const defaultProps = {
  configState: "ready" as const,
  treasurySuiText: "42,000 SUI",
  totalMintedText: "4,200,000 MSUI",
  walletMsuiText: "0 MSUI",
  mintRateText: "1,000 MSUI / SUI",
  mintPhase: 2,
  windowUsageText: "0 / 100 SUI used",
  hasSftRewardClaim: false,
  isSftRewardPending: false,
  hasVoterMintPass: false,
  voterPassRemainingText: "0 SUI remaining",
  isMintEnabled: true,
  isMintPending: false,
  onMint: vi.fn(),
  onVoterMint: vi.fn(),
  onClaimSftReward: vi.fn(),
};

function renderPanel(overrides: Partial<ComponentProps<typeof MicroSuitegyPanel>> = {}) {
  return render(<MicroSuitegyPanel {...defaultProps} {...overrides} />);
}

describe("MicroSuitegyPanel", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          proposal: {
            id: "micro-suitegy-accumulation-signal",
            status: "signal-only",
            options: [],
          },
        }),
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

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

    expect(screen.getByText("SFT burn reward is sponsored by treasury seed funding.")).toBeInTheDocument();
    expect(screen.getByText("Voter mint pass cap: 100 SUI.")).toBeInTheDocument();
    expect(screen.getByText("MSUI has no phase-one redemption claim.")).toBeInTheDocument();
    expect(screen.getByText("MSUI is transferable and market-priced.")).toBeInTheDocument();
    expect(screen.getByText("Mint rate is not NAV.")).toBeInTheDocument();
    expect(screen.queryByText(/treasury redemption claim/i)).not.toBeInTheDocument();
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

  it("shows no enabled paid mint button in the closed phase", () => {
    const onMint = vi.fn();
    const onVoterMint = vi.fn();
    renderPanel({ accountAddress: "0xabc", mintPhase: 0, onMint, onVoterMint } as Partial<
      ComponentProps<typeof MicroSuitegyPanel>
    >);

    fireEvent.change(screen.getByLabelText("SUI amount"), { target: { value: "1" } });

    expect(screen.getByText("Mint closed")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mint MSUI" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Mint with voter pass" })).not.toBeInTheDocument();
    expect(onMint).not.toHaveBeenCalled();
    expect(onVoterMint).not.toHaveBeenCalled();
  });

  it("shows the SFT reward claim action for an SFT holder with a burn permit", () => {
    const onClaimSftReward = vi.fn();
    renderPanel({
      accountAddress: "0xabc",
      hasSftRewardClaim: true,
      onClaimSftReward,
    } as Partial<ComponentProps<typeof MicroSuitegyPanel>>);

    fireEvent.click(screen.getByRole("button", { name: "Claim SFT reward" }));

    expect(onClaimSftReward).toHaveBeenCalledTimes(1);
  });

  it("disables SFT reward claim while any MSUI action is pending", () => {
    const onClaimSftReward = vi.fn();
    renderPanel({
      accountAddress: "0xabc",
      hasSftRewardClaim: true,
      isMintPending: true,
      isSftRewardPending: false,
      onClaimSftReward,
    } as Partial<ComponentProps<typeof MicroSuitegyPanel>>);

    fireEvent.click(screen.getByRole("button", { name: "Claim SFT reward" }));

    expect(screen.getByRole("button", { name: "Claim SFT reward" })).toBeDisabled();
    expect(onClaimSftReward).not.toHaveBeenCalled();
  });

  it("lets a voter pass holder mint during the voter priority phase and shows remaining cap", () => {
    const onVoterMint = vi.fn();
    const onMint = vi.fn();
    renderPanel({
      accountAddress: "0xabc",
      mintPhase: 1,
      hasVoterMintPass: true,
      voterPassRemainingText: "75 SUI remaining",
      onMint,
      onVoterMint,
    } as Partial<ComponentProps<typeof MicroSuitegyPanel>>);

    expect(screen.getByText("75 SUI remaining")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("SUI amount"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "Mint with voter pass" }));

    expect(onVoterMint).toHaveBeenCalledWith("2");
    expect(onMint).not.toHaveBeenCalled();
  });

  it("shows public mint and active window usage during the public phase", () => {
    const onMint = vi.fn();
    renderPanel({
      accountAddress: "0xabc",
      mintPhase: 2,
      windowUsageText: "12.5 / 100 SUI used",
      onMint,
    } as Partial<ComponentProps<typeof MicroSuitegyPanel>>);

    expect(screen.getByText("12.5 / 100 SUI used")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("SUI amount"), { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: "Mint MSUI" }));

    expect(onMint).toHaveBeenCalledWith("1");
  });

  it("blocks a public wallet without a voter pass during the voter priority phase", () => {
    const onMint = vi.fn();
    const onVoterMint = vi.fn();
    renderPanel({
      accountAddress: "0xabc",
      mintPhase: 1,
      hasVoterMintPass: false,
      onMint,
      onVoterMint,
    } as Partial<ComponentProps<typeof MicroSuitegyPanel>>);

    expect(screen.getByText("Wallet does not hold a voter mint pass.")).toBeInTheDocument();
    expect(screen.getByLabelText("SUI amount")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Mint with voter pass" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Mint with voter pass" }));

    expect(onMint).not.toHaveBeenCalled();
    expect(onVoterMint).not.toHaveBeenCalled();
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

  it("renders all proposal lifecycle states without implying automatic execution for signal-only items", () => {
    renderPanel({
      accountAddress: "0xabc",
      signalProposals: [
        { id: "signal", title: "signal-only item", status: "signal-only" },
        { id: "queued", title: "queued item", status: "queued" },
        { id: "executed", title: "executed item", status: "executed" },
        { id: "rejected", title: "rejected item", status: "rejected" },
      ],
    });

    const governance = screen.getByTestId("micro-suitegy-governance");
    expect(governance).toHaveTextContent("signal-only");
    expect(governance).toHaveTextContent("queued");
    expect(governance).toHaveTextContent("executed");
    expect(governance).toHaveTextContent("rejected");
    expect(within(governance).getByText("signal-only item").closest("li")).not.toHaveTextContent(
      /automatic execution/i,
    );
  });

  it("loads backend proposal options when available", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          proposal: {
            id: "micro-suitegy-accumulation-signal",
            status: "queued",
            options: [
              { id: "continue_accumulation", title: "continue accumulation from backend" },
              { id: "pause_issuance", title: "pause issuance from backend" },
            ],
          },
        }),
      }),
    );

    renderPanel({ accountAddress: "0xabc", signalProposalId: "micro-suitegy-accumulation-signal" });

    expect(await screen.findByText("continue accumulation from backend")).toBeInTheDocument();
    expect(screen.getByText("pause issuance from backend")).toBeInTheDocument();
    expect(screen.getAllByText("queued")).toHaveLength(2);
  });

  it("falls back to static research proposals and shows a compact warning when backend proposals fail", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ error: "D1 unavailable" }),
      }),
    );

    renderPanel({ accountAddress: "0xabc", signalProposalId: "micro-suitegy-accumulation-signal" });

    expect(await screen.findByRole("status", { name: "Signal status" })).toHaveTextContent(
      "Signal backend unavailable; showing research defaults.",
    );
    expect(screen.getByText("continue accumulation")).toBeInTheDocument();
    expect(screen.getByText("pause issuance")).toBeInTheDocument();
    expect(screen.getByLabelText("SUI amount")).toBeEnabled();
  });

  it("falls back to static research proposals when the backend returns no proposal list", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          proposal: {
            id: "micro-suitegy-accumulation-signal",
            status: "signal-only",
            options: [],
          },
        }),
      }),
    );

    renderPanel({ accountAddress: "0xabc", signalProposalId: "micro-suitegy-accumulation-signal" });

    await waitFor(() => expect(screen.getByText("continue accumulation")).toBeInTheDocument());
    expect(screen.queryByRole("status", { name: "Signal status" })).not.toBeInTheDocument();
  });

  it("estimates MSUI for one SUI and submits the current amount", () => {
    const onMint = vi.fn();
    renderPanel({ accountAddress: "0xabc", onMint });

    fireEvent.change(screen.getByLabelText("SUI amount"), { target: { value: "1" } });

    expect(screen.getByText("1,000 MSUI")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mint MSUI" }));

    expect(onMint).toHaveBeenCalledWith("1");
  });

  it("supports simple numeric mint rates and rejects ambiguous mint rate text", () => {
    const validRates = ["1000", "1,000", "1000 MSUI / SUI", "1,000 MSUI / SUI"];

    for (const mintRateText of validRates) {
      const onMint = vi.fn();
      const { unmount } = renderPanel({ accountAddress: "0xabc", mintRateText, onMint });

      fireEvent.change(screen.getByLabelText("SUI amount"), { target: { value: "1" } });

      expect(screen.getByText("1,000 MSUI")).toBeInTheDocument();
      expect(screen.queryByText("Mint rate is unavailable for this estimate.")).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Mint MSUI" }));
      expect(onMint).toHaveBeenCalledWith("1");

      unmount();
    }

    for (const mintRateText of [
      "rate unavailable: last 1,000 MSUI / SUI",
      "1,000 MSUI / 2 SUI",
      "1,000 MSUI / SUI updated at 2026",
    ]) {
      const onMint = vi.fn();
      const { unmount } = renderPanel({ accountAddress: "0xabc", mintRateText, onMint });

      fireEvent.change(screen.getByLabelText("SUI amount"), { target: { value: "1" } });

      expect(screen.getByText("-- MSUI")).toBeInTheDocument();
      expect(screen.getByText("Mint rate is unavailable for this estimate.")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Mint MSUI" })).toBeDisabled();
      fireEvent.click(screen.getByRole("button", { name: "Mint MSUI" }));
      expect(onMint).not.toHaveBeenCalled();

      unmount();
    }
  });

  it("describes invalid amount states with accessible inline validation", () => {
    renderPanel({ accountAddress: "0xabc" });

    const amountInput = screen.getByLabelText("SUI amount");
    fireEvent.change(amountInput, { target: { value: "0" } });

    const message = screen.getByText("Enter a SUI amount greater than 0.");
    expect(amountInput).toHaveAttribute("aria-invalid", "true");
    expect(amountInput).toHaveAttribute("aria-describedby", expect.stringContaining(message.id));
    expect(screen.getByRole("button", { name: "Mint MSUI" })).toBeDisabled();
  });

  it("does not submit when wallet, config, mint status, pending state, amount, or rate is invalid", () => {
    const blockedCases: Array<{
      name: string;
      overrides?: Partial<ComponentProps<typeof MicroSuitegyPanel>>;
      amount?: string;
      expectedMessage?: string;
    }> = [
      { name: "disconnected wallet", overrides: {}, amount: "1" },
      { name: "missing config", overrides: { accountAddress: "0xabc", configState: "missing" }, amount: "1" },
      { name: "paused mint", overrides: { accountAddress: "0xabc", isMintEnabled: false }, amount: "1" },
      { name: "pending mint", overrides: { accountAddress: "0xabc", isMintPending: true }, amount: "1" },
      { name: "empty amount", overrides: { accountAddress: "0xabc" }, amount: "", expectedMessage: "Enter a SUI amount." },
      {
        name: "zero amount",
        overrides: { accountAddress: "0xabc" },
        amount: "0",
        expectedMessage: "Enter a SUI amount greater than 0.",
      },
      {
        name: "negative amount",
        overrides: { accountAddress: "0xabc" },
        amount: "-1",
        expectedMessage: "Enter a SUI amount greater than 0.",
      },
      {
        name: "non-numeric amount",
        overrides: { accountAddress: "0xabc" },
        amount: "abc",
        expectedMessage: "Enter a numeric SUI amount.",
      },
      {
        name: "scientific notation amount",
        overrides: { accountAddress: "0xabc" },
        amount: "1e3",
        expectedMessage: "Enter a numeric SUI amount.",
      },
      {
        name: "too many decimal places",
        overrides: { accountAddress: "0xabc" },
        amount: "1.0000000001",
        expectedMessage: "Enter up to 9 decimal places.",
      },
      {
        name: "invalid rate",
        overrides: { accountAddress: "0xabc", mintRateText: "rate unavailable: last 1,000 MSUI / SUI" },
        amount: "1",
        expectedMessage: "Mint rate is unavailable for this estimate.",
      },
    ];

    for (const blockedCase of blockedCases) {
      const onMint = vi.fn();
      const { unmount } = renderPanel({ ...blockedCase.overrides, onMint });

      if (blockedCase.amount !== undefined) {
        fireEvent.change(screen.getByLabelText("SUI amount"), { target: { value: blockedCase.amount } });
      }
      if (blockedCase.expectedMessage) {
        expect(screen.getByText(blockedCase.expectedMessage)).toBeInTheDocument();
      }
      fireEvent.click(screen.getByRole("button", { name: "Mint MSUI" }));

      expect(onMint, blockedCase.name).not.toHaveBeenCalled();
      unmount();
    }
  });

  it("keeps long proposal titles wrapped inside proposal cards", () => {
    renderPanel({
      accountAddress: "0xabc",
      signalProposals: [
        {
          id: "long-title",
          title: "research exceptionally long 2x treasury activation title that must wrap inside the tile",
          status: "signal-only",
        },
      ],
    });

    const proposalTitle = screen.getByText("research exceptionally long 2x treasury activation title that must wrap inside the tile");
    expect(proposalTitle).toHaveClass("min-w-0", "break-words");
    expect(proposalTitle.closest("li")).toHaveClass("min-w-0");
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
