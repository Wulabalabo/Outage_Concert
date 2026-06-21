"use client";

import { AlertTriangle, CheckCircle2, Loader2, WalletCards } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID } from "@/lib/polls/config";

type SignalProposalStatus = "signal-only" | "queued" | "executed" | "rejected";

const MINT_PHASE_CLOSED = 0;
const MINT_PHASE_VOTER_PRIORITY = 1;
const MINT_PHASE_PUBLIC = 2;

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
  { id: "continue-accumulation", title: "continue accumulation", status: "signal-only" },
  { id: "pause-issuance", title: "pause issuance", status: "signal-only" },
  { id: "buyback-burn-research", title: "buyback/burn research", status: "signal-only" },
  { id: "keep-2x-disabled", title: "keep 2x disabled", status: "signal-only" },
  { id: "research-2x-activation", title: "research 2x activation", status: "signal-only" },
];

const RISK_LINES = [
  "SFT burn reward is sponsored by treasury seed funding.",
  "Voter mint pass cap: 100 SUI.",
  "MSUI is transferable and market-priced.",
  "Mint rate is not NAV.",
  "MSUI has no phase-one redemption claim.",
  "Treasury value can go down.",
  "2x SUI exposure can lose money quickly and may be liquidated.",
  "Not investment advice.",
  "Redeem disabled.",
  "Risk sleeve disabled.",
  "This is not staking.",
  "MVP votes are holder signals.",
  "Future redemption, burn, and 2x policy require governance and additional protocol work.",
];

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
  const paidMintButtonLabel = isVoterPhase ? "Mint with voter pass" : "Mint MSUI";
  const statusText = !configReady
    ? "Setup required"
    : isClosedPhase
      ? "Mint closed"
      : canUsePaidMint
        ? "Mint open"
        : isVoterPhase
          ? "Voter pass required"
          : "Mint paused";
  const statusTone = !configReady
    ? "text-[#ffcf70]"
    : canUsePaidMint
      ? "text-[#8eeeb4]"
      : "text-[#ffb4ab]";
  const voterPhaseMessage =
    configReady && walletConnected && isVoterPhase && !hasVoterMintPass
      ? "Wallet does not hold a voter mint pass."
      : undefined;
  const amountValidationMessage =
    canEditAmount && amountIsEmpty
      ? "Enter a SUI amount."
      : amountTouched && !amountIsNumeric
        ? "Enter a numeric SUI amount."
        : amountTouched && !amountHasValidPrecision
          ? "Enter up to 9 decimal places."
          : amountTouched && parsedAmount <= 0
          ? "Enter a SUI amount greater than 0."
          : undefined;
  const rateValidationMessage = rateIsValid ? undefined : "Mint rate is unavailable for this estimate.";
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
          setSignalStatusWarning("Signal backend unavailable; showing research defaults.");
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
      aria-label="Micro SUItegy control panel"
      className="w-full rounded-lg border border-white/10 bg-[linear-gradient(135deg,rgba(5,9,18,0.82),rgba(13,29,34,0.72)_48%,rgba(22,18,28,0.78))] p-4 text-[#e1e2eb] shadow-[0_18px_44px_rgba(0,0,0,0.42)] backdrop-blur-xl"
    >
      <div className="flex flex-col gap-4">
        <header className="flex flex-col gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#14d1ff]">
              Micro SUItegy
            </p>
            <h2 className="mt-1 text-xl font-semibold leading-7 text-white">MSUI Control Panel</h2>
          </div>
          <div
            aria-label="Micro SUItegy configuration"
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
            Micro SUItegy config is not deployed.
          </p>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" data-testid="micro-suitegy-metrics">
          <MetricTile label="Treasury SUI" value={treasurySuiText} tone="cyan" />
          <MetricTile label="Total minted" value={totalMintedText} tone="green" />
          <MetricTile label="Wallet MSUI" value={walletMsuiText} tone="violet" />
          <MetricTile label="Mint rate" value={mintRateText} tone="amber" />
        </div>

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
                SUI amount
              </label>
              <span className="inline-flex items-center gap-1 text-[11px] text-gray-400">
                <WalletCards aria-hidden="true" className="h-3.5 w-3.5" />
                {walletConnected ? "Wallet connected" : "Wallet disconnected"}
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
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-gray-400">Estimate</span>
              <span className="text-right font-mono text-sm font-semibold text-[#8eeeb4]">{estimate}</span>
            </div>
            {windowUsageText ? (
              <div className="mt-2 flex items-center justify-between gap-3 rounded-md border border-white/10 bg-[#080d16]/70 px-3 py-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-gray-400">Window</span>
                <span className="text-right font-mono text-xs font-semibold text-[#cbd3df]">{windowUsageText}</span>
              </div>
            ) : null}
            {isVoterPhase && voterPassRemainingText ? (
              <div className="mt-2 flex items-center justify-between gap-3 rounded-md border border-white/10 bg-[#080d16]/70 px-3 py-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-gray-400">Pass cap</span>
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
              {isSftRewardPending ? "Claiming SFT reward" : "Claim SFT reward"}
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
              Phase one constraints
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
              Governance signals
            </h3>
            <span className="text-xs text-[#cbd3df]">Holder signals only</span>
          </div>
          {signalStatusWarning ? (
            <p
              aria-label="Signal status"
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
                  {proposal.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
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
