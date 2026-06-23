import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MicroSuitegyAdminPanel } from "./micro-suitegy-admin-panel";

const defaultProps = {
  isAdmin: true,
  isPending: false,
  isMintEnabled: false,
  isSftRewardEnabled: false,
  mintPhase: 0,
  activeWindowRateMsuiPerSui: 1000,
  activeWindowCapSuiText: "100",
  onAdminSeedMint: vi.fn(),
  onCreateVoterMintPass: vi.fn(),
  onFundSftRewardPool: vi.fn(),
  onSetMintEnabled: vi.fn(),
  onSetMintWindow: vi.fn(),
  onSetSftRewardEnabled: vi.fn(),
};

function renderPanel(overrides: Partial<ComponentProps<typeof MicroSuitegyAdminPanel>> = {}) {
  return render(<MicroSuitegyAdminPanel {...defaultProps} {...overrides} />);
}

describe("MicroSuitegyAdminPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not render for wallets without the MSUI AdminCap", () => {
    renderPanel({ isAdmin: false });

    expect(screen.queryByRole("region", { name: "MSUI Admin 面板" })).not.toBeInTheDocument();
  });

  it("renders MSUI admin launch controls and routes submitted values", () => {
    renderPanel();

    expect(screen.getByRole("region", { name: "MSUI Admin 面板" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "开启 Mint" }));
    expect(defaultProps.onSetMintEnabled).toHaveBeenCalledWith(true);

    fireEvent.change(screen.getByLabelText("Mint 阶段"), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText("窗口 rate"), { target: { value: "1500" } });
    fireEvent.change(screen.getByLabelText("窗口上限 (SUI)"), { target: { value: "250" } });
    fireEvent.click(screen.getByRole("button", { name: "保存窗口" }));
    expect(defaultProps.onSetMintWindow).toHaveBeenCalledWith({
      capSui: "250",
      phase: 2,
      rateMsuiPerSui: "1500",
    });

    fireEvent.change(screen.getByLabelText("Seed 数量 (SUI)"), { target: { value: "10" } });
    fireEvent.change(screen.getByLabelText("Seed rate"), { target: { value: "1000" } });
    fireEvent.change(screen.getByLabelText("Seed 接收地址"), { target: { value: "0xrecipient" } });
    fireEvent.click(screen.getByRole("button", { name: "Seed Mint" }));
    expect(defaultProps.onAdminSeedMint).toHaveBeenCalledWith({
      amountSui: "10",
      recipient: "0xrecipient",
      seedRateMsuiPerSui: "1000",
    });

    fireEvent.change(screen.getByLabelText("奖励池金额 (SUI)"), { target: { value: "50" } });
    fireEvent.click(screen.getByRole("button", { name: "注入奖励池" }));
    expect(defaultProps.onFundSftRewardPool).toHaveBeenCalledWith({ amountSui: "50" });

    fireEvent.click(screen.getByRole("button", { name: "开启奖励" }));
    expect(defaultProps.onSetSftRewardEnabled).toHaveBeenCalledWith(true);

    fireEvent.change(screen.getByLabelText("Voter 钱包"), { target: { value: "0xvoter" } });
    fireEvent.change(screen.getByLabelText("Voter 上限 (SUI)"), { target: { value: "100" } });
    fireEvent.click(screen.getByRole("button", { name: "创建 Voter Pass" }));
    expect(defaultProps.onCreateVoterMintPass).toHaveBeenCalledWith({
      capSui: "100",
      owner: "0xvoter",
    });
  });

  it("pauses minting when mint is currently enabled", () => {
    renderPanel({ isMintEnabled: true });

    fireEvent.click(screen.getByRole("button", { name: "暂停 Mint" }));

    expect(defaultProps.onSetMintEnabled).toHaveBeenCalledWith(false);
  });

  it("pauses SFT rewards when rewards are currently enabled", () => {
    renderPanel({ isSftRewardEnabled: true });

    fireEvent.click(screen.getByRole("button", { name: "暂停奖励" }));

    expect(defaultProps.onSetSftRewardEnabled).toHaveBeenCalledWith(false);
  });

  it("blocks invalid admin form submissions with inline validation", () => {
    renderPanel();

    fireEvent.change(screen.getByLabelText("窗口 rate"), { target: { value: "1.5" } });
    fireEvent.click(screen.getByRole("button", { name: "保存窗口" }));

    expect(screen.getByText("请输入整数 MSUI-per-SUI rate。")).toBeInTheDocument();
    expect(defaultProps.onSetMintWindow).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Seed Mint" }));
    expect(screen.getByText("请输入 Seed 接收钱包。")).toBeInTheDocument();
    expect(defaultProps.onAdminSeedMint).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "注入奖励池" }));
    expect(screen.getByText("请输入奖励池 SUI 金额。")).toBeInTheDocument();
    expect(defaultProps.onFundSftRewardPool).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "创建 Voter Pass" }));
    expect(screen.getByText("请输入 Voter 钱包。")).toBeInTheDocument();
    expect(defaultProps.onCreateVoterMintPass).not.toHaveBeenCalled();
  });

  it("disables all admin actions while an admin transaction is pending", () => {
    renderPanel({ isPending: true });

    for (const button of screen.getAllByRole("button")) {
      expect(button).toBeDisabled();
    }
  });
});
