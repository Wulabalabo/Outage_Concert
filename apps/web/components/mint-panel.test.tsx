import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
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
        isMinting={false}
        walletConnected={false}
        onBurn={vi.fn()}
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
        isMinting={false}
        walletConnected
        onBurn={vi.fn()}
        onMint={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Mint Now" })).toBeDisabled();
    expect(screen.getByText("Minting is paused.")).toBeInTheDocument();
  });

  it("shows on-chain collection metadata instead of static copy", () => {
    render(
      <MintPanel
        config={{
          ...openConfig,
          name: "Admin Updated Drop",
          description: "Metadata pulled from MintConfig.",
        }}
        deploymentReady
        isMinting={false}
        walletConnected
        onBurn={vi.fn()}
        onMint={vi.fn()}
      />,
    );

    expect(screen.getByText("Admin Updated Drop")).toBeInTheDocument();
    expect(screen.getByText("Metadata pulled from MintConfig.")).toBeInTheDocument();
    expect(screen.queryByText("Sui Outage #3")).not.toBeInTheDocument();
  });

  it("does not expose image path selection before that feature is designed", () => {
    render(
      <MintPanel
        config={openConfig}
        deploymentReady
        isMinting={false}
        walletConnected
        onBurn={vi.fn()}
        onMint={vi.fn()}
      />,
    );

    expect(screen.queryByLabelText("Image path")).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText("nft.png")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mint Now" })).toBeEnabled();
  });

  it("shows the on-chain supply cap", () => {
    render(
      <MintPanel
        config={openConfig}
        deploymentReady
        isMinting={false}
        walletConnected
        onBurn={vi.fn()}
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
        isMinting={false}
        walletConnected
        onBurn={vi.fn()}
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
        isMinting={false}
        walletConnected
        onBurn={vi.fn()}
        onMint={vi.fn()}
      />,
    );

    expect(container.innerHTML).toContain("motion-safe:animate-raft-sway");
    expect(container.innerHTML).not.toContain("group-hover:scale");
  });

  it("uses a full-size touch target and visible focus ring for the mint action", () => {
    render(
      <MintPanel
        config={openConfig}
        deploymentReady
        isMinting={false}
        walletConnected
        onBurn={vi.fn()}
        onMint={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Mint Now" })).toHaveClass(
      "min-h-12",
      "focus-visible:ring-2",
      "focus-visible:ring-[#14d1ff]",
    );
  });

  it("announces mint errors assertively", () => {
    render(
      <MintPanel
        config={openConfig}
        deploymentReady
        error="Wallet rejected the request."
        isMinting={false}
        walletConnected
        onBurn={vi.fn()}
        onMint={vi.fn()}
      />,
    );

    expect(screen.getByText("Wallet rejected the request. Reconnect wallet and try again.")).toHaveAttribute(
      "role",
      "alert",
    );
  });

  it("uses the compact mint card footprint", () => {
    const { container } = render(
      <MintPanel
        config={openConfig}
        deploymentReady
        isMinting={false}
        walletConnected
        onBurn={vi.fn()}
        onMint={vi.fn()}
      />,
    );

    expect(container.innerHTML).toContain("max-w-[18.75rem]");
    expect(container.innerHTML).not.toContain("max-w-md");
  });

  it("right-aligns and softens the card until interaction", () => {
    const { container } = render(
      <MintPanel
        config={openConfig}
        deploymentReady
        isMinting={false}
        walletConnected
        onBurn={vi.fn()}
        onMint={vi.fn()}
      />,
    );

    expect(container.innerHTML).toContain("lg:ml-auto");
    expect(container.innerHTML).toContain("lg:opacity-70");
    expect(container.innerHTML).toContain("lg:hover:opacity-100");
    expect(container.innerHTML).toContain("lg:focus-within:opacity-100");
  });

  it("shows the owned SFT and blocks duplicate minting", () => {
    render(
      <MintPanel
        config={openConfig}
        deploymentReady
        isMinting={false}
        ownedSft={{
          objectId: "0xsft",
          name: "Outage Genesis",
          description: "Soulbound outage proof.",
          imageUrl: "https://sui-outage-images.mindfrog.xyz/nft.png",
          serial: 7,
        }}
        walletConnected
        onBurn={vi.fn()}
        onMint={vi.fn()}
      />,
    );

    expect(screen.getByText("Owned")).toBeInTheDocument();
    expect(screen.getByText("Serial #7")).toBeInTheDocument();
    expect(screen.getByAltText("Owned Outage SFT #7")).toHaveAttribute(
      "src",
      "https://sui-outage-images.mindfrog.xyz/nft.png",
    );
    expect(screen.getByRole("button", { name: "Already Minted" })).toBeDisabled();
    expect(screen.getByText("This wallet already holds an Outage SFT.")).toBeInTheDocument();
  });

  it("lets a wallet burn an owned SFT when a matching burn permit is present", () => {
    const onBurn = vi.fn();
    const onMint = vi.fn();

    render(
      <MintPanel
        config={{ ...openConfig, mintEnabled: false }}
        deploymentReady
        isMinting={false}
        ownedBurnPermit={{
          objectId: "0xpermit",
          owner: "0xowner",
          sftId: "0xsft",
        }}
        ownedSft={{
          objectId: "0xsft",
          name: "Outage Genesis",
          description: "Soulbound outage proof.",
          imageUrl: "https://sui-outage-images.mindfrog.xyz/nft.png",
          serial: 7,
        }}
        walletConnected
        onBurn={onBurn}
        onMint={onMint}
      />,
    );

    const button = screen.getByRole("button", { name: "Burn SFT" });
    expect(button).toBeEnabled();
    expect(screen.getByText("Burn permit detected. You can burn this SFT.")).toBeInTheDocument();

    fireEvent.click(button);

    expect(onBurn).toHaveBeenCalledTimes(1);
    expect(onMint).not.toHaveBeenCalled();
  });
});
