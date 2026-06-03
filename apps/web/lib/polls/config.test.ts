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

    expect(poll.id).toBe(CHAPTER_2_POLL_ID);
    expect(poll.title).toBe("Chapter 2: Next Signal Vote");
    expect(poll.options.map((option) => option.id)).toEqual([
      "beg_for_liquidity",
      "justin_bieber_concert",
      "airdrop_10000",
      "emergency_control_room",
      "burn_become_outage",
    ]);
  });

  it("accepts only known option ids", () => {
    expect(isPollOptionId("burn_become_outage")).toBe(true);
    expect(isPollOptionId("ship_real_roadmap")).toBe(false);
  });

  it("marks the poll open before the configured close time", () => {
    const poll = getChapterVotePoll(new Date("2026-06-05T12:00:00.000Z"));

    expect(isPollOpen(poll, new Date("2026-06-06T12:00:00.000Z"))).toBe(true);
    expect(isPollOpen(poll, new Date("2026-06-09T00:00:00.000Z"))).toBe(false);
  });
});
