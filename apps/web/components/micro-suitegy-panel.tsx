"use client";

import { AlertTriangle, CheckCircle2, ExternalLink, Loader2, WalletCards } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID } from "@/lib/polls/config";

type SignalProposalStatus = "signal-only" | "queued" | "executed" | "rejected";

const MINT_PHASE_CLOSED = 0;
const MINT_PHASE_VOTER_PRIORITY = 1;
const MINT_PHASE_PUBLIC = 2;
const TELEGRAM_COMMUNITY_URL = "https://t.me/+HnyK9F-VL6ozMDE1";
const CETUS_MSUI_POOL_URL =
  "https://app.cetus.zone/clmm?poolAddress=0xedce99479197e3329faf7b5479736c3a2c150ff485374878334f09412ec244fa";
const GITHUB_SOURCE_URL = "https://github.com/Wulabalabo/Outage_Concert";

export type MicroSuitegyPanelProps = {
  accountAddress?: string;
  configState: "missing" | "ready";
  treasurySuiText: string;
  totalMintedText: string;
  walletMsuiText: string;
  mintRateText: string;
  mintPhase?: number;
  windowUsageText?: string;
  hasSftRewardClaim?: boolean;
  isSftRewardPending?: boolean;
  sftRewardPool?: {
    enabled: boolean;
    sponsoredSuiText: string;
    claimedCountText: string;
    remainingCountText: string;
    rewardMsuiText: string;
  };
  hasVoterMintPass?: boolean;
  voterPassRemainingText?: string;
  isMintEnabled: boolean;
  isMintPending: boolean;
  signalProposals?: Array<{
    id: string;
    title: string;
    status: SignalProposalStatus;
  }>;
  signalProposalId?: string;
  error?: string;
  digest?: string;
  onMint: (suiAmount: string) => void;
  onVoterMint?: (suiAmount: string) => void;
  onClaimSftReward?: () => void;
};

const DEFAULT_SIGNAL_PROPOSALS: NonNullable<MicroSuitegyPanelProps["signalProposals"]> = [
  { id: "continue-accumulation", title: "继续增持", status: "signal-only" },
  { id: "pause-issuance", title: "暂停发行", status: "signal-only" },
  { id: "buyback-burn-research", title: "回购/Burn 研究", status: "signal-only" },
  { id: "keep-2x-disabled", title: "继续关闭 2x", status: "signal-only" },
  { id: "research-2x-activation", title: "研究开启 2x", status: "signal-only" },
];

const RISK_LINES = [
  "SFT burn 奖励由 treasury seed 基金赞助。",
  "Voter Mint Pass 上限：100 SUI。",
  "MSUI 可转让，价格由市场决定。",
  "Redeem 功能暂未开放。",
  "Treasury 状态会随运营更新。",
  "请以官方页面和链上数据为准。",
  "Redeem 暂未启用。",
  "Risk sleeve 暂未启用。",
  "当前不是 staking 模式。",
  "MVP 阶段投票仅代表 Holder 信号。",
];

const SIGNAL_STATUS_LABELS: Record<SignalProposalStatus, string> = {
  "signal-only": "信号投票",
  queued: "已排队",
  executed: "已执行",
  rejected: "已拒绝",
};

function parseMintRate(mintRateText: string) {
  const numberPattern = "(?:\\d+|\\d{1,3}(?:,\\d{3})+)";
  const match = mintRateText.trim().match(new RegExp(`^(${numberPattern})(?:\\s+MSUI\\s*/\\s*SUI)?$`, "i"));
  if (!match) {
    return null;
  }

  const parsed = Number(match[1].replaceAll(",", ""));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function formatMsui(amount: number) {
  return `${amount.toLocaleString("en-US", {
    maximumFractionDigits: 4,
    minimumFractionDigits: 0,
  })} MSUI`;
}

function isSignalProposalStatus(value: unknown): value is SignalProposalStatus {
  return value === "signal-only" || value === "queued" || value === "executed" || value === "rejected";
}

function proposalStatusFromResponse(value: unknown): SignalProposalStatus {
  return isSignalProposalStatus(value) ? value : "signal-only";
}

export function MicroSuitegyPanel({
  accountAddress,
  configState,
  treasurySuiText,
  totalMintedText,
  walletMsuiText,
  mintRateText,
  mintPhase = MINT_PHASE_CLOSED,
  windowUsageText,
  hasSftRewardClaim = false,
  isSftRewardPending = false,
  sftRewardPool,
  hasVoterMintPass = false,
  voterPassRemainingText,
  isMintEnabled,
  isMintPending,
  signalProposals,
  signalProposalId = MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID,
  error,
  digest,
  onMint,
  onVoterMint,
  onClaimSftReward,
}: MicroSuitegyPanelProps) {
  const [suiAmount, setSuiAmount] = useState("");
  const [amountTouched, setAmountTouched] = useState(false);
  const [fetchedSignalProposals, setFetchedSignalProposals] = useState<
    NonNullable<MicroSuitegyPanelProps["signalProposals"]> | null
  >(null);
  const [signalStatusWarning, setSignalStatusWarning] = useState<string | null>(null);
  const walletConnected = Boolean(accountAddress);
  const configReady = configState === "ready";
  const trimmedAmount = suiAmount.trim();
  const amountIsEmpty = trimmedAmount === "";
  const amountIsNumeric = /^-?(?:\d+|\d*\.\d+)$/.test(trimmedAmount);
  const amountHasValidPrecision = /^-?(?:\d+|\d+(?:\.\d{1,9})?|\.\d{1,9})$/.test(trimmedAmount);
  const parsedAmount = amountIsNumeric ? Number(trimmedAmount) : Number.NaN;
  const amountIsValid =
    !amountIsEmpty && amountIsNumeric && amountHasValidPrecision && Number.isFinite(parsedAmount) && parsedAmount > 0;
  const rate = useMemo(() => parseMintRate(mintRateText), [mintRateText]);
  const rateIsValid = rate !== null;
  const estimate = amountIsValid && rateIsValid ? formatMsui(parsedAmount * rate) : "-- MSUI";
  const isClosedPhase = mintPhase === MINT_PHASE_CLOSED;
  const isVoterPhase = mintPhase === MINT_PHASE_VOTER_PRIORITY;
  const isPublicPhase = mintPhase === MINT_PHASE_PUBLIC;
  const canUseVoterMint = isVoterPhase && hasVoterMintPass && Boolean(onVoterMint);
  const canUsePublicMint = isPublicPhase;
  const canUsePaidMint = (canUsePublicMint || canUseVoterMint) && isMintEnabled;
  const canEditAmount = configReady && walletConnected && canUsePaidMint && !isMintPending;
  const mintDisabled = !canEditAmount || !amountIsValid || !rateIsValid;
  const paidMintButtonLabel = isVoterPhase ? "使用 Voter Pass Mint" : "Mint MSUI";
  const statusText = !configReady
    ? "需要配置"
    : isClosedPhase
      ? "Mint 已关闭"
      : canUsePaidMint
        ? "Mint 已开放"
        : isVoterPhase
          ? "需要 Voter Pass"
          : "Mint 已暂停";
  const statusTone = !configReady
    ? "text-[#ffcf70]"
    : canUsePaidMint
      ? "text-[#8eeeb4]"
      : "text-[#ffb4ab]";
  const voterPhaseMessage =
    configReady && walletConnected && isVoterPhase && !hasVoterMintPass
      ? "当前钱包没有 Voter Mint Pass。"
      : undefined;
  const amountValidationMessage =
    canEditAmount && amountIsEmpty
      ? "请输入 SUI 数量。"
      : amountTouched && !amountIsNumeric
        ? "请输入数字格式的 SUI 数量。"
        : amountTouched && !amountHasValidPrecision
          ? "最多支持 9 位小数。"
          : amountTouched && parsedAmount <= 0
          ? "请输入大于 0 的 SUI 数量。"
          : undefined;
  const rateValidationMessage = rateIsValid ? undefined : "Mint rate 暂时不可用于估算。";
  const amountInputDescriptionIds = [
    amountValidationMessage ? "micro-suitegy-amount-error" : null,
    rateValidationMessage ? "micro-suitegy-rate-error" : null,
  ]
    .filter(Boolean)
    .join(" ");
  const visibleSignalProposals = signalProposals ?? fetchedSignalProposals ?? DEFAULT_SIGNAL_PROPOSALS;

  useEffect(() => {
    if (!signalProposalId || signalProposals) {
      return;
    }

    let cancelled = false;

    async function loadSignalProposal() {
      try {
        const response = await fetch(`/api/polls/${signalProposalId}`);

        if (!response.ok) {
          throw new Error("Signal backend unavailable.");
        }

        const body = (await response.json()) as {
          proposal?: {
            status?: unknown;
            options?: Array<{ id?: unknown; title?: unknown }>;
          };
        };
        const options = Array.isArray(body.proposal?.options) ? body.proposal.options : [];

        if (cancelled) {
          return;
        }

        if (options.length > 0) {
          const status = proposalStatusFromResponse(body.proposal?.status);

          setFetchedSignalProposals(
            options
              .filter((option): option is { id: string; title: string } => typeof option.id === "string" && typeof option.title === "string")
              .map((option) => ({
                id: option.id,
                title: option.title,
                status,
              })),
          );
        } else {
          setFetchedSignalProposals(null);
        }
        setSignalStatusWarning(null);
      } catch {
        if (!cancelled) {
          setFetchedSignalProposals(null);
          setSignalStatusWarning("Signal backend 不可用，显示研究默认项。");
        }
      }
    }

    void loadSignalProposal();

    return () => {
      cancelled = true;
    };
  }, [signalProposalId, signalProposals]);

  return (
    <section
      aria-label="Micro SUItegy 控制台"
      className="w-full rounded-lg border border-white/10 bg-[linear-gradient(135deg,rgba(5,9,18,0.82),rgba(13,29,34,0.72)_48%,rgba(22,18,28,0.78))] p-4 text-[#e1e2eb] shadow-[0_18px_44px_rgba(0,0,0,0.42)] backdrop-blur-xl"
    >
      <div className="flex flex-col gap-4">
        <header className="flex flex-col gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#14d1ff]">
              Micro SUItegy
            </p>
            <h2 className="mt-1 text-xl font-semibold leading-7 text-white">MSUI 控制台</h2>
          </div>
          <div
            aria-label="Micro SUItegy 配置"
            className="inline-flex min-h-9 items-center gap-2 rounded-md border border-white/10 bg-white/[0.04] px-3 font-mono text-[11px] font-semibold uppercase tracking-[0.12em]"
            role="status"
          >
            {configReady ? (
              <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-[#8eeeb4]" />
            ) : (
              <AlertTriangle aria-hidden="true" className="h-4 w-4 text-[#ffcf70]" />
            )}
            <span className={statusTone}>{statusText}</span>
          </div>
        </header>

        {!configReady ? (
          <p className="rounded-md border border-[#ffcf70]/25 bg-[#ffcf70]/10 px-3 py-2 text-sm leading-5 text-[#ffe1a3]">
            Micro SUItegy 配置尚未部署。
          </p>
        ) : null}

        <section
          aria-label="MSUI 启动说明"
          className="rounded-lg border border-[#14d1ff]/18 bg-[#07111b]/72 p-3"
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#14d1ff]">
                Launch note
              </p>
              <h3 className="mt-1 text-base font-semibold leading-6 text-white">
                MSUI 启动阶段：Voter Mint 与 SFT 奖励
              </h3>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-[#cbd3df]">
                当前已用 300 SUI 按 1 SUI = 1,000 MSUI 完成初始 Mint，并额外投入 300 SUI 建立 MSUI/SUI
                Cetus 流动性池。Voter 优先 Mint 比例为 1 SUI = 1,100 MSUI，SFT 奖励池已注入 100 SUI 资金。
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:flex-col">
              <a
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-[#14d1ff]/25 bg-[#1a73e8]/85 px-3 py-2 font-mono text-xs font-bold uppercase tracking-[0.12em] text-white transition hover:bg-[#1a73e8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14d1ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070d]"
                href={TELEGRAM_COMMUNITY_URL}
                rel="noreferrer"
                target="_blank"
              >
                加入 Telegram
                <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
              </a>
              <a
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-white/12 bg-white/[0.05] px-3 py-2 font-mono text-xs font-bold uppercase tracking-[0.12em] text-[#dbeafe] transition hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14d1ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070d]"
                href={CETUS_MSUI_POOL_URL}
                rel="noreferrer"
                target="_blank"
              >
                查看 Cetus 池子
                <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
              </a>
              <a
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-white/12 bg-white/[0.05] px-3 py-2 font-mono text-xs font-bold uppercase tracking-[0.12em] text-[#dbeafe] transition hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14d1ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070d]"
                href={GITHUB_SOURCE_URL}
                rel="noreferrer"
                target="_blank"
              >
                GitHub 开源代码
                <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
          <ul className="mt-3 grid gap-2 text-xs leading-5 text-[#cbd3df] md:grid-cols-3">
            <li className="rounded-md border border-white/10 bg-[#080d16]/70 px-3 py-2">
              普通 Mint 比例：1 SUI = 1,000 MSUI。
            </li>
            <li className="rounded-md border border-white/10 bg-[#080d16]/70 px-3 py-2">
              Voter 优先 Mint 比例：1 SUI = 1,100 MSUI。
            </li>
            <li className="rounded-md border border-white/10 bg-[#080d16]/70 px-3 py-2">
              MSUI 是可交易资产，价格由 Cetus 池子和市场交易形成。
            </li>
          </ul>
          <details className="mt-3 rounded-md border border-white/10 bg-[#080d16]/70 px-3 py-2 text-sm leading-6 text-[#cbd3df]">
            <summary className="cursor-pointer select-none font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#ffcf70]">
              展开完整说明
            </summary>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <div>
                <h4 className="text-sm font-semibold text-white">项目如何运行</h4>
                <p className="mt-1 text-xs leading-5">
                  Micro SUItegy 是一个围绕 SUI treasury 运行的可交易策略资产。用户用 SUI Mint MSUI，进入协议的
                  SUI 会形成公开 treasury；MSUI 可以在市场中交易，价格由流动性和买卖行为决定。
                </p>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">当前启动状态</h4>
                <p className="mt-1 text-xs leading-5">
                  当前启动投入包括 300 SUI 的初始 Mint、额外 300 SUI 的 MSUI/SUI 池子流动性，以及 100 SUI 的
                  SFT reward 资金。Cetus 池子是当前主要交易入口之一。
                </p>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">Voter 与 SFT 权益</h4>
                <p className="mt-1 text-xs leading-5">
                  Chapter 2 voters 可通过 Voter Pass 在优先窗口 Mint。Voter Pass 控制单钱包额度，mint window cap
                  控制本阶段总规模。SFT reward 是给早期音乐会参与者的赞助奖励，领取奖励会burn掉SFT，再次感谢您的参与。
                </p>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">代币说明</h4>
                <p className="mt-1 text-xs leading-5">
                  MSUI 当前作为可交易的 SUI treasury strategy asset 运行，不是赔付型凭证。现阶段重点是 Mint、
                  流动性、Voter 优先窗口和 SFT 奖励；后续 burn、redeem、buyback 或其他策略模块会通过后续治理或明确的
                  admin execution 流程再开放。
                </p>
              </div>
            </div>
          </details>
        </section>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" data-testid="micro-suitegy-metrics">
          <MetricTile label="Treasury SUI" value={treasurySuiText} tone="cyan" />
          <MetricTile label="已 Mint 总量" value={totalMintedText} tone="green" />
          <MetricTile label="钱包 MSUI" value={walletMsuiText} tone="violet" />
          <MetricTile label="Mint rate" value={mintRateText} tone="amber" />
        </div>

        {sftRewardPool ? (
          <section
            aria-label="SFT reward pool"
            className="rounded-lg border border-[#8eeeb4]/18 bg-[#07120f]/70 p-3"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8eeeb4]">
                  SFT reward pool
                </p>
                <p className="mt-1 text-sm leading-5 text-[#cbd3df]">
                  奖励资金会进入 Treasury SUI，用于赞助 SFT burn reward。
                </p>
              </div>
              <span
                className={`inline-flex min-h-8 items-center rounded-md border px-3 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] ${
                  sftRewardPool.enabled
                    ? "border-[#8eeeb4]/25 bg-[#8eeeb4]/10 text-[#8eeeb4]"
                    : "border-[#ffcf70]/25 bg-[#ffcf70]/10 text-[#ffcf70]"
                }`}
              >
                {sftRewardPool.enabled ? "奖励开启" : "奖励暂停"}
              </span>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <RewardPoolMetric label="已注入 Treasury" value={sftRewardPool.sponsoredSuiText} />
              <RewardPoolMetric label="已领取 / 总额度" value={sftRewardPool.claimedCountText} />
              <RewardPoolMetric label="剩余可领取" value={sftRewardPool.remainingCountText} />
              <RewardPoolMetric label="每个 SFT 可得" value={sftRewardPool.rewardMsuiText} />
            </div>
            <p className="mt-3 rounded-md border border-[#ffcf70]/20 bg-[#ffcf70]/8 px-3 py-2 text-xs leading-5 text-[#ffe1a3]">
              额度耗尽时 Claim 会失败，SFT 不会被 burn。
            </p>
          </section>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <form
            className="rounded-lg border border-white/10 bg-white/[0.035] p-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (!mintDisabled) {
                if (isVoterPhase) {
                  onVoterMint?.(suiAmount);
                } else {
                  onMint(suiAmount);
                }
              }
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <label className="font-mono text-[11px] font-semibold uppercase tracking-[0.13em] text-gray-300" htmlFor="micro-suitegy-sui-amount">
                SUI 数量
              </label>
              <span className="inline-flex items-center gap-1 text-[11px] text-gray-400">
                <WalletCards aria-hidden="true" className="h-3.5 w-3.5" />
                {walletConnected ? "钱包已连接" : "钱包未连接"}
              </span>
            </div>
            <input
              aria-describedby={amountInputDescriptionIds || undefined}
              aria-invalid={Boolean(amountValidationMessage)}
              autoComplete="off"
              className="mt-2 min-h-11 w-full rounded-md border border-white/10 bg-[#060a12]/80 px-3 font-mono text-base text-white outline-none transition focus-visible:border-[#14d1ff] focus-visible:ring-2 focus-visible:ring-[#14d1ff]/35 disabled:cursor-not-allowed disabled:opacity-55"
              disabled={!canEditAmount}
              id="micro-suitegy-sui-amount"
              inputMode="decimal"
              name="micro-suitegy-sui-amount"
              onChange={(event) => {
                setAmountTouched(true);
                setSuiAmount(event.target.value);
              }}
              placeholder="1.00"
              type="text"
              value={suiAmount}
            />
            {amountValidationMessage ? (
              <p className="mt-2 text-xs leading-5 text-[#ffb4ab]" id="micro-suitegy-amount-error">
                {amountValidationMessage}
              </p>
            ) : null}
            {rateValidationMessage ? (
              <p className="mt-2 text-xs leading-5 text-[#ffcf70]" id="micro-suitegy-rate-error">
                {rateValidationMessage}
              </p>
            ) : null}
            {voterPhaseMessage ? <p className="mt-2 text-xs leading-5 text-[#ffcf70]">{voterPhaseMessage}</p> : null}
            <div className="mt-3 flex items-center justify-between gap-3 rounded-md border border-[#8eeeb4]/20 bg-[#8eeeb4]/8 px-3 py-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-gray-400">预计获得</span>
              <span className="text-right font-mono text-sm font-semibold text-[#8eeeb4]">{estimate}</span>
            </div>
            {windowUsageText ? (
              <div className="mt-2 flex items-center justify-between gap-3 rounded-md border border-white/10 bg-[#080d16]/70 px-3 py-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-gray-400">窗口</span>
                <span className="text-right font-mono text-xs font-semibold text-[#cbd3df]">{windowUsageText}</span>
              </div>
            ) : null}
            {isVoterPhase && voterPassRemainingText ? (
              <div className="mt-2 flex items-center justify-between gap-3 rounded-md border border-white/10 bg-[#080d16]/70 px-3 py-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-gray-400">Pass 额度</span>
                <span className="text-right font-mono text-xs font-semibold text-[#cbd3df]">{voterPassRemainingText}</span>
              </div>
            ) : null}
            <button
              className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-[#14d1ff]/25 bg-[#1a73e8]/90 px-3 py-2 font-mono text-xs font-bold uppercase tracking-[0.12em] text-white transition hover:bg-[#1a73e8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14d1ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070d] disabled:cursor-not-allowed disabled:opacity-50"
              disabled={mintDisabled}
              type="submit"
            >
              {isMintPending ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : null}
              {paidMintButtonLabel}
            </button>
            <button
              className="mt-2 flex min-h-10 w-full items-center justify-center gap-2 rounded-md border border-[#8eeeb4]/25 bg-[#0f5f3e]/80 px-3 py-2 font-mono text-xs font-bold uppercase tracking-[0.12em] text-white transition hover:bg-[#0f6d47] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8eeeb4] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070d] disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!configReady || !walletConnected || !hasSftRewardClaim || isMintPending || isSftRewardPending}
              onClick={onClaimSftReward}
              type="button"
            >
              {isSftRewardPending ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : null}
              {isSftRewardPending ? "正在 Claim SFT 奖励" : "Claim SFT 奖励"}
            </button>
            {digest ? <p className="mt-3 break-all font-mono text-xs text-[#adc7ff]">Digest: {digest}</p> : null}
            {error ? (
              <p className="mt-3 text-sm leading-5 text-[#ffb4ab]" role="alert">
                {error}
              </p>
            ) : null}
          </form>

          <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-300">
              第一阶段约束
            </h3>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {RISK_LINES.map((line) => (
                <li className="rounded-md border border-white/10 bg-[#080d16]/70 px-3 py-2 text-xs leading-5 text-[#cbd3df]" key={line}>
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-white/[0.035] p-3" data-testid="micro-suitegy-governance">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-300">
              治理信号
            </h3>
            <span className="text-xs text-[#cbd3df]">仅作为 Holder 信号</span>
          </div>
          {signalStatusWarning ? (
            <p
              aria-label="Signal 状态"
              className="mt-3 rounded-md border border-[#ffcf70]/25 bg-[#ffcf70]/10 px-3 py-2 text-xs leading-5 text-[#ffe1a3]"
              role="status"
            >
              {signalStatusWarning}
            </p>
          ) : null}
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {visibleSignalProposals.map((proposal) => (
              <li
                className="flex min-h-[5.25rem] min-w-0 flex-col justify-between rounded-md border border-white/10 bg-[#070b13]/75 p-3"
                key={proposal.id}
              >
                <span className="min-w-0 break-words text-sm font-semibold leading-5 text-white">{proposal.title}</span>
                <span className={proposal.status === "signal-only" ? "mt-3 font-mono text-[11px] uppercase tracking-[0.12em] text-[#ffcf70]" : "mt-3 font-mono text-[11px] uppercase tracking-[0.12em] text-[#adc7ff]"}>
                  {SIGNAL_STATUS_LABELS[proposal.status]}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function RewardPoolMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-h-[4.5rem] rounded-md border border-white/10 bg-[#080d16]/70 px-3 py-2">
      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.13em] text-gray-400">{label}</p>
      <p className="mt-2 break-words font-mono text-sm font-semibold leading-5 text-white">{value}</p>
    </div>
  );
}

function MetricTile({ label, value, tone }: { label: string; value: string; tone: "amber" | "cyan" | "green" | "violet" }) {
  const toneClass =
    tone === "cyan"
      ? "text-[#14d1ff]"
      : tone === "green"
        ? "text-[#8eeeb4]"
        : tone === "amber"
          ? "text-[#ffcf70]"
          : "text-[#d8b4fe]";

  return (
    <div className="min-h-[5rem] rounded-lg border border-white/10 bg-white/[0.035] p-3">
      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-gray-400">{label}</p>
      <p className={`mt-2 break-words font-mono text-lg font-semibold leading-6 ${toneClass}`}>{value}</p>
    </div>
  );
}
