import { getChapterVotePoll, isPollOpen } from "@/lib/polls/config";
import type { D1DatabaseLike, PollAdminState } from "./vote-store";
import { getPollAdminState } from "./vote-store";

export async function getChapterVotePollWithAdminState(
  db: D1DatabaseLike,
  pollId: string,
  now = new Date(),
): Promise<{ adminState: PollAdminState | null; poll: ReturnType<typeof getChapterVotePoll> }> {
  const poll = getChapterVotePoll(now);
  const adminState = await getPollAdminState(db, pollId);
  const staticOpen = isPollOpen(poll, now);

  return {
    adminState,
    poll: {
      ...poll,
      isOpen: staticOpen && !adminState?.isClosed,
    },
  };
}
