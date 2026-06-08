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
    title: "跪求流动性",
    joke: "开发者去春熙路裸奔，靠流量变现凑第一桶金，再去赌场试图翻倍。要是真活着回来，就给大家发币加池子。",
    signal: "发币、加池子、赌场回血计划。",
  },
  {
    id: "justin_bieber_concert",
    title: "请梁静茹唱《如果》",
    joke: "开发者先去借钱，再去写邮件，再去做梦。如果梁静茹真的愿意唱《如果》，那这个项目就算没救，也至少有了主题曲。",
    signal: "主题曲、情绪价值、如果式续命。",
  },
  {
    id: "airdrop_10000",
    title: "给船票持有者空投",
    joke: "开发者翻遍钱包、电脑和沙发缝，真有东西就空投给船票持有者；没有也别等愧疚，开发者不可能有一点点愧疚。",
    signal: "空投、船票权益、下一场混乱。",
  },
  {
    id: "emergency_control_room",
    title: "burn 掉 SFT，结束闹剧",
    joke: "把船票烧掉，给这场事故一个体面的退场方式。也可能不是结束，只是换一种更离谱的开始。",
    signal: "销毁、退场、解锁更离谱的新坑。",
  },
  {
    id: "burn_become_outage",
    title: "你是开发你说了算",
    joke: "民主投票太累了，不如把方向盘交还给开发者。反正真出事的时候，也是开发者先被骂。",
    signal: "开发者独裁、闭眼开车、出了事先挨骂。",
  },
];

export function getChapterVotePoll(now = new Date()): ChapterVotePoll {
  const closesAt =
    process.env.NEXT_PUBLIC_CHAPTER_2_POLL_CLOSES_AT || "2026-06-21T15:59:59.000Z";

  return {
    id: CHAPTER_2_POLL_ID,
    title: "第二章：脑洞投票",
    subtitle: "拥有船票的人，脑洞是其他人的 100 倍。",
    disclaimer: "投票结果只决定下一场荒诞实验怎么继续，不构成任何承诺。",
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
