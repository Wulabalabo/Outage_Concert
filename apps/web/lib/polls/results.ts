import type { PollOptionId } from "./config";

export type EffectiveVote = {
  optionId: PollOptionId;
  walletAddress: string;
  weight: 1 | 100;
  hasSft: boolean;
};

export type OptionResult = {
  rawVoteCount: number;
  weightedVoteCount: number;
  holderVoteCount: number;
  publicVoteCount: number;
};

export type PollResults = {
  byOption: Partial<Record<PollOptionId, OptionResult>>;
  totalRawVotes: number;
  totalWeightedVotes: number;
  totalHolderVotes: number;
  totalPublicVotes: number;
};

function emptyOptionResult(): OptionResult {
  return {
    rawVoteCount: 0,
    weightedVoteCount: 0,
    holderVoteCount: 0,
    publicVoteCount: 0,
  };
}

export function aggregateVotes(votes: EffectiveVote[]): PollResults {
  const results: PollResults = {
    byOption: {},
    totalRawVotes: 0,
    totalWeightedVotes: 0,
    totalHolderVotes: 0,
    totalPublicVotes: 0,
  };

  for (const vote of votes) {
    const optionResult = results.byOption[vote.optionId] ?? emptyOptionResult();

    optionResult.rawVoteCount += 1;
    optionResult.weightedVoteCount += vote.weight;

    if (vote.hasSft) {
      optionResult.holderVoteCount += 1;
      results.totalHolderVotes += 1;
    } else {
      optionResult.publicVoteCount += 1;
      results.totalPublicVotes += 1;
    }

    results.totalRawVotes += 1;
    results.totalWeightedVotes += vote.weight;
    results.byOption[vote.optionId] = optionResult;
  }

  return results;
}
