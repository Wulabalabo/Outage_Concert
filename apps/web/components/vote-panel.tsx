"use client";

import { RadioTower } from "lucide-react";
import { getChapterVotePoll, type PollOptionId } from "@/lib/polls/config";
import type { OptionResult, PollResults } from "@/lib/polls/results";

type VotePanelProps = {
  accountAddress?: string;
  hasSft: boolean;
  isLoadingResults?: boolean;
  isSubmitting: boolean;
  results?: PollResults | null;
  selectedOptionId: PollOptionId | null;
  onVote: (optionId: PollOptionId) => void;
};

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
  hasSft,
  isLoadingResults = false,
  isSubmitting,
  results,
  selectedOptionId,
  onVote,
}: VotePanelProps) {
  const poll = getChapterVotePoll();
  const signalLabel = hasSft
    ? "Signal Strength: 100x Holder Amplifier Active"
    : "Signal Strength: 1x Civilian Noise";
  const fullButtonLabel = hasSft ? "Cast 100x Holder Signal" : "Cast 1x Signal";
  const visibleButtonLabel = poll.isOpen ? (hasSft ? "Cast 100x" : "Cast 1x") : "Poll Closed";
  const statusLabel = poll.isOpen ? (accountAddress ? signalLabel : "Connect Wallet To Make Noise") : "Poll Closed";

  return (
    <section aria-labelledby="chapter-vote-title" className="mx-auto w-full max-w-5xl px-4 py-6 text-[#e1e2eb]">
      <div className="mb-6 flex flex-col gap-3 border-b border-white/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#14d1ff]">Chapter 2</p>
          <h2 className="font-display text-3xl font-bold tracking-normal" id="chapter-vote-title">
            {poll.title}
          </h2>
          <p className="mt-2 text-sm text-[#c1c6d6]">{poll.subtitle}</p>
        </div>
        <div className="rounded-lg border border-[#adc7ff]/25 bg-white/[0.04] px-4 py-3 font-mono text-xs uppercase tracking-[0.12em] text-[#adc7ff]">
          {statusLabel}
        </div>
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-[#14d1ff]/25 bg-[#06131d] px-4 py-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#14d1ff]">Weighted Signal</p>
          <p className="mt-2 text-3xl font-bold">{isLoadingResults ? "-" : results?.totalWeightedVotes ?? 0}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/[0.035] px-4 py-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#adc7ff]">Raw Wallets</p>
          <p className="mt-2 text-2xl font-bold">{isLoadingResults ? "-" : `${results?.totalRawVotes ?? 0} wallets`}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/[0.035] px-4 py-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#adc7ff]">Holder / Public</p>
          <p className="mt-2 text-2xl font-bold">
            {isLoadingResults
              ? "-"
              : `${results?.totalHolderVotes ?? 0} / ${results?.totalPublicVotes ?? 0}`}
          </p>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        {poll.options.map((option) => {
          const optionResult = getOptionResult(results, option.id);

          return (
            <article
              aria-current={selectedOptionId === option.id ? "true" : undefined}
              className={`flex min-h-[20.5rem] flex-col justify-between rounded-lg border bg-[rgba(16,19,26,0.58)] p-4 shadow-[0_18px_42px_rgba(0,0,0,0.36)] backdrop-blur-xl ${
                selectedOptionId === option.id ? "border-[#14d1ff] ring-1 ring-[#14d1ff]/55" : "border-white/10"
              }`}
              key={option.id}
            >
              <div className="space-y-3">
                <RadioTower aria-hidden="true" className="h-5 w-5 text-[#14d1ff]" />
                <h3 className="text-base font-bold leading-6">{option.title}</h3>
                <p className="text-xs leading-5 text-[#c1c6d6]">{option.joke}</p>
                <p className="border-t border-white/10 pt-3 font-mono text-[11px] uppercase leading-4 tracking-[0.1em] text-[#adc7ff]">
                  {option.signal}
                </p>
                <div className="rounded-md border border-white/10 bg-black/20 px-3 py-2 font-mono text-[11px] uppercase leading-5 tracking-[0.08em] text-[#e1e2eb]">
                  <p>{optionResult.weightedVoteCount} weighted / {optionResult.rawVoteCount} raw</p>
                  <p className="text-[#adc7ff]">
                    {optionResult.holderVoteCount} holder / {optionResult.publicVoteCount} public
                  </p>
                </div>
              </div>
              <button
                aria-label={`${poll.isOpen ? fullButtonLabel : "Poll Closed"}: ${option.title}`}
                aria-pressed={selectedOptionId === option.id}
                className="mt-4 min-h-11 rounded-lg border border-[#adc7ff]/20 bg-[#1a73e8]/90 px-3 text-center font-mono text-[11px] font-bold uppercase leading-4 tracking-[0.12em] text-white disabled:cursor-not-allowed disabled:opacity-55"
                disabled={!accountAddress || isSubmitting || !poll.isOpen}
                onClick={() => onVote(option.id)}
                title={`${poll.isOpen ? fullButtonLabel : "Poll Closed"}: ${option.title}`}
                type="button"
              >
                {visibleButtonLabel}
              </button>
            </article>
          );
        })}
            </div>

      <p className="mt-5 text-center text-xs text-[#c1c6d6]">{poll.disclaimer}</p>
    </section>
  );
}
