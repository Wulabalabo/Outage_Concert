import { describe, expect, it } from "vitest";
import { listEffectiveVotes, recordVote, type D1DatabaseLike } from "./vote-store";

type VoteEventRow = {
  poll_id: unknown;
  wallet_address: unknown;
  option_id: unknown;
  weight: unknown;
  has_sft: unknown;
  signature: unknown;
  signed_message: unknown;
  created_at: unknown;
};

function createFakeD1(): { db: D1DatabaseLike; events: VoteEventRow[] } {
  const votes = new Map<string, Record<string, unknown>>();
  const events: VoteEventRow[] = [];

  const db: D1DatabaseLike = {
    prepare(query: string) {
      const bound: unknown[] = [];

      return {
        bind(...values: unknown[]) {
          bound.push(...values);
          return this;
        },
        async all<T = Record<string, unknown>>() {
          if (query.includes("FROM votes")) {
            return { results: Array.from(votes.values()) as T[] };
          }

          return { results: events as T[] };
        },
        async run() {
          if (query.includes("INSERT INTO votes")) {
            const [pollId, walletAddress, optionId, weight, hasSft, signature, signedMessage, createdAt, updatedAt] =
              bound;
            votes.set(`${pollId}:${walletAddress}`, {
              poll_id: pollId,
              wallet_address: walletAddress,
              option_id: optionId,
              weight,
              has_sft: hasSft,
              signature,
              signed_message: signedMessage,
              created_at: createdAt,
              updated_at: updatedAt,
            });
          }

          if (query.includes("INSERT INTO vote_events")) {
            const [pollId, walletAddress, optionId, weight, hasSft, signature, signedMessage, createdAt] = bound;
            events.push({
              poll_id: pollId,
              wallet_address: walletAddress,
              option_id: optionId,
              weight,
              has_sft: hasSft,
              signature,
              signed_message: signedMessage,
              created_at: createdAt,
            });
          }

          return { success: true };
        },
      };
    },
  };

  return { db, events };
}

describe("vote-store", () => {
  it("keeps only the latest effective vote per wallet while preserving events", async () => {
    const { db, events } = createFakeD1();

    await recordVote(db, {
      pollId: "chapter-2-next-signal",
      walletAddress: "0xabc",
      optionId: "beg_for_liquidity",
      weight: 1,
      hasSft: false,
      signature: "sig-1",
      signedMessage: "message-1",
      now: "2026-06-05T12:00:00.000Z",
    });
    await recordVote(db, {
      pollId: "chapter-2-next-signal",
      walletAddress: "0xabc",
      optionId: "burn_become_outage",
      weight: 100,
      hasSft: true,
      signature: "sig-2",
      signedMessage: "message-2",
      now: "2026-06-05T12:01:00.000Z",
    });

    await expect(listEffectiveVotes(db, "chapter-2-next-signal")).resolves.toEqual([
      {
        optionId: "burn_become_outage",
        walletAddress: "0xabc",
        weight: 100,
        hasSft: true,
      },
    ]);
    expect(events).toHaveLength(2);
    expect(events[0]).toMatchObject({
      option_id: "beg_for_liquidity",
      weight: 1,
      has_sft: 0,
    });
    expect(events[1]).toMatchObject({
      option_id: "burn_become_outage",
      weight: 100,
      has_sft: 1,
    });
  });
});
