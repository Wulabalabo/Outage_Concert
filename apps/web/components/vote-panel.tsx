"use client";

import { RadioTower } from "lucide-react";
import { getChapterVotePoll, type PollOptionId } from "@/lib/polls/config";

type VotePanelProps = {
  accountAddress?: string;
  hasSft: boolean;
  isSubmitting: boolean;
  selectedOptionId: PollOptionId | null;
  onVote: (optionId: PollOptionId) => void;
};

export function VotePanel({
  accountAddress,
  hasSft,
  isSubmitting,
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

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        {poll.options.map((option) => (
          <article
            aria-current={selectedOptionId === option.id ? "true" : undefined}
            className={`flex min-h-[19rem] flex-col justify-between rounded-lg border bg-[rgba(16,19,26,0.58)] p-4 shadow-[0_18px_42px_rgba(0,0,0,0.36)] backdrop-blur-xl ${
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
        ))}
      </div>

      <p className="mt-5 text-center text-xs text-[#c1c6d6]">{poll.disclaimer}</p>
    </section>
  );
}
