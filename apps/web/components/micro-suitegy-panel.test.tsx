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
  windowUsageText: "已使用 0 / 100 SUI",
  hasSftRewardClaim: false,
  isSftRewardPending: false,
  sftRewardPool: {
    enabled: true,
    sponsoredSuiText: "50 SUI",
    claimedCountText: "12 / 500",
    remainingCountText: "488 次",
    rewardMsuiText: "100 MSUI",
  },
  hasVoterMintPass: false,
  voterPassRemainingText: "剩余 0 SUI",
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

    expect(screen.getByRole("status", { name: "Micro SUItegy 配置" })).toHaveTextContent("需要配置");
    expect(screen.getByText("Micro SUItegy 配置尚未部署。")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mint MSUI" })).toBeDisabled();
  });

  it("shows treasury metrics and disables minting while the wallet is disconnected", () => {
    renderPanel();

    const metrics = screen.getByTestId("micro-suitegy-metrics");
    expect(within(metrics).getByText("42,000 SUI")).toBeInTheDocument();
    expect(within(metrics).getByText("4,200,000 MSUI")).toBeInTheDocument();
    expect(within(metrics).getByText("0 MSUI")).toBeInTheDocument();
    expect(within(metrics).getByText("1,000 MSUI / SUI")).toBeInTheDocument();
    expect(screen.getByLabelText("SUI 数量")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Mint MSUI" })).toBeDisabled();
  });

  it("shows the Chinese launch note and Telegram community link", () => {
    renderPanel();

    const launchNote = screen.getByRole("region", { name: "MSUI 启动说明" });
    const telegramLink = within(launchNote).getByRole("link", { name: "加入 Telegram" });
    const cetusLink = within(launchNote).getByRole("link", { name: "查看 Cetus 池子" });
    const githubLink = within(launchNote).getByRole("link", { name: "GitHub 开源代码" });

    expect(launchNote).toHaveTextContent("MSUI 启动阶段：Voter Mint 与 SFT 奖励");
    expect(launchNote).toHaveTextContent("当前已用 300 SUI");
    expect(launchNote).toHaveTextContent("额外投入 300 SUI");
    expect(launchNote).toHaveTextContent("普通 Mint 比例：1 SUI = 1,000 MSUI");
    expect(launchNote).toHaveTextContent("Voter 优先 Mint 比例：1 SUI = 1,100 MSUI");
    expect(launchNote).toHaveTextContent("SFT 奖励池已注入 100 SUI 资金");
    expect(launchNote).toHaveTextContent("MSUI 是可交易资产，价格由 Cetus 池子和市场交易形成");
    expect(launchNote).toHaveTextContent("展开完整说明");
    expect(launchNote).toHaveTextContent("Micro SUItegy 是一个围绕 SUI treasury 运行的可交易策略资产");
    expect(launchNote).toHaveTextContent("代币说明");
    expect(launchNote).toHaveTextContent("不是赔付型凭证");
    expect(telegramLink).toHaveAttribute("href", "https://t.me/+HnyK9F-VL6ozMDE1");
    expect(cetusLink).toHaveAttribute(
      "href",
      "https://app.cetus.zone/clmm?poolAddress=0xedce99479197e3329faf7b5479736c3a2c150ff485374878334f09412ec244fa",
    );
    expect(githubLink).toHaveAttribute("href", "https://github.com/Wulabalabo/Outage_Concert");
  });

  it("enables the SUI amount input for connected wallets when minting is open", () => {
    renderPanel({ accountAddress: "0xabc" });

    expect(screen.getByLabelText("SUI 数量")).toBeEnabled();
    expect(screen.getByRole("button", { name: "Mint MSUI" })).toBeDisabled();
  });

  it("shows no enabled paid mint button in the closed phase", () => {
    const onMint = vi.fn();
    const onVoterMint = vi.fn();
    renderPanel({ accountAddress: "0xabc", mintPhase: 0, onMint, onVoterMint } as Partial<
      ComponentProps<typeof MicroSuitegyPanel>
    >);

    fireEvent.change(screen.getByLabelText("SUI 数量"), { target: { value: "1" } });

    expect(screen.getByText("Mint 已关闭")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mint MSUI" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "使用 Voter Pass Mint" })).not.toBeInTheDocument();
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

    fireEvent.click(screen.getByRole("button", { name: "Claim SFT 奖励" }));

    expect(onClaimSftReward).toHaveBeenCalledTimes(1);
  });

  it("shows public SFT reward pool accounting and exhaustion safety", () => {
    renderPanel();

    const rewardPool = screen.getByRole("region", { name: "SFT reward pool" });

    expect(within(rewardPool).getByText("奖励开启")).toBeInTheDocument();
    expect(within(rewardPool).getByText("已注入 Treasury")).toBeInTheDocument();
    expect(within(rewardPool).getByText("50 SUI")).toBeInTheDocument();
    expect(within(rewardPool).getByText("已领取 / 总额度")).toBeInTheDocument();
    expect(within(rewardPool).getByText("12 / 500")).toBeInTheDocument();
    expect(within(rewardPool).getByText("剩余可领取")).toBeInTheDocument();
    expect(within(rewardPool).getByText("488 次")).toBeInTheDocument();
    expect(within(rewardPool).getByText("每个 SFT 可得")).toBeInTheDocument();
    expect(within(rewardPool).getByText("100 MSUI")).toBeInTheDocument();
    expect(rewardPool).toHaveTextContent("额度耗尽时 Claim 会失败，SFT 不会被 burn。");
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

    fireEvent.click(screen.getByRole("button", { name: "Claim SFT 奖励" }));

    expect(screen.getByRole("button", { name: "Claim SFT 奖励" })).toBeDisabled();
    expect(onClaimSftReward).not.toHaveBeenCalled();
  });

  it("lets a voter pass holder mint during the voter priority phase and shows remaining cap", () => {
    const onVoterMint = vi.fn();
    const onMint = vi.fn();
    renderPanel({
      accountAddress: "0xabc",
      mintPhase: 1,
      hasVoterMintPass: true,
      voterPassRemainingText: "剩余 75 SUI",
      onMint,
      onVoterMint,
    } as Partial<ComponentProps<typeof MicroSuitegyPanel>>);

    expect(screen.getByText("剩余 75 SUI")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("SUI 数量"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "使用 Voter Pass Mint" }));

    expect(onVoterMint).toHaveBeenCalledWith("2");
    expect(onMint).not.toHaveBeenCalled();
  });

  it("shows public mint and active window usage during the public phase", () => {
    const onMint = vi.fn();
    renderPanel({
      accountAddress: "0xabc",
      mintPhase: 2,
      windowUsageText: "已使用 12.5 / 100 SUI",
      onMint,
    } as Partial<ComponentProps<typeof MicroSuitegyPanel>>);

    expect(screen.getByText("已使用 12.5 / 100 SUI")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("SUI 数量"), { target: { value: "1" } });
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

    expect(screen.getByText("当前钱包没有 Voter Mint Pass。")).toBeInTheDocument();
    expect(screen.getByLabelText("SUI 数量")).toBeDisabled();
    expect(screen.getByRole("button", { name: "使用 Voter Pass Mint" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "使用 Voter Pass Mint" }));

    expect(onMint).not.toHaveBeenCalled();
    expect(onVoterMint).not.toHaveBeenCalled();
  });

  it("renders initial signal-only governance proposals without automatic execution language", () => {
    renderPanel({ accountAddress: "0xabc" });

    const governance = screen.getByTestId("micro-suitegy-governance");
    for (const title of [
      "继续增持",
      "暂停发行",
      "回购/Burn 研究",
      "继续关闭 2x",
      "研究开启 2x",
    ]) {
      const proposal = within(governance).getByText(title).closest("li");
      expect(proposal).toHaveTextContent("信号投票");
    }
    expect(governance).toHaveTextContent("仅作为 Holder 信号");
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
    expect(governance).toHaveTextContent("信号投票");
    expect(governance).toHaveTextContent("已排队");
    expect(governance).toHaveTextContent("已执行");
    expect(governance).toHaveTextContent("已拒绝");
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
    expect(screen.getAllByText("已排队")).toHaveLength(2);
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

    expect(await screen.findByRole("status", { name: "Signal 状态" })).toHaveTextContent(
      "Signal backend 不可用，显示研究默认项。",
    );
    expect(screen.getByText("继续增持")).toBeInTheDocument();
    expect(screen.getByText("暂停发行")).toBeInTheDocument();
    expect(screen.getByLabelText("SUI 数量")).toBeEnabled();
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

    await waitFor(() => expect(screen.getByText("继续增持")).toBeInTheDocument());
    expect(screen.queryByRole("status", { name: "Signal 状态" })).not.toBeInTheDocument();
  });

  it("estimates MSUI for one SUI and submits the current amount", () => {
    const onMint = vi.fn();
    renderPanel({ accountAddress: "0xabc", onMint });

    fireEvent.change(screen.getByLabelText("SUI 数量"), { target: { value: "1" } });

    expect(screen.getByText("1,000 MSUI")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mint MSUI" }));

    expect(onMint).toHaveBeenCalledWith("1");
  });

  it("supports simple numeric mint rates and rejects ambiguous mint rate text", () => {
    const validRates = ["1000", "1,000", "1000 MSUI / SUI", "1,000 MSUI / SUI"];

    for (const mintRateText of validRates) {
      const onMint = vi.fn();
      const { unmount } = renderPanel({ accountAddress: "0xabc", mintRateText, onMint });

      fireEvent.change(screen.getByLabelText("SUI 数量"), { target: { value: "1" } });

      expect(screen.getByText("1,000 MSUI")).toBeInTheDocument();
      expect(screen.queryByText("Mint rate 暂时不可用于估算。")).not.toBeInTheDocument();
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

      fireEvent.change(screen.getByLabelText("SUI 数量"), { target: { value: "1" } });

      expect(screen.getByText("-- MSUI")).toBeInTheDocument();
      expect(screen.getByText("Mint rate 暂时不可用于估算。")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Mint MSUI" })).toBeDisabled();
      fireEvent.click(screen.getByRole("button", { name: "Mint MSUI" }));
      expect(onMint).not.toHaveBeenCalled();

      unmount();
    }
  });

  it("describes invalid amount states with accessible inline validation", () => {
    renderPanel({ accountAddress: "0xabc" });

    const amountInput = screen.getByLabelText("SUI 数量");
    fireEvent.change(amountInput, { target: { value: "0" } });

    const message = screen.getByText("请输入大于 0 的 SUI 数量。");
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
      { name: "empty amount", overrides: { accountAddress: "0xabc" }, amount: "", expectedMessage: "请输入 SUI 数量。" },
      {
        name: "zero amount",
        overrides: { accountAddress: "0xabc" },
        amount: "0",
        expectedMessage: "请输入大于 0 的 SUI 数量。",
      },
      {
        name: "negative amount",
        overrides: { accountAddress: "0xabc" },
        amount: "-1",
        expectedMessage: "请输入大于 0 的 SUI 数量。",
      },
      {
        name: "non-numeric amount",
        overrides: { accountAddress: "0xabc" },
        amount: "abc",
        expectedMessage: "请输入数字格式的 SUI 数量。",
      },
      {
        name: "scientific notation amount",
        overrides: { accountAddress: "0xabc" },
        amount: "1e3",
        expectedMessage: "请输入数字格式的 SUI 数量。",
      },
      {
        name: "too many decimal places",
        overrides: { accountAddress: "0xabc" },
        amount: "1.0000000001",
        expectedMessage: "最多支持 9 位小数。",
      },
      {
        name: "invalid rate",
        overrides: { accountAddress: "0xabc", mintRateText: "rate unavailable: last 1,000 MSUI / SUI" },
        amount: "1",
        expectedMessage: "Mint rate 暂时不可用于估算。",
      },
    ];

    for (const blockedCase of blockedCases) {
      const onMint = vi.fn();
      const { unmount } = renderPanel({ ...blockedCase.overrides, onMint });

      if (blockedCase.amount !== undefined) {
        fireEvent.change(screen.getByLabelText("SUI 数量"), { target: { value: blockedCase.amount } });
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
