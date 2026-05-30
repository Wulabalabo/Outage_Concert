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
        onSetMaxMintCount={vi.fn()}
        onSetMintEnabled={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText("Max Mint Count"), { target: { value: "" } });

    expect(screen.getByRole("button", { name: "Save Max" })).toBeDisabled();
  });
});
