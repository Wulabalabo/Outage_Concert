import type { PollOptionId } from "@/lib/polls/config";
import type { EffectiveVote } from "@/lib/polls/results";

export type D1StatementLike = {
  bind(...values: unknown[]): D1StatementLike;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
  run(): Promise<{ success?: boolean }>;
};

export type D1DatabaseLike = {
  batch<T = unknown>(statements: D1StatementLike[]): Promise<T[]>;
  prepare(query: string): D1StatementLike;
};

export type RecordVoteInput = {
  pollId: string;
  walletAddress: string;
  optionId: PollOptionId;
  weight: 1 | 100;
  hasSft: boolean;
  signature: string;
  signedMessage: string;
  now: string;
};

type VoteRow = {
  wallet_address: string;
  option_id: PollOptionId;
  weight: number;
  has_sft: number;
};

export async function recordVote(db: D1DatabaseLike, input: RecordVoteInput) {
  const upsertVote = db
    .prepare(
      `INSERT INTO votes (
        poll_id, wallet_address, option_id, weight, has_sft, signature, signed_message, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(poll_id, wallet_address) DO UPDATE SET
        option_id = excluded.option_id,
        weight = excluded.weight,
        has_sft = excluded.has_sft,
        signature = excluded.signature,
        signed_message = excluded.signed_message,
        updated_at = excluded.updated_at`,
    )
    .bind(
      input.pollId,
      input.walletAddress.toLowerCase(),
      input.optionId,
      input.weight,
      input.hasSft ? 1 : 0,
      input.signature,
      input.signedMessage,
      input.now,
      input.now,
    );

  const insertEvent = db
    .prepare(
      `INSERT INTO vote_events (
        poll_id, wallet_address, option_id, weight, has_sft, signature, signed_message, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      input.pollId,
      input.walletAddress.toLowerCase(),
      input.optionId,
      input.weight,
      input.hasSft ? 1 : 0,
      input.signature,
      input.signedMessage,
      input.now,
    );

  await db.batch([upsertVote, insertEvent]);
}

export async function listEffectiveVotes(db: D1DatabaseLike, pollId: string): Promise<EffectiveVote[]> {
  const response = await db
    .prepare(
      `SELECT wallet_address, option_id, weight, has_sft
       FROM votes
       WHERE poll_id = ?`,
    )
    .bind(pollId)
    .all<VoteRow>();

  return (response.results ?? []).map((row) => ({
    walletAddress: row.wallet_address,
    optionId: row.option_id,
    weight: row.weight === 100 ? 100 : 1,
    hasSft: row.has_sft === 1,
  }));
}
