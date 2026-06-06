import { NextResponse } from "next/server";
import { CHAPTER_2_POLL_ID } from "@/lib/polls/config";
import { aggregateVotes } from "@/lib/polls/results";
import { getVotesDb } from "@/lib/server/d1";
import { getChapterVotePollWithAdminState } from "@/lib/server/poll-state";
import { listEffectiveVotes } from "@/lib/server/vote-store";

type PollRouteContext = {
  params: Promise<{ pollId: string }>;
};

export async function GET(_request: Request, context: PollRouteContext) {
  const { pollId } = await context.params;

  if (pollId !== CHAPTER_2_POLL_ID) {
    return NextResponse.json({ error: "Poll not found." }, { status: 404 });
  }

  const db = getVotesDb();
  const { adminState, poll } = await getChapterVotePollWithAdminState(db, pollId);
  const results = aggregateVotes(await listEffectiveVotes(db, pollId));

  return NextResponse.json({ adminState, poll, results });
}
