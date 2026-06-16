import { describe, expect, it, vi } from "vitest";
import { CHAPTER_2_POLL_ID, MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID } from "@/lib/polls/config";
import { GET } from "./route";

const mocks = vi.hoisted(() => ({
  getVotesDb: vi.fn(() => ({ db: true })),
  getChapterVotePollWithAdminState: vi.fn().mockResolvedValue({
    adminState: null,
    poll: {
      id: "chapter-2-next-signal",
      title: "Chapter 2",
      subtitle: "subtitle",
      disclaimer: "disclaimer",
      closesAt: "2026-06-21T15:59:59.000Z",
      isOpen: true,
      options: [],
    },
  }),
  listEffectiveVotes: vi.fn().mockResolvedValue([
    {
      optionId: "emergency_control_room",
      walletAddress: "0xabc",
      weight: 100,
      hasSft: true,
    },
  ]),
  listEffectiveSignalVotes: vi.fn().mockResolvedValue([
    {
      optionId: "continue_accumulation",
      walletAddress: "0xabc",
      weight: 100,
      hasSft: true,
    },
    {
      optionId: "pause_issuance",
      walletAddress: "0xdef",
      weight: 1,
      hasSft: false,
    },
  ]),
}));

vi.mock("@/lib/server/d1", () => ({
  getVotesDb: mocks.getVotesDb,
}));

vi.mock("@/lib/server/poll-state", () => ({
  getChapterVotePollWithAdminState: mocks.getChapterVotePollWithAdminState,
}));

vi.mock("@/lib/server/vote-store", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/server/vote-store")>();

  return {
    ...actual,
    listEffectiveSignalVotes: mocks.listEffectiveSignalVotes,
    listEffectiveVotes: mocks.listEffectiveVotes,
  };
});

function createContext(pollId: string) {
  return {
    params: Promise.resolve({ pollId }),
  };
}

describe("GET /api/polls/[pollId]", () => {
  it("keeps Chapter 2 poll behavior", async () => {
    const response = await GET(new Request(`https://example.test/api/polls/${CHAPTER_2_POLL_ID}`), createContext(CHAPTER_2_POLL_ID));
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.poll.id).toBe(CHAPTER_2_POLL_ID);
    expect(json.results).toMatchObject({
      totalRawVotes: 1,
      totalWeightedVotes: 100,
      totalHolderVotes: 1,
      totalPublicVotes: 0,
    });
    expect(mocks.getChapterVotePollWithAdminState).toHaveBeenCalledWith({ db: true }, CHAPTER_2_POLL_ID);
    expect(mocks.listEffectiveVotes).toHaveBeenCalledWith({ db: true }, CHAPTER_2_POLL_ID);
  });

  it("returns configured Micro SUItegy signal proposal state and aggregates", async () => {
    const response = await GET(
      new Request(`https://example.test/api/polls/${MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID}`),
      createContext(MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID),
    );
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.proposal).toMatchObject({
      id: MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID,
      status: "signal-only",
      title: "Micro SUItegy accumulation signal",
    });
    expect(json.proposal.options.map((option: { id: string }) => option.id)).toEqual([
      "continue_accumulation",
      "pause_issuance",
      "buyback_burn_research",
      "keep_2x_disabled",
      "research_2x_activation",
    ]);
    expect(json.results).toEqual({
      byOption: {
        continue_accumulation: {
          holderVoteCount: 1,
          publicVoteCount: 0,
          rawVoteCount: 1,
          weightedVoteCount: 100,
        },
        pause_issuance: {
          holderVoteCount: 0,
          publicVoteCount: 1,
          rawVoteCount: 1,
          weightedVoteCount: 1,
        },
      },
      totalHolderVotes: 1,
      totalPublicVotes: 1,
      totalRawVotes: 2,
      totalWeightedVotes: 101,
    });
    expect(mocks.listEffectiveSignalVotes).toHaveBeenCalledWith({ db: true }, MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID);
    expect(mocks.getChapterVotePollWithAdminState).not.toHaveBeenCalledWith(
      { db: true },
      MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID,
    );
  });

  it("returns 404 for unknown ids", async () => {
    const response = await GET(new Request("https://example.test/api/polls/unknown"), createContext("unknown"));

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ error: "Poll not found." });
  });
});
