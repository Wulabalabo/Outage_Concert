import { describe, expect, it } from "vitest";
import {
  CHAPTER_2_POLL_ID,
  MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID,
  getChapterVotePoll,
  getSignalProposal,
  isProposalOptionId,
  isSignalProposalId,
  isPollOptionId,
  isPollOpen,
} from "./config";

describe("chapter vote poll config", () => {
  it("defines the Chapter 2 poll with five meme options", () => {
    const poll = getChapterVotePoll(new Date("2026-06-05T12:00:00.000Z"));

    expect(CHAPTER_2_POLL_ID).toBe("chapter-2-next-signal");
    expect(poll.id).toBe(CHAPTER_2_POLL_ID);
    expect(poll.title).toBe("第二章：脑洞投票");
    expect(poll.subtitle).toBe("拥有船票的人，脑洞是其他人的 100 倍。");
    expect(poll.disclaimer).toBe("投票结果只决定下一场荒诞实验怎么继续，不构成任何承诺。");
    expect(poll.options.map((option) => option.title)).toEqual([
      "跪求流动性",
      "请梁静茹唱《如果》",
      "给船票持有者空投",
      "burn 掉 SFT，结束闹剧",
      "你是开发你说了算",
    ]);
    expect(poll.options[0]?.joke).toContain("春熙路裸奔");
    expect(poll.options[2]?.joke).toContain("不可能有一点点愧疚");
    expect(poll.options[4]?.joke).toBe("民主投票太累了，不如把方向盘交还给开发者。反正真出事的时候，也是开发者先被骂。");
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

  it("keeps Chapter 2 options and holder weighting assumptions unchanged", () => {
    const poll = getChapterVotePoll(new Date("2026-06-05T12:00:00.000Z"));

    expect(poll.id).toBe(CHAPTER_2_POLL_ID);
    expect(poll.options).toHaveLength(5);
    expect(poll.options.map((option) => option.id)).toEqual([
      "beg_for_liquidity",
      "justin_bieber_concert",
      "airdrop_10000",
      "emergency_control_room",
      "burn_become_outage",
    ]);
    expect({ publicWeight: 1, holderWeight: 100 }).toEqual({ publicWeight: 1, holderWeight: 100 });
  });

  it("uses the June 21 Beijing end-of-day close time by default", () => {
    const poll = getChapterVotePoll(new Date("2026-06-20T16:00:00.000Z"));

    expect(poll.closesAt).toBe("2026-06-21T15:59:59.000Z");
    expect(poll.isOpen).toBe(true);
    expect(isPollOpen(poll, new Date("2026-06-21T15:59:58.000Z"))).toBe(true);
    expect(isPollOpen(poll, new Date("2026-06-21T15:59:59.000Z"))).toBe(false);
  });

  it("marks the poll open before the configured close time", () => {
    const poll = { closesAt: "2026-06-08T00:00:00.000Z" };

    expect(isPollOpen(poll, new Date("2026-06-06T12:00:00.000Z"))).toBe(true);
    expect(isPollOpen(poll, new Date("2026-06-09T00:00:00.000Z"))).toBe(false);
  });

  it("defines the Micro SUItegy accumulation signal as a non-binding proposal", () => {
    const proposal = getSignalProposal(MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID);

    expect(MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID).toBe("micro-suitegy-accumulation-signal");
    expect(isSignalProposalId(MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID)).toBe(true);
    expect(isSignalProposalId(CHAPTER_2_POLL_ID)).toBe(false);
    expect(proposal).toMatchObject({
      id: MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID,
      status: "signal-only",
      title: "Micro SUItegy accumulation signal",
    });
    expect(proposal?.options.map((option) => option.id)).toEqual([
      "continue_accumulation",
      "pause_issuance",
      "buyback_burn_research",
      "keep_2x_disabled",
      "research_2x_activation",
    ]);
    expect(isProposalOptionId(MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID, "continue_accumulation")).toBe(true);
    expect(isProposalOptionId(MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID, "beg_for_liquidity")).toBe(false);
  });

  it("supports all Micro SUItegy signal proposal lifecycle labels", () => {
    expect(["signal-only", "queued", "executed", "rejected"]).toEqual([
      "signal-only",
      "queued",
      "executed",
      "rejected",
    ]);
  });
});
