export const CHAPTER_2_POLL_ID = "chapter-2-next-signal";

export type PollOptionId =
  | "beg_for_liquidity"
  | "justin_bieber_concert"
  | "airdrop_10000"
  | "emergency_control_room"
  | "burn_become_outage";

export type PollOption = {
  id: PollOptionId;
  title: string;
  joke: string;
  signal: string;
};

export type ChapterVotePoll = {
  id: typeof CHAPTER_2_POLL_ID;
  title: string;
  subtitle: string;
  disclaimer: string;
  closesAt: string;
  isOpen: boolean;
  options: PollOption[];
};

export const CHAPTER_2_OPTIONS: PollOption[] = [
  {
    id: "beg_for_liquidity",
    title: "Beg for $100,000 Liquidity",
    joke: "The developer wears a damaged suit and sings outside a VC office until a pool appears.",
    signal: "Token, liquidity, and market narrative.",
  },
  {
    id: "justin_bieber_concert",
    title: "Invite Justin Bieber",
    joke: "If the budget fails, his on-chain shadow will perform a 404-minute acoustic set.",
    signal: "Concert, livestream, music, and content-event direction.",
  },
  {
    id: "airdrop_10000",
    title: "Airdrop $10,000 to Every Holder",
    joke: "The developer sells the keyboard, chair, and remaining dignity to thank holders.",
    signal: "Rewards, holder benefits, and future airdrop expectations.",
  },
  {
    id: "emergency_control_room",
    title: "Build the Emergency Control Room",
    joke: "Every holder receives red buttons, useless meters, and a professional incident dashboard.",
    signal: "Holder console and product utility.",
  },
  {
    id: "burn_become_outage",
    title: "Burn the SFT, Become the Outage",
    joke: "Destroy your SFT to receive something more dangerous, more useless, and probably more expensive-looking.",
    signal: "Burn-to-upgrade and scarce NFT progression.",
  },
];

export function getChapterVotePoll(now = new Date()): ChapterVotePoll {
  const closesAt =
    process.env.NEXT_PUBLIC_CHAPTER_2_POLL_CLOSES_AT || "2026-06-08T00:00:00.000Z";

  return {
    id: CHAPTER_2_POLL_ID,
    title: "Chapter 2: Next Signal Vote",
    subtitle: "Everyone can vote. Holders vote louder.",
    disclaimer: "The winning option guides the next experiment, not a financial promise.",
    closesAt,
    isOpen: isPollOpen({ closesAt }, now),
    options: CHAPTER_2_OPTIONS,
  };
}

export function isPollOptionId(value: unknown): value is PollOptionId {
  return typeof value === "string" && CHAPTER_2_OPTIONS.some((option) => option.id === value);
}

export function isPollOpen(poll: Pick<ChapterVotePoll, "closesAt">, now = new Date()) {
  const closeDate = new Date(poll.closesAt);

  return Number.isFinite(closeDate.getTime()) && now.getTime() < closeDate.getTime();
}
