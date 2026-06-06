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
    title: "为 100,000 美元流动性求援",
    joke: "开发者穿着破损西装，在 VC 办公室外唱到资金池出现。",
    signal: "代币、流动性和市场叙事。",
  },
  {
    id: "justin_bieber_concert",
    title: "邀请 Justin Bieber 开唱",
    joke: "如果预算失败，他的链上影子会演出 404 分钟不插电。",
    signal: "演唱会、直播、音乐和内容事件方向。",
  },
  {
    id: "airdrop_10000",
    title: "给每位持有者空投 10,000 美元",
    joke: "开发者卖掉键盘、椅子和最后一点尊严来感谢持有者。",
    signal: "奖励、持有者权益和未来空投预期。",
  },
  {
    id: "emergency_control_room",
    title: "建造应急控制室",
    joke: "每位持有者都会收到红色按钮、无用仪表和一套专业事故看板。",
    signal: "持有者控制台和产品效用。",
  },
  {
    id: "burn_become_outage",
    title: "燃烧 SFT，成为故障本身",
    joke: "销毁你的 SFT，获得更危险、更无用、看起来也许更昂贵的东西。",
    signal: "燃烧升级和稀缺 NFT 进阶。",
  },
];

export function getChapterVotePoll(now = new Date()): ChapterVotePoll {
  const closesAt =
    process.env.NEXT_PUBLIC_CHAPTER_2_POLL_CLOSES_AT || "2026-06-08T00:00:00.000Z";

  return {
    id: CHAPTER_2_POLL_ID,
    title: "第二章：下一次信号投票",
    subtitle: "所有人都可以投票，持有者的信号会被放大。",
    disclaimer: "胜出的选项会指导下一次实验，不构成任何财务承诺。",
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
