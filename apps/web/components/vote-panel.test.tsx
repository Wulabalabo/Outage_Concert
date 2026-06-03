import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHAPTER_2_POLL_ID } from "@/lib/polls/config";
import { fetchPollResults } from "@/lib/polls/client";
import type { PollResults } from "@/lib/polls/results";
import { VotePanel } from "./vote-panel";

const { mockPoll } = vi.hoisted(() => ({
  mockPoll: {
    id: "chapter-2-next-signal",
    title: "Chapter 2: Next Signal Vote",
    subtitle: "Everyone can vote. Holders vote louder.",
    disclaimer: "The winning option guides the next experiment, not a financial promise.",
    closesAt: "2026-06-08T00:00:00.000Z",
    isOpen: true,
    options: [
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
    ],
  },
}));

vi.mock("@/lib/polls/config", () => ({
  CHAPTER_2_POLL_ID: mockPoll.id,
  getChapterVotePoll: () => mockPoll,
}));

describe("VotePanel", () => {
  beforeEach(() => {
    mockPoll.isOpen = true;
  });

  it("shows public 1x voting power when the wallet has no SFT", () => {
    render(
      <VotePanel
        accountAddress="0xpublic"
        hasSft={false}
        isSubmitting={false}
        onVote={vi.fn()}
        selectedOptionId={null}
      />,
    );

    expect(screen.getByText("Signal Strength: 1x Civilian Noise")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Cast 1x Signal: Beg for $100,000 Liquidity" }),
    ).toHaveTextContent("Cast 1x");
  });

  it("shows holder 100x amplifier when the wallet owns an SFT", () => {
    render(
      <VotePanel
        accountAddress="0xholder"
        hasSft
        isSubmitting={false}
        onVote={vi.fn()}
        selectedOptionId={null}
      />,
    );

    expect(screen.getByText("Signal Strength: 100x Holder Amplifier Active")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Cast 100x Holder Signal: Invite Justin Bieber" }),
    ).toHaveTextContent("Cast 100x");
  });

  it("shows closed state instead of cast labels when the poll is closed", () => {
    mockPoll.isOpen = false;

    render(
      <VotePanel
        accountAddress="0xholder"
        hasSft
        isSubmitting={false}
        onVote={vi.fn()}
        selectedOptionId={null}
      />,
    );

    expect(screen.getAllByText("Poll Closed").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /Poll Closed:/i })).toHaveLength(mockPoll.options.length);
    expect(screen.getAllByRole("button", { name: /Poll Closed:/i })[0]).toHaveTextContent("Poll Closed");
  });

  it("shows weighted and raw vote results for each option", () => {
    const ResultVotePanel = VotePanel as React.ComponentType<
      React.ComponentProps<typeof VotePanel> & { isLoadingResults: boolean; results: PollResults }
    >;

    render(
      <ResultVotePanel
        accountAddress="0xholder"
        hasSft
        isLoadingResults={false}
        isSubmitting={false}
        onVote={vi.fn()}
        results={{
          byOption: {
            beg_for_liquidity: {
              rawVoteCount: 2,
              weightedVoteCount: 101,
              holderVoteCount: 1,
              publicVoteCount: 1,
            },
            justin_bieber_concert: {
              rawVoteCount: 1,
              weightedVoteCount: 1,
              holderVoteCount: 0,
              publicVoteCount: 1,
            },
          },
          totalHolderVotes: 1,
          totalPublicVotes: 2,
          totalRawVotes: 3,
          totalWeightedVotes: 102,
        }}
        selectedOptionId={null}
      />,
    );

    expect(screen.getByText("Weighted Signal")).toBeInTheDocument();
    expect(screen.getByText("102")).toBeInTheDocument();
    expect(screen.getByText("3 wallets")).toBeInTheDocument();
    expect(screen.getByText("101 weighted / 2 raw")).toBeInTheDocument();
    expect(screen.getByText("1 holder / 1 public")).toBeInTheDocument();
  });
});

describe("fetchPollResults", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uses the API error message when loading poll results fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: vi.fn().mockResolvedValue({ error: "Poll service offline." }),
      }),
    );

    await expect(fetchPollResults(CHAPTER_2_POLL_ID)).rejects.toThrow("Poll service offline.");
  });

  it("falls back to the generic load error when the response has no JSON error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: vi.fn().mockRejectedValue(new Error("not json")),
      }),
    );

    await expect(fetchPollResults(CHAPTER_2_POLL_ID)).rejects.toThrow("Failed to load poll results.");
  });
});
