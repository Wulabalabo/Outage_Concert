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

  it("keeps max mint submission available and shows a field error for invalid input", () => {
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

    fireEvent.change(screen.getByLabelText("Max Mint Count"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Max" }));

    expect(screen.getByRole("button", { name: "Save Max" })).toBeEnabled();
    expect(screen.getByLabelText("Max Mint Count")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Max Mint Count")).toHaveFocus();
    expect(screen.getByText("Enter a whole number greater than or equal to 0.")).toBeInTheDocument();
    expect(onSetMaxMintCount).not.toHaveBeenCalled();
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

  it("keeps burn permit submission available and shows field errors for missing values", () => {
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

    fireEvent.change(screen.getByLabelText("SFT Object ID"), { target: { value: "0xsft" } });
    fireEvent.click(screen.getByRole("button", { name: "Issue Burn Permit" }));

    expect(screen.getByRole("button", { name: "Issue Burn Permit" })).toBeEnabled();
    expect(screen.getByLabelText("Owner Address")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Owner Address")).toHaveFocus();
    expect(screen.getByText("Enter the wallet address that owns this SFT.")).toBeInTheDocument();
    expect(onAuthorizeBurn).not.toHaveBeenCalled();
  });

  it("sets form names, autocomplete, input mode, and spellcheck for admin fields", () => {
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

    expect(screen.getByLabelText("Name")).toHaveAttribute("name", "collection-name");
    expect(screen.getByLabelText("Description")).toHaveAttribute("name", "collection-description");
    expect(screen.getByLabelText("Max Mint Count")).toHaveAttribute("inputmode", "numeric");
    expect(screen.getByLabelText("SFT Object ID")).toHaveAttribute("spellcheck", "false");
    expect(screen.getByLabelText("Owner Address")).toHaveAttribute("autocomplete", "off");
  });
});
