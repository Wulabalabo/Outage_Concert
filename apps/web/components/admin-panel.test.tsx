import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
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
        name="Current name"
        onSaveMetadata={vi.fn()}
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
        name="Current name"
        onSaveMetadata={vi.fn()}
        onSetMintEnabled={vi.fn()}
      />,
    );

    expect(screen.getByText("Admin Command")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open Mint" })).toBeEnabled();
  });
});
