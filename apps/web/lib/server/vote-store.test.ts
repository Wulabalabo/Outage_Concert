import { describe, expect, it } from "vitest";
import {
  getPollAdminState,
  listEffectiveVotes,
  recordVote,
  setPollAdminState,
  type D1DatabaseLike,
  type D1StatementLike,
} from "./vote-store";

type VoteEventRow = {
  poll_id: unknown;
  wallet_address: unknown;
  option_id: unknown;
  weight: unknown;
  has_sft: unknown;
  nonce: unknown;
  signature: unknown;
  signed_message: unknown;
  created_at: unknown;
};

type VoteRow = VoteEventRow & {
  updated_at: unknown;
};

type FakeStatement = D1StatementLike & {
  bound: unknown[];
  query: string;
};

type PollAdminStateRow = {
  closed_at: unknown;
  is_closed: unknown;
  poll_id: unknown;
  reopened_at: unknown;
  updated_at: unknown;
  updated_by: unknown;
};

function createFakeD1(): {
  adminStates: Map<string, PollAdminStateRow>;
  db: D1DatabaseLike;
  events: VoteEventRow[];
  votes: Map<string, VoteRow>;
} {
  const adminStates = new Map<string, PollAdminStateRow>();
  const votes = new Map<string, VoteRow>();
  const events: VoteEventRow[] = [];

  function executeStatement(statement: FakeStatement) {
    if (statement.query.includes("INSERT INTO vote_events")) {
      const [pollId, walletAddress, optionId, weight, hasSft, nonce, signature, signedMessage, createdAt] =
        statement.bound;
      const duplicate = events.some(
        (event) =>
          event.poll_id === pollId &&
          event.wallet_address === walletAddress &&
          event.nonce === nonce &&
          typeof nonce === "string",
      );

      if (duplicate) {
        throw new Error("UNIQUE constraint failed: vote_events.poll_id, vote_events.wallet_address, vote_events.nonce");
      }

      events.push({
        poll_id: pollId,
        wallet_address: walletAddress,
        option_id: optionId,
        weight,
        has_sft: hasSft,
        nonce,
        signature,
        signed_message: signedMessage,
        created_at: createdAt,
      });
      return;
    }

    if (statement.query.includes("INSERT INTO votes")) {
      const [pollId, walletAddress, optionId, weight, hasSft, nonce, signature, signedMessage, createdAt, updatedAt] =
        statement.bound;
      const key = `${pollId}:${walletAddress}`;
      const existing = votes.get(key);

      votes.set(key, {
        poll_id: pollId,
        wallet_address: walletAddress,
        option_id: optionId,
        weight,
        has_sft: hasSft,
        nonce,
        signature,
        signed_message: signedMessage,
        created_at: existing?.created_at ?? createdAt,
        updated_at: updatedAt,
      });
    }

    if (statement.query.includes("INSERT INTO poll_admin_state")) {
      const [pollId, isClosed, closedAt, reopenedAt, updatedBy, updatedAt] = statement.bound;

      adminStates.set(String(pollId), {
        poll_id: pollId,
        is_closed: isClosed,
        closed_at: closedAt,
        reopened_at: reopenedAt,
        updated_by: updatedBy,
        updated_at: updatedAt,
      });
    }
  }

  const db = {
    prepare(query: string) {
      const bound: unknown[] = [];

      const statement: FakeStatement = {
        query,
        bound,
        bind(...values: unknown[]) {
          bound.push(...values);
          return this;
        },
        async all<T = Record<string, unknown>>() {
          if (query.includes("FROM poll_admin_state")) {
            const [pollId] = bound;
            const state = adminStates.get(String(pollId));

            return { results: (state ? [state] : []) as T[] };
          }

          if (query.includes("FROM votes")) {
            const [pollId] = bound;
            const results = Array.from(votes.values()).filter((vote) => vote.poll_id === pollId);

            return { results: results as T[] };
          }

          return { results: events as T[] };
        },
        async run() {
          if (query.includes("INSERT INTO poll_admin_state")) {
            executeStatement(statement);

            return { success: true };
          }

          if (
            query.includes("INSERT INTO votes") ||
            query.includes("INSERT INTO vote_events")
          ) {
            throw new Error("recordVote must submit vote writes through db.batch().");
          }

          return { success: true };
        },
      };

      return statement;
    },
    async batch<T = unknown>(statements: D1StatementLike[]) {
      for (const statement of statements) {
        executeStatement(statement as FakeStatement);
      }

      return statements.map(() => ({ success: true })) as T[];
    },
  };

  return { adminStates, db, events, votes };
}

describe("vote-store", () => {
  it("keeps only the latest effective vote per wallet while preserving events", async () => {
    const { db, events, votes } = createFakeD1();

    await recordVote(db, {
      pollId: "chapter-2-next-signal",
      walletAddress: "0xabc",
      optionId: "beg_for_liquidity",
      weight: 1,
      hasSft: false,
      nonce: "nonce-1",
      signature: "sig-1",
      signedMessage: "message-1",
      now: "2026-06-05T12:00:00.000Z",
    } as Parameters<typeof recordVote>[1] & { nonce: string });
    await recordVote(db, {
      pollId: "chapter-2-next-signal",
      walletAddress: "0xabc",
      optionId: "burn_become_outage",
      weight: 100,
      hasSft: true,
      nonce: "nonce-2",
      signature: "sig-2",
      signedMessage: "message-2",
      now: "2026-06-05T12:01:00.000Z",
    } as Parameters<typeof recordVote>[1] & { nonce: string });

    votes.set("another-poll:0xdef", {
      poll_id: "another-poll",
      wallet_address: "0xdef",
      option_id: "airdrop_10000",
      weight: 1,
      has_sft: 0,
      nonce: "nonce-3",
      signature: "sig-3",
      signed_message: "message-3",
      created_at: "2026-06-05T12:02:00.000Z",
      updated_at: "2026-06-05T12:02:00.000Z",
    });

    await expect(listEffectiveVotes(db, "chapter-2-next-signal")).resolves.toEqual([
      {
        optionId: "burn_become_outage",
        walletAddress: "0xabc",
        weight: 100,
        hasSft: true,
      },
    ]);
    expect(votes.get("chapter-2-next-signal:0xabc")).toMatchObject({
      created_at: "2026-06-05T12:00:00.000Z",
      updated_at: "2026-06-05T12:01:00.000Z",
    });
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

  it("rejects repeated nonces without overwriting the effective vote", async () => {
    const { db, events, votes } = createFakeD1();
    const firstVote = {
      pollId: "chapter-2-next-signal",
      walletAddress: "0xabc",
      optionId: "beg_for_liquidity" as const,
      weight: 1 as const,
      hasSft: false,
      nonce: "nonce-1",
      signature: "sig-1",
      signedMessage: "message-1",
      now: "2026-06-05T12:00:00.000Z",
    };

    await recordVote(db, firstVote as Parameters<typeof recordVote>[1] & { nonce: string });

    await expect(
      recordVote(db, {
        ...firstVote,
        optionId: "burn_become_outage",
        signature: "sig-replay",
        signedMessage: "message-replay",
        now: "2026-06-05T12:01:00.000Z",
      } as Parameters<typeof recordVote>[1] & { nonce: string }),
    ).rejects.toThrow("Vote nonce has already been used.");

    expect(events).toHaveLength(1);
    expect(votes.get("chapter-2-next-signal:0xabc")).toMatchObject({
      option_id: "beg_for_liquidity",
      signature: "sig-1",
      updated_at: "2026-06-05T12:00:00.000Z",
    });
  });

  it("stores and reads poll admin close and reopen state", async () => {
    const { db } = createFakeD1();

    await setPollAdminState(db, {
      pollId: "chapter-2-next-signal",
      action: "close",
      walletAddress: "0xadmin",
      now: "2026-06-06T08:00:00.000Z",
    });

    await expect(getPollAdminState(db, "chapter-2-next-signal")).resolves.toEqual({
      closedAt: "2026-06-06T08:00:00.000Z",
      isClosed: true,
      reopenedAt: null,
      updatedAt: "2026-06-06T08:00:00.000Z",
      updatedBy: "0xadmin",
    });

    await setPollAdminState(db, {
      pollId: "chapter-2-next-signal",
      action: "reopen",
      walletAddress: "0xadmin",
      now: "2026-06-06T08:05:00.000Z",
    });

    await expect(getPollAdminState(db, "chapter-2-next-signal")).resolves.toEqual({
      closedAt: null,
      isClosed: false,
      reopenedAt: "2026-06-06T08:05:00.000Z",
      updatedAt: "2026-06-06T08:05:00.000Z",
      updatedBy: "0xadmin",
    });
  });
});
