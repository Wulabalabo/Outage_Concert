import { describe, expect, it } from "vitest";
import {
  CHAPTER_2_POLL_ID,
  getChapterVotePoll,
  isPollOptionId,
  isPollOpen,
} from "./config";

describe("chapter vote poll config", () => {
  it("defines the Chapter 2 poll with five meme options", () => {
    const poll = getChapterVotePoll(new Date("2026-06-05T12:00:00.000Z"));

    expect(CHAPTER_2_POLL_ID).toBe("chapter-2-next-signal");
    expect(poll.id).toBe(CHAPTER_2_POLL_ID);
    expect(poll.title).toBe("第二章：下一次信号投票");
    expect(poll.subtitle).toBe("所有人都可以投票，持有者的信号会被放大。");
    expect(poll.disclaimer).toBe("胜出的选项会指导下一次实验，不构成任何财务承诺。");
    expect(poll.options[0]?.title).toBe("为 100,000 美元流动性求援");
    expect(poll.options.map((option) => option.id)).toEqual([
      "beg_for_liquidity",
      "justin_bieber_concert",
      "airdrop_10000",
      "emergency_control_room",
      "burn_become_outage",
    ]);
  });

  it("accepts only known option ids", () => {
    expect(isPollOptionId("beg_for_liquidity")).toBe(true);
    expect(isPollOptionId("justin_bieber_concert")).toBe(true);
    expect(isPollOptionId("airdrop_10000")).toBe(true);
    expect(isPollOptionId("emergency_control_room")).toBe(true);
    expect(isPollOptionId("burn_become_outage")).toBe(true);
    expect(isPollOptionId("ship_real_roadmap")).toBe(false);
  });

  it("marks the poll open before the configured close time", () => {
    const poll = { closesAt: "2026-06-08T00:00:00.000Z" };

    expect(isPollOpen(poll, new Date("2026-06-06T12:00:00.000Z"))).toBe(true);
    expect(isPollOpen(poll, new Date("2026-06-09T00:00:00.000Z"))).toBe(false);
  });
});
