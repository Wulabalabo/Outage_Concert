"use client";

import { RadioTower } from "lucide-react";
import { getChapterVotePoll, type PollOptionId } from "@/lib/polls/config";
import type { OptionResult, PollResults } from "@/lib/polls/results";
import type { PollAdminAction } from "@/lib/polls/signing";

type VotePanelProps = {
  accountAddress?: string;
  canReopenPoll?: boolean;
  errorMessage?: string;
  hasSft: boolean;
  isAdmin?: boolean;
  isAdminPending?: boolean;
  isLoadingResults?: boolean;
  isSubmitting: boolean;
  pollIsOpen?: boolean;
  results?: PollResults | null;
  selectedOptionId: PollOptionId | null;
  onAdminAction?: (action: PollAdminAction) => void;
  onVote: (optionId: PollOptionId) => void;
};

type SignalState = {
  actionLabel: string;
  badgeLabel: string;
  buttonLabel: string;
  disabledReason?: string;
};

function formatCount(value: number | undefined, suffix = "") {
  return `${(value ?? 0).toLocaleString()}${suffix}`;
}

function getSignalState({
  accountAddress,
  hasSft,
  isOpen,
}: {
  accountAddress?: string;
  hasSft: boolean;
  isOpen: boolean;
}): SignalState {
  if (!isOpen) {
    return {
      actionLabel: "Poll closed",
      badgeLabel: "Poll Closed",
      buttonLabel: "Poll Closed",
      disabledReason: "Poll closed",
    };
  }

  if (!accountAddress) {
    return {
      actionLabel: "Connect wallet to vote",
      badgeLabel: "Wallet Disconnected",
      buttonLabel: "Connect Wallet",
      disabledReason: "Connect wallet to vote",
    };
  }

  if (hasSft) {
    return {
      actionLabel: "Transmit 100x signal",
      badgeLabel: "100x Holder Amplifier",
      buttonLabel: "Transmit 100x",
    };
  }

  return {
    actionLabel: "Transmit 1x signal",
    badgeLabel: "1x Public Signal",
    buttonLabel: "Transmit 1x",
  };
}

function getSignalWidth(optionResult: OptionResult, optionResults: OptionResult[]) {
  const weightedVoteCount = optionResult.weightedVoteCount;
  const maxWeightedVoteCount = Math.max(0, ...optionResults.map((result) => result.weightedVoteCount));

  if (weightedVoteCount <= 0 || maxWeightedVoteCount <= 0) {
    return "0%";
  }

  if (weightedVoteCount === maxWeightedVoteCount) {
    return "100%";
  }

  return `${Math.max(6, Math.round((weightedVoteCount / maxWeightedVoteCount) * 100))}%`;
}

function getOptionResult(results: PollResults | null | undefined, optionId: PollOptionId): OptionResult {
  return (
    results?.byOption[optionId] ?? {
      holderVoteCount: 0,
      publicVoteCount: 0,
      rawVoteCount: 0,
      weightedVoteCount: 0,
    }
  );
}

export function VotePanel({
  accountAddress,
  canReopenPoll = false,
  errorMessage,
  hasSft,
  isAdmin = false,
  isAdminPending = false,
  isLoadingResults = false,
  isSubmitting,
  pollIsOpen,
  results,
  selectedOptionId,
  onAdminAction,
  onVote,
}: VotePanelProps) {
  const staticPoll = getChapterVotePoll();
  const poll = {
    ...staticPoll,
    isOpen: pollIsOpen ?? staticPoll.isOpen,
  };
  const signalState = getSignalState({ accountAddress, hasSft, isOpen: poll.isOpen });
  const optionResults = poll.options.map((option) => getOptionResult(results, option.id));
  const weightedSignal = isLoadingResults ? "-" : formatCount(results?.totalWeightedVotes);
  const rawWallets = isLoadingResults ? "-" : formatCount(results?.totalRawVotes, " wallets");
  const holderPublic = isLoadingResults
    ? "-"
    : `${formatCount(results?.totalHolderVotes)} / ${formatCount(results?.totalPublicVotes)}`;

  return (
    <section
      aria-labelledby="chapter-vote-title"
      className="mx-auto flex min-h-[calc(100dvh-6rem)] w-full max-w-[1500px] flex-col justify-center px-4 py-3 text-[#e1e2eb] lg:py-4"
      data-testid="vote-panel-frame"
    >
      <div
        className="rounded-lg border border-[#1f3347]/80 bg-[linear-gradient(135deg,rgba(5,9,18,0.78),rgba(9,23,37,0.66)_52%,rgba(7,12,24,0.78))] p-3 shadow-[0_22px_70px_rgba(0,0,0,0.36)] backdrop-blur-xl sm:p-4 lg:p-4"
        data-testid="vote-panel-shell"
      >
        <div className="flex flex-col gap-3 border-b border-white/10 pb-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#14d1ff]">Chapter 02 / Signal Vote</p>
            <h2 className="mt-1 font-display text-xl font-bold leading-tight tracking-normal sm:text-2xl" id="chapter-vote-title">
              {poll.title}
            </h2>
            <p className="mt-1 text-sm leading-5 text-[#c1c6d6]">{poll.subtitle}</p>
          </div>
          <div
            className="inline-flex w-fit items-center gap-2 rounded-lg border border-[#adc7ff]/25 bg-white/[0.07] px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#adc7ff]"
            data-testid="signal-strength-badge"
          >
            <span className="control-room-status-light" data-state={poll.isOpen ? "live" : "locked"} />
            {signalState.badgeLabel}
          </div>
        </div>

        {errorMessage ? (
          <p
            className="mt-3 rounded-lg border border-[#ff6b6b]/35 bg-[#2b1118]/70 px-4 py-2 text-sm text-[#ffd8d8]"
            role="alert"
          >
            {errorMessage}
          </p>
        ) : null}

        {isAdmin && onAdminAction ? (
          <div className="mt-3 rounded-lg border border-[#adc7ff]/25 bg-black/24 px-4 py-2">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#adc7ff]">
                  Admin Vote Control
                </p>
                <p className="mt-1 text-xs text-[#c1c6d6]">
                  {poll.isOpen
                    ? "Close voting immediately while preserving current results."
                    : canReopenPoll
                      ? "Reopen voting before the static deadline."
                      : "The static deadline has passed; voting cannot be reopened."}
                </p>
              </div>
              <button
                className="min-h-11 rounded-lg border border-[#adc7ff]/25 bg-[#25324a] px-4 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14d1ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070d] disabled:cursor-not-allowed disabled:opacity-55"
                disabled={isAdminPending || (!poll.isOpen && !canReopenPoll)}
                onClick={() => onAdminAction(poll.isOpen ? "close" : "reopen")}
                type="button"
              >
                {isAdminPending ? "Updating" : poll.isOpen ? "Close Vote" : "Reopen Vote"}
              </button>
            </div>
          </div>
        ) : null}

        <div className="mt-3 grid gap-3 lg:grid-cols-5">
          <aside
            className="rounded-lg border border-white/10 bg-black/20 p-3 font-mono text-[10px] uppercase tracking-[0.1em] text-[#adc7ff] lg:col-span-2 xl:col-span-2"
            data-testid="signal-feed"
          >
            <p className="mb-2 text-[11px] font-bold text-[#e1e2eb]">Signal Feed</p>
            <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
              <div className="flex items-center justify-between gap-4">
                <dt>Poll State</dt>
                <dd className="font-bold text-[#e1e2eb]">{poll.isOpen ? "Open" : "Closed"}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt>Vote Rule</dt>
                <dd className="font-bold text-[#e1e2eb]">Latest Vote Wins</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt>Public Wallet</dt>
                <dd className="font-bold text-[#e1e2eb]">1x</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt>SFT Holder</dt>
                <dd className="font-bold text-[#e1e2eb]">100x</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt>Results</dt>
                <dd className="font-bold text-[#e1e2eb]">{isLoadingResults ? "Syncing" : "Live Sync"}</dd>
              </div>
            </dl>
          </aside>

          <div className="grid gap-3 sm:grid-cols-3 lg:col-span-3 xl:col-span-3" data-testid="vote-dashboard-metrics">
            <div className="rounded-lg border border-[#14d1ff]/25 bg-[#06131d]/80 px-3 py-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#14d1ff]">Weighted Signal</p>
              <p className="mt-1 text-2xl font-bold">{weightedSignal}</p>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/[0.055] px-3 py-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#adc7ff]">Raw Wallets</p>
              <p className="mt-1 text-xl font-bold">{rawWallets}</p>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/[0.055] px-3 py-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#adc7ff]">Holder / Public</p>
              <p className="mt-1 text-xl font-bold">{holderPublic}</p>
            </div>
          </div>
        </div>

        <div className="mt-3 grid gap-3 lg:grid-cols-3 xl:grid-cols-5" data-testid="vote-options-grid">
          {poll.options.map((option, index) => {
            const optionResult = optionResults[index] ?? getOptionResult(results, option.id);
            const isSelected = selectedOptionId === option.id;
            const signalWidth = getSignalWidth(optionResult, optionResults);
            const actionLabel = signalState.disabledReason ?? signalState.actionLabel;

            return (
              <article
                aria-current={isSelected ? "true" : undefined}
                className={`flex min-h-[16rem] flex-col justify-between rounded-lg border bg-[rgba(16,19,26,0.46)] p-3 shadow-[0_18px_42px_rgba(0,0,0,0.3)] backdrop-blur-xl ${
                  isSelected ? "border-[#14d1ff] ring-1 ring-[#14d1ff]/55" : "border-white/10"
                }`}
                data-testid="vote-option-card"
                key={option.id}
              >
                <div className="space-y-2">
                  <RadioTower aria-hidden="true" className="h-4 w-4 text-[#14d1ff]" />
                  <h3 className="text-sm font-bold leading-5">{option.title}</h3>
                  <p className="overflow-hidden text-xs leading-4 text-[#c1c6d6] [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:3]">
                    {option.joke}
                  </p>
                  <p className="border-t border-white/10 pt-2 font-mono text-[10px] uppercase leading-4 tracking-[0.08em] text-[#adc7ff]">
                    {option.signal}
                  </p>
                  <div className="space-y-1.5 rounded-md border border-white/10 bg-black/20 px-2 py-2 font-mono text-[10px] uppercase leading-4 tracking-[0.06em] text-[#e1e2eb]">
                    <p>
                      {formatCount(optionResult.weightedVoteCount)} weighted / {formatCount(optionResult.rawVoteCount)} raw
                    </p>
                    <p className="text-[#adc7ff]">
                      {formatCount(optionResult.holderVoteCount)} holder / {formatCount(optionResult.publicVoteCount)} public
                    </p>
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                      <span
                        className="control-room-signal-fill block h-full bg-[linear-gradient(90deg,#14d1ff,#237bff)] shadow-[0_0_16px_rgba(20,209,255,0.45)]"
                        data-testid={`signal-bar-${option.id}`}
                        style={{ width: signalWidth }}
                      />
                    </div>
                  </div>
                </div>
                <button
                  aria-label={`${actionLabel}: ${option.title}`}
                  aria-pressed={isSelected}
                  className="mt-3 min-h-10 rounded-lg border border-[#adc7ff]/20 bg-[#1a73e8]/90 px-2 text-center font-mono text-[10px] font-bold uppercase leading-4 tracking-[0.1em] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14d1ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070d] disabled:cursor-not-allowed disabled:opacity-55"
                  disabled={!accountAddress || isSubmitting || !poll.isOpen}
                  onClick={() => onVote(option.id)}
                  title={`${actionLabel}: ${option.title}`}
                  type="button"
                >
                  {isSubmitting ? "Transmitting" : signalState.buttonLabel}
                </button>
              </article>
            );
          })}
        </div>

        <p className="mt-3 text-center text-[11px] leading-4 text-[#c1c6d6]">{poll.disclaimer}</p>
      </div>
    </section>
  );
}
