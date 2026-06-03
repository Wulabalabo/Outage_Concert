import type { PollOptionId } from "./config";
import type { PollResults } from "./results";

export type PollResultsResponse = {
  poll: unknown;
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
