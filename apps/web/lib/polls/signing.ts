import { CHAPTER_2_POLL_ID, isPollOptionId, type PollOptionId } from "./config";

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

  const expiresAt = new Date(value.expiresAt);

  if (!Number.isFinite(expiresAt.getTime()) || now.getTime() > expiresAt.getTime()) {
    throw new Error("Vote signature expired.");
  }

  return value as VoteMessage;
}
