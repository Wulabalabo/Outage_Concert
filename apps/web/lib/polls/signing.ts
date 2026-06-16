import {
  CHAPTER_2_POLL_ID,
  isPollOptionId,
  isProposalOptionId,
  isSignalProposalId,
  type PollOptionId,
} from "./config";

export const MAX_VOTE_MESSAGE_AGE_MS = 5 * 60_000;
export const VOTE_MESSAGE_CLOCK_SKEW_MS = 60_000;

export type VoteMessageInput = {
  pollId: string;
  optionId: PollOptionId;
  walletAddress: string;
  nonce: string;
  issuedAt: string;
  expiresAt: string;
};

export type VoteMessage = VoteMessageInput & {
  app: "Outage Chronicles";
  action: "chapter_vote";
  version: 1;
};

export type ProposalSignalVoteMessageInput = {
  proposalId: string;
  optionId: string;
  walletAddress: string;
  nonce: string;
  issuedAt: string;
  expiresAt: string;
};

export type ProposalSignalVoteMessage = ProposalSignalVoteMessageInput & {
  app: "Outage Chronicles";
  action: "proposal_signal_vote";
  version: 1;
};

export type PollAdminAction = "close" | "reopen";

export type PollAdminMessageInput = {
  action: PollAdminAction;
  pollId: string;
  walletAddress: string;
  nonce: string;
  issuedAt: string;
  expiresAt: string;
};

export type PollAdminMessage = PollAdminMessageInput & {
  app: "Outage Chronicles";
  version: 1;
};

export function createVoteMessage(input: VoteMessageInput) {
  return JSON.stringify({
    app: "Outage Chronicles",
    action: "chapter_vote",
    version: 1,
    pollId: input.pollId,
    optionId: input.optionId,
    walletAddress: input.walletAddress,
    nonce: input.nonce,
    issuedAt: input.issuedAt,
    expiresAt: input.expiresAt,
  } satisfies VoteMessage);
}

export function createProposalSignalVoteMessage(input: ProposalSignalVoteMessageInput) {
  return JSON.stringify({
    app: "Outage Chronicles",
    action: "proposal_signal_vote",
    version: 1,
    proposalId: input.proposalId,
    optionId: input.optionId,
    walletAddress: input.walletAddress,
    nonce: input.nonce,
    issuedAt: input.issuedAt,
    expiresAt: input.expiresAt,
  } satisfies ProposalSignalVoteMessage);
}

export function createPollAdminMessage(input: PollAdminMessageInput) {
  return JSON.stringify({
    app: "Outage Chronicles",
    action: input.action,
    version: 1,
    pollId: input.pollId,
    walletAddress: input.walletAddress,
    nonce: input.nonce,
    issuedAt: input.issuedAt,
    expiresAt: input.expiresAt,
  } satisfies PollAdminMessage);
}

export function parseVoteMessage(message: string, now = new Date()): VoteMessage {
  let parsed: unknown;

  try {
    parsed = JSON.parse(message);
  } catch {
    throw new Error("Vote message is not valid JSON.");
  }

  if (!parsed || typeof parsed !== "object") {
    throw new Error("Vote message is invalid.");
  }

  const value = parsed as Record<string, unknown>;

  if (
    value.app !== "Outage Chronicles" ||
    value.action !== "chapter_vote" ||
    value.version !== 1 ||
    value.pollId !== CHAPTER_2_POLL_ID ||
    !isPollOptionId(value.optionId) ||
    typeof value.walletAddress !== "string" ||
    typeof value.nonce !== "string" ||
    typeof value.issuedAt !== "string" ||
    typeof value.expiresAt !== "string"
  ) {
    throw new Error("Vote message fields are invalid.");
  }

  const issuedAt = new Date(value.issuedAt);
  const expiresAt = new Date(value.expiresAt);
  const nowMs = now.getTime();
  const issuedAtMs = issuedAt.getTime();
  const expiresAtMs = expiresAt.getTime();

  if (
    !Number.isFinite(issuedAtMs) ||
    !Number.isFinite(expiresAtMs) ||
    expiresAtMs <= issuedAtMs
  ) {
    throw new Error("Vote message timestamps are invalid.");
  }

  if (issuedAtMs - nowMs > VOTE_MESSAGE_CLOCK_SKEW_MS) {
    throw new Error("Vote signature issued in the future.");
  }

  if (nowMs - issuedAtMs > MAX_VOTE_MESSAGE_AGE_MS + VOTE_MESSAGE_CLOCK_SKEW_MS) {
    throw new Error("Vote signature is too old.");
  }

  if (expiresAtMs - issuedAtMs > MAX_VOTE_MESSAGE_AGE_MS) {
    throw new Error("Vote signature lifetime is too long.");
  }

  if (nowMs > expiresAtMs) {
    throw new Error("Vote signature expired.");
  }

  return value as VoteMessage;
}

function validateSignedMessageWindow(
  value: Record<string, unknown>,
  now: Date,
  invalidTimestampMessage: string,
) {
  const issuedAt = new Date(String(value.issuedAt));
  const expiresAt = new Date(String(value.expiresAt));
  const nowMs = now.getTime();
  const issuedAtMs = issuedAt.getTime();
  const expiresAtMs = expiresAt.getTime();

  if (
    !Number.isFinite(issuedAtMs) ||
    !Number.isFinite(expiresAtMs) ||
    expiresAtMs <= issuedAtMs
  ) {
    throw new Error(invalidTimestampMessage);
  }

  if (issuedAtMs - nowMs > VOTE_MESSAGE_CLOCK_SKEW_MS) {
    throw new Error("Vote signature issued in the future.");
  }

  if (nowMs - issuedAtMs > MAX_VOTE_MESSAGE_AGE_MS + VOTE_MESSAGE_CLOCK_SKEW_MS) {
    throw new Error("Vote signature is too old.");
  }

  if (expiresAtMs - issuedAtMs > MAX_VOTE_MESSAGE_AGE_MS) {
    throw new Error("Vote signature lifetime is too long.");
  }

  if (nowMs > expiresAtMs) {
    throw new Error("Vote signature expired.");
  }
}

export function parsePollAdminMessage(message: string, now = new Date()): PollAdminMessage {
  let parsed: unknown;

  try {
    parsed = JSON.parse(message);
  } catch {
    throw new Error("Poll admin message is not valid JSON.");
  }

  if (!parsed || typeof parsed !== "object") {
    throw new Error("Poll admin message is invalid.");
  }

  const value = parsed as Record<string, unknown>;

  if (
    value.app !== "Outage Chronicles" ||
    (value.action !== "close" && value.action !== "reopen") ||
    value.version !== 1 ||
    value.pollId !== CHAPTER_2_POLL_ID ||
    typeof value.walletAddress !== "string" ||
    typeof value.nonce !== "string" ||
    typeof value.issuedAt !== "string" ||
    typeof value.expiresAt !== "string"
  ) {
    throw new Error("Poll admin message fields are invalid.");
  }

  validateSignedMessageWindow(value, now, "Poll admin message timestamps are invalid.");

  return value as PollAdminMessage;
}

export function parseProposalSignalVoteMessage(
  message: string,
  now = new Date(),
): ProposalSignalVoteMessage {
  let parsed: unknown;

  try {
    parsed = JSON.parse(message);
  } catch {
    throw new Error("Proposal signal message is not valid JSON.");
  }

  if (!parsed || typeof parsed !== "object") {
    throw new Error("Proposal signal message is invalid.");
  }

  const value = parsed as Record<string, unknown>;

  if (
    value.app !== "Outage Chronicles" ||
    value.action !== "proposal_signal_vote" ||
    value.version !== 1 ||
    !isSignalProposalId(value.proposalId) ||
    !isProposalOptionId(String(value.proposalId), value.optionId) ||
    typeof value.walletAddress !== "string" ||
    typeof value.nonce !== "string" ||
    typeof value.issuedAt !== "string" ||
    typeof value.expiresAt !== "string"
  ) {
    throw new Error("Proposal signal message fields are invalid.");
  }

  validateSignedMessageWindow(value, now, "Proposal signal message timestamps are invalid.");

  return value as ProposalSignalVoteMessage;
}
