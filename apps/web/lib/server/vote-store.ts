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

export type RecordSignalVoteInput = {
  proposalId: string;
  walletAddress: string;
  optionId: string;
  weight: 1 | 100;
  hasSft: boolean;
  nonce: string;
  signature: string;
  signedMessage: string;
  now: string;
};

export type PollAdminAction = "close" | "reopen";

export type PollAdminState = {
  closedAt: string | null;
  isClosed: boolean;
  reopenedAt: string | null;
  updatedAt: string;
  updatedBy: string;
};

export type SetPollAdminStateInput = {
  action: PollAdminAction;
  pollId: string;
  walletAddress: string;
  now: string;
};

type VoteRow = {
  wallet_address: string;
  option_id: PollOptionId;
  weight: number;
  has_sft: number;
};

type SignalVoteRow = {
  wallet_address: string;
  option_id: string;
  weight: number;
  has_sft: number;
};

export type EffectiveSignalVote = {
  optionId: string;
  walletAddress: string;
  weight: 1 | 100;
  hasSft: boolean;
};

export type SignalOptionResult = {
  rawVoteCount: number;
  weightedVoteCount: number;
  holderVoteCount: number;
  publicVoteCount: number;
};

export type SignalVoteResults = {
  byOption: Record<string, SignalOptionResult>;
  totalRawVotes: number;
  totalWeightedVotes: number;
  totalHolderVotes: number;
  totalPublicVotes: number;
};

type PollAdminStateRow = {
  closed_at: string | null;
  is_closed: number;
  reopened_at: string | null;
  updated_at: string;
  updated_by: string;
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
      /(vote_events\.(poll_id|wallet_address|nonce)|signal_vote_events\.(proposal_id|wallet_address|nonce))/i.test(
        error.message,
      )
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

export async function recordSignalVote(db: D1DatabaseLike, input: RecordSignalVoteInput) {
  const insertEvent = db
    .prepare(
      `INSERT INTO signal_vote_events (
        proposal_id, wallet_address, option_id, weight, has_sft, nonce, signature, signed_message, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      input.proposalId,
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
      `INSERT INTO signal_votes (
        proposal_id, wallet_address, option_id, weight, has_sft, nonce, signature, signed_message, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(proposal_id, wallet_address) DO UPDATE SET
        option_id = excluded.option_id,
        weight = excluded.weight,
        has_sft = excluded.has_sft,
        nonce = excluded.nonce,
        signature = excluded.signature,
        signed_message = excluded.signed_message,
        updated_at = excluded.updated_at`,
    )
    .bind(
      input.proposalId,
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

export async function listEffectiveSignalVotes(
  db: D1DatabaseLike,
  proposalId: string,
): Promise<EffectiveSignalVote[]> {
  const response = await db
    .prepare(
      `SELECT wallet_address, option_id, weight, has_sft
       FROM signal_votes
       WHERE proposal_id = ?`,
    )
    .bind(proposalId)
    .all<SignalVoteRow>();

  return (response.results ?? []).map((row) => ({
    walletAddress: row.wallet_address,
    optionId: row.option_id,
    weight: row.weight === 100 ? 100 : 1,
    hasSft: row.has_sft === 1,
  }));
}

function emptySignalOptionResult(): SignalOptionResult {
  return {
    rawVoteCount: 0,
    weightedVoteCount: 0,
    holderVoteCount: 0,
    publicVoteCount: 0,
  };
}

export function aggregateSignalVotes(votes: EffectiveSignalVote[]): SignalVoteResults {
  const results: SignalVoteResults = {
    byOption: {},
    totalRawVotes: 0,
    totalWeightedVotes: 0,
    totalHolderVotes: 0,
    totalPublicVotes: 0,
  };

  for (const vote of votes) {
    const optionResult = results.byOption[vote.optionId] ?? emptySignalOptionResult();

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

export async function getPollAdminState(
  db: D1DatabaseLike,
  pollId: string,
): Promise<PollAdminState | null> {
  const response = await db
    .prepare(
      `SELECT is_closed, closed_at, reopened_at, updated_by, updated_at
       FROM poll_admin_state
       WHERE poll_id = ?
       LIMIT 1`,
    )
    .bind(pollId)
    .all<PollAdminStateRow>();
  const row = response.results?.[0];

  if (!row) {
    return null;
  }

  return {
    closedAt: row.closed_at,
    isClosed: row.is_closed === 1,
    reopenedAt: row.reopened_at,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}

export async function setPollAdminState(db: D1DatabaseLike, input: SetPollAdminStateInput) {
  const isClosed = input.action === "close";
  const closedAt = isClosed ? input.now : null;
  const reopenedAt = isClosed ? null : input.now;

  await db
    .prepare(
      `INSERT INTO poll_admin_state (
        poll_id, is_closed, closed_at, reopened_at, updated_by, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(poll_id) DO UPDATE SET
        is_closed = excluded.is_closed,
        closed_at = excluded.closed_at,
        reopened_at = excluded.reopened_at,
        updated_by = excluded.updated_by,
        updated_at = excluded.updated_at`,
    )
    .bind(
      input.pollId,
      isClosed ? 1 : 0,
      closedAt,
      reopenedAt,
      input.walletAddress.toLowerCase(),
      input.now,
    )
    .run();
}
