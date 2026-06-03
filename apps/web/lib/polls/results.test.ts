import { describe, expect, it } from "vitest";
import { aggregateVotes, type EffectiveVote } from "./results";

describe("aggregateVotes", () => {
  const votes: EffectiveVote[] = [
    { optionId: "burn_become_outage", walletAddress: "0x1", weight: 100, hasSft: true },
    { optionId: "burn_become_outage", walletAddress: "0x2", weight: 1, hasSft: false },
    { optionId: "emergency_control_room", walletAddress: "0x3", weight: 100, hasSft: true },
  ];

  it("separates raw wallet count from weighted signal", () => {
    const results = aggregateVotes(votes);

    expect(results.byOption.burn_become_outage).toMatchObject({
      rawVoteCount: 2,
      weightedVoteCount: 101,
      holderVoteCount: 1,
      publicVoteCount: 1,
    });
    expect(results.byOption.emergency_control_room).toMatchObject({
      rawVoteCount: 1,
      weightedVoteCount: 100,
      holderVoteCount: 1,
      publicVoteCount: 0,
    });
  });

  it("reports total unique wallets and weighted signal", () => {
    const results = aggregateVotes(votes);

    expect(results.totalRawVotes).toBe(3);
    expect(results.totalWeightedVotes).toBe(201);
    expect(results.totalHolderVotes).toBe(2);
    expect(results.totalPublicVotes).toBe(1);
  });
});
