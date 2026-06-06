import type { ChapterVotePoll, PollOptionId } from "./config";
import type { PollResults } from "./results";
import type { PollAdminAction } from "./signing";

export type PollResultsResponse = {
  adminState?: unknown;
  poll: ChapterVotePoll;
  results: PollResults;
};

export async function fetchPollResults(pollId: string): Promise<PollResultsResponse> {
  const response = await fetch(`/api/polls/${pollId}`);

  if (!response.ok) {
    const errorBody = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(errorBody?.error ?? "Failed to load poll results.");
  }

  return response.json();
}

export async function submitSignedVote(input: {
  pollId: string;
  optionId: PollOptionId;
  message: string;
  signature: string;
}) {
  const response = await fetch(`/api/polls/${input.pollId}/vote`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      message: input.message,
      signature: input.signature,
    }),
  });

  if (!response.ok) {
    const errorBody = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(errorBody?.error ?? "Failed to submit vote.");
  }

  return response.json();
}

export async function submitSignedPollAdminAction(input: {
  action: PollAdminAction;
  pollId: string;
  message: string;
  signature: string;
}) {
  const response = await fetch(`/api/polls/${input.pollId}/admin`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      action: input.action,
      message: input.message,
      signature: input.signature,
    }),
  });

  if (!response.ok) {
    const errorBody = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(errorBody?.error ?? "Failed to update poll admin state.");
  }

  return response.json();
}
