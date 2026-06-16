import { NextResponse } from "next/server";
import { CHAPTER_2_POLL_ID, getSignalProposal } from "@/lib/polls/config";
import { aggregateVotes } from "@/lib/polls/results";
import { getVotesDb } from "@/lib/server/d1";
import { getChapterVotePollWithAdminState } from "@/lib/server/poll-state";
import { aggregateSignalVotes, listEffectiveSignalVotes, listEffectiveVotes } from "@/lib/server/vote-store";

type PollRouteContext = {
  params: Promise<{ pollId: string }>;
};

export async function GET(_request: Request, context: PollRouteContext) {
  const { pollId } = await context.params;
  const proposal = getSignalProposal(pollId);

  if (pollId !== CHAPTER_2_POLL_ID && !proposal) {
    return NextResponse.json({ error: "Poll not found." }, { status: 404 });
  }

  const db = getVotesDb();

  if (proposal) {
    const results = aggregateSignalVotes(await listEffectiveSignalVotes(db, pollId));

    return NextResponse.json({ proposal, results });
  }

  const { adminState, poll } = await getChapterVotePollWithAdminState(db, pollId);
  const results = aggregateVotes(await listEffectiveVotes(db, pollId));

  return NextResponse.json({ adminState, poll, results });
}
