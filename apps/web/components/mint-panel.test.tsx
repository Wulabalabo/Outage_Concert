import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MintPanel } from "./mint-panel";

const openConfig = {
  name: "Sui Outage #3",
  description: "Mint your outage record.",
  mintEnabled: true,
  mintCount: 10,
  maxMintCount: 42,
};

describe("MintPanel", () => {
  it("disables minting when the wallet is disconnected", () => {
    render(
      <MintPanel
        config={openConfig}
        deploymentReady
        imageUrl="https://example.com/outage.png"
        isMinting={false}
        walletConnected={false}
        onImageUrlChange={vi.fn()}
        onMint={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Mint Now" })).toBeDisabled();
  });

  it("disables minting when public mint is paused", () => {
    render(
      <MintPanel
        config={{ ...openConfig, mintEnabled: false }}
        deploymentReady
        imageUrl="https://example.com/outage.png"
        isMinting={false}
        walletConnected
        onImageUrlChange={vi.fn()}
        onMint={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Mint Now" })).toBeDisabled();
  });

  it("disables minting when image URL is empty", () => {
    render(
      <MintPanel
        config={openConfig}
        deploymentReady
        imageUrl=""
        isMinting={false}
        walletConnected
        onImageUrlChange={vi.fn()}
        onMint={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Mint Now" })).toBeDisabled();
  });

  it("shows the on-chain supply cap", () => {
    render(
      <MintPanel
        config={openConfig}
        deploymentReady
        imageUrl="https://example.com/outage.png"
        isMinting={false}
        walletConnected
        onImageUrlChange={vi.fn()}
        onMint={vi.fn()}
      />,
    );

    expect(screen.getByText("10")).toBeInTheDocument();
    expect(screen.getByText("/ 42")).toBeInTheDocument();
  });

  it("disables minting when max supply is reached", () => {
    render(
      <MintPanel
        config={{ ...openConfig, mintCount: 42 }}
        deploymentReady
        imageUrl="https://example.com/outage.png"
        isMinting={false}
        walletConnected
        onImageUrlChange={vi.fn()}
        onMint={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Mint Now" })).toBeDisabled();
  });

  it("keeps the card motion animation", () => {
    const { container } = render(
      <MintPanel
        config={openConfig}
        deploymentReady
        imageUrl="https://example.com/outage.png"
        isMinting={false}
        walletConnected
        onImageUrlChange={vi.fn()}
        onMint={vi.fn()}
      />,
    );

    expect(container.innerHTML).toContain("animate-raft-sway");
    expect(container.innerHTML).not.toContain("group-hover:scale");
  });
});
