import type { PollOptionId } from "@/lib/polls/config";
import type { EffectiveVote } from "@/lib/polls/results";

export type D1StatementLike = {
  bind(...values: unknown[]): D1StatementLike;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
  run(): Promise<{ meta?: { changes?: number }; success?: boolean }>;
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
  nonce: string;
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

export class DuplicateVoteError extends Error {
  constructor() {
    super("Vote nonce has already been used.");
    this.name = "DuplicateVoteError";
  }
}

export function isDuplicateVoteError(error: unknown) {
  if (error instanceof DuplicateVoteError) {
    return true;
  }

  if (!(error instanceof Error)) {
    return false;
  }

  return (
    error.name === "DuplicateVoteError" ||
    /UNIQUE constraint failed/i.test(error.message) &&
      /vote_events\.(poll_id|wallet_address|nonce)/i.test(error.message)
  );
}

export async function recordVote(db: D1DatabaseLike, input: RecordVoteInput) {
  const insertEvent = db
    .prepare(
      `INSERT INTO vote_events (
        poll_id, wallet_address, option_id, weight, has_sft, nonce, signature, signed_message, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      input.pollId,
      input.walletAddress.toLowerCase(),
      input.optionId,
      input.weight,
      input.hasSft ? 1 : 0,
      input.nonce,
      input.signature,
      input.signedMessage,
      input.now,
    );

  const upsertVote = db
    .prepare(
      `INSERT INTO votes (
        poll_id, wallet_address, option_id, weight, has_sft, nonce, signature, signed_message, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(poll_id, wallet_address) DO UPDATE SET
        option_id = excluded.option_id,
        weight = excluded.weight,
        has_sft = excluded.has_sft,
        nonce = excluded.nonce,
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
      input.nonce,
      input.signature,
      input.signedMessage,
      input.now,
      input.now,
    );

  try {
    await db.batch([insertEvent, upsertVote]);
  } catch (error) {
    if (isDuplicateVoteError(error)) {
      throw new DuplicateVoteError();
    }

    throw error;
  }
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
