import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { VotePanel } from "./vote-panel";

describe("VotePanel", () => {
  it("shows public 1x voting power when the wallet has no SFT", () => {
    render(
      <VotePanel
        accountAddress="0xpublic"
        hasSft={false}
        isSubmitting={false}
        onVote={vi.fn()}
        selectedOptionId={null}
      />,
    );

    expect(screen.getByText("Signal Strength: 1x Civilian Noise")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Cast 1x Signal/i }).length).toBeGreaterThan(0);
  });

  it("shows holder 100x amplifier when the wallet owns an SFT", () => {
    render(
      <VotePanel
        accountAddress="0xholder"
        hasSft
        isSubmitting={false}
        onVote={vi.fn()}
        selectedOptionId={null}
      />,
    );

    expect(screen.getByText("Signal Strength: 100x Holder Amplifier Active")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Cast 100x Holder Signal/i }).length).toBeGreaterThan(0);
  });
});
