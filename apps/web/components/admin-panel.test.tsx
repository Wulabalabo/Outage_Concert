import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminPanel } from "./admin-panel";

describe("AdminPanel", () => {
  it("does not render controls for non-admin wallets", () => {
    render(
      <AdminPanel
        description="Current description"
        isAdmin={false}
        isMintEnabled={false}
        isPending={false}
        maxMintCount={10000}
        name="Current name"
        onSaveMetadata={vi.fn()}
        onAuthorizeBurn={vi.fn()}
        onSetMaxMintCount={vi.fn()}
        onSetMintEnabled={vi.fn()}
      />,
    );

    expect(screen.queryByText("Admin Command")).not.toBeInTheDocument();
  });

  it("renders admin controls when the connected wallet owns AdminCap", () => {
    render(
      <AdminPanel
        description="Current description"
        isAdmin
        isMintEnabled={false}
        isPending={false}
        maxMintCount={10000}
        name="Current name"
        onSaveMetadata={vi.fn()}
        onAuthorizeBurn={vi.fn()}
        onSetMaxMintCount={vi.fn()}
        onSetMintEnabled={vi.fn()}
      />,
    );

    expect(screen.getByText("Admin Command")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open Mint" })).toBeEnabled();
  });

  it("lets admin submit a new max mint count", () => {
    const onSetMaxMintCount = vi.fn();

    render(
      <AdminPanel
        description="Current description"
        isAdmin
        isMintEnabled={false}
        isPending={false}
        maxMintCount={10000}
        name="Current name"
        onSaveMetadata={vi.fn()}
        onAuthorizeBurn={vi.fn()}
        onSetMaxMintCount={onSetMaxMintCount}
        onSetMintEnabled={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText("Max Mint Count"), { target: { value: "2500" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Max" }));

    expect(onSetMaxMintCount).toHaveBeenCalledWith(2500);
  });

  it("does not submit an empty max mint count", () => {
    render(
      <AdminPanel
        description="Current description"
        isAdmin
        isMintEnabled={false}
        isPending={false}
        maxMintCount={10000}
        name="Current name"
        onSaveMetadata={vi.fn()}
        onAuthorizeBurn={vi.fn()}
        onSetMaxMintCount={vi.fn()}
        onSetMintEnabled={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText("Max Mint Count"), { target: { value: "" } });

    expect(screen.getByRole("button", { name: "Save Max" })).toBeDisabled();
  });

  it("lets admin issue a burn permit for a specific SFT owner", () => {
    const onAuthorizeBurn = vi.fn();

    render(
      <AdminPanel
        description="Current description"
        isAdmin
        isMintEnabled={false}
        isPending={false}
        maxMintCount={10000}
        name="Current name"
        onSaveMetadata={vi.fn()}
        onAuthorizeBurn={onAuthorizeBurn}
        onSetMaxMintCount={vi.fn()}
        onSetMintEnabled={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText("SFT Object ID"), { target: { value: " 0xsft " } });
    fireEvent.change(screen.getByLabelText("Owner Address"), { target: { value: " 0xowner " } });
    fireEvent.click(screen.getByRole("button", { name: "Issue Burn Permit" }));

    expect(onAuthorizeBurn).toHaveBeenCalledWith("0xsft", "0xowner");
  });

  it("does not issue a burn permit without both SFT id and owner", () => {
    render(
      <AdminPanel
        description="Current description"
        isAdmin
        isMintEnabled={false}
        isPending={false}
        maxMintCount={10000}
        name="Current name"
        onSaveMetadata={vi.fn()}
        onAuthorizeBurn={vi.fn()}
        onSetMaxMintCount={vi.fn()}
        onSetMintEnabled={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText("SFT Object ID"), { target: { value: "0xsft" } });

    expect(screen.getByRole("button", { name: "Issue Burn Permit" })).toBeDisabled();
  });
});
