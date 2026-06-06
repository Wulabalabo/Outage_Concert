import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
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
        joke: "The developer sings outside a VC office until a pool appears.",
        signal: "Token, liquidity, and market narrative.",
      },
      {
        id: "justin_bieber_concert",
        title: "Invite Justin Bieber",
        joke: "If the budget fails, his on-chain shadow performs a 404-minute set.",
        signal: "Concert, livestream, music, and content-event direction.",
      },
    ],
  },
}));

vi.mock("@/lib/polls/config", () => ({
  CHAPTER_2_POLL_ID: mockPoll.id,
  getChapterVotePoll: () => mockPoll,
}));

const pollResults: PollResults = {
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
};

const defaultProps = {
  hasSft: false,
  isSubmitting: false,
  onVote: vi.fn(),
  selectedOptionId: null,
};

describe("VotePanel", () => {
  beforeEach(() => {
    mockPoll.isOpen = true;
  });

  it("renders the dashboard header and connected public signal overview", () => {
    render(<VotePanel {...defaultProps} accountAddress="0xpublic" />);

    expect(screen.getByText("Chapter 02 / Signal Vote")).toBeInTheDocument();
    expect(screen.getByTestId("signal-strength-badge")).toHaveTextContent("1x Public Signal");

    const metrics = screen.getByTestId("vote-dashboard-metrics");
    expect(within(metrics).getByText("Weighted Signal")).toBeInTheDocument();
    expect(within(metrics).getByText("Raw Wallets")).toBeInTheDocument();
    expect(within(metrics).getByText("Holder / Public")).toBeInTheDocument();

    const feed = screen.getByTestId("signal-feed");
    expect(within(feed).getByText("Latest Vote Wins")).toBeInTheDocument();
    expect(within(feed).getByText("SFT Holder")).toBeInTheDocument();
  });

  it("shows disconnected state and disables vote actions behind wallet connection", () => {
    render(<VotePanel {...defaultProps} />);

    expect(screen.getByTestId("signal-strength-badge")).toHaveTextContent("Wallet Disconnected");
    for (const button of screen.getAllByRole("button", { name: /^Connect wallet to vote:/ })) {
      expect(button).toBeDisabled();
    }
  });

  it("shows connected public state with 1x signal actions", () => {
    render(<VotePanel {...defaultProps} accountAddress="0xpublic" />);

    expect(screen.getByTestId("signal-strength-badge")).toHaveTextContent("1x Public Signal");
    expect(
      screen.getByRole("button", {
        name: "Transmit 1x signal: Beg for $100,000 Liquidity",
      }),
    ).toHaveTextContent("Transmit 1x");
  });

  it("shows holder state with 100x amplifier actions", () => {
    render(<VotePanel {...defaultProps} accountAddress="0xholder" hasSft />);

    expect(screen.getByTestId("signal-strength-badge")).toHaveTextContent("100x Holder Amplifier");
    expect(
      screen.getByRole("button", {
        name: "Transmit 100x signal: Invite Justin Bieber",
      }),
    ).toHaveTextContent("Transmit 100x");
  });

  it("shows closed state and labels all vote actions as closed", () => {
    mockPoll.isOpen = false;

    render(<VotePanel {...defaultProps} accountAddress="0xholder" hasSft />);

    expect(screen.getByTestId("signal-strength-badge")).toHaveTextContent("Poll Closed");
    for (const button of screen.getAllByRole("button", { name: /^Poll closed:/ })) {
      expect(button).toBeDisabled();
    }
  });

  it("shows weighted totals, option result lines, and scaled signal bars", () => {
    render(<VotePanel {...defaultProps} accountAddress="0xholder" hasSft results={pollResults} />);

    expect(screen.getByText("102")).toBeInTheDocument();
    expect(screen.getByText("3 wallets")).toBeInTheDocument();
    expect(screen.getByText("101 weighted / 2 raw")).toBeInTheDocument();
    expect(screen.getByText("1 holder / 1 public")).toBeInTheDocument();
    expect(screen.getByTestId("signal-bar-beg_for_liquidity")).toHaveStyle({ width: "100%" });
    expect(screen.getByTestId("signal-bar-beg_for_liquidity")).toHaveClass("bg-[linear-gradient(90deg,#14d1ff,#237bff)]");
    expect(screen.getByTestId("signal-bar-justin_bieber_concert")).toHaveStyle({ width: "6%" });
  });

  it("marks the selected option article as current with the signal border", () => {
    render(<VotePanel {...defaultProps} accountAddress="0xholder" hasSft selectedOptionId="beg_for_liquidity" />);

    const selectedOption = screen.getByText("Beg for $100,000 Liquidity").closest("article");
    expect(selectedOption).toHaveAttribute("aria-current", "true");
    expect(selectedOption).toHaveClass("border-[#14d1ff]");
  });

  it("renders dashboard-local poll errors as alerts", () => {
    render(<VotePanel {...defaultProps} errorMessage="Poll service offline." />);

    expect(screen.getByRole("alert")).toHaveTextContent("Poll service offline.");
  });

  it("preserves the metrics area with placeholders while results load", () => {
    render(<VotePanel {...defaultProps} accountAddress="0xpublic" isLoadingResults />);

    const metrics = screen.getByTestId("vote-dashboard-metrics");
    expect(within(metrics).getByText("Weighted Signal")).toBeInTheDocument();
    expect(within(metrics).getAllByText("-")).toHaveLength(3);
  });

  it("keeps vote options readable across dashboard breakpoints", () => {
    render(<VotePanel {...defaultProps} accountAddress="0xholder" hasSft />);

    expect(screen.getByTestId("vote-options-grid")).toHaveClass("lg:grid-cols-3", "xl:grid-cols-5");
  });

  it("uses a more transparent glass panel so the vote animation remains visible", () => {
    render(<VotePanel {...defaultProps} accountAddress="0xholder" hasSft />);

    expect(screen.getByTestId("vote-panel-shell")).toHaveClass(
      "bg-[linear-gradient(135deg,rgba(5,9,18,0.78),rgba(9,23,37,0.66)_52%,rgba(7,12,24,0.78))]",
      "backdrop-blur-xl",
    );
  });

  it("uses a compact desktop frame for one-screen vote scanning", () => {
    render(<VotePanel {...defaultProps} accountAddress="0xholder" hasSft />);

    expect(screen.getByTestId("vote-panel-frame")).toHaveClass("py-3", "lg:py-4");
    expect(screen.getByTestId("vote-panel-shell")).toHaveClass("lg:p-4");
    expect(screen.getByTestId("signal-feed")).toHaveClass("lg:col-span-2", "xl:col-span-2");
    expect(screen.getAllByTestId("vote-option-card")[0]).toHaveClass("min-h-[16rem]", "p-3");
  });

  it("uses visible focus rings on vote action buttons", () => {
    render(<VotePanel {...defaultProps} accountAddress="0xholder" hasSft />);

    expect(
      screen.getByRole("button", {
        name: "Transmit 100x signal: Beg for $100,000 Liquidity",
      }),
    ).toHaveClass("focus-visible:ring-2", "focus-visible:ring-[#14d1ff]");
  });

  it("renders admin controls for closing an open poll", () => {
    const onAdminAction = vi.fn();

    render(
      <VotePanel
        {...defaultProps}
        accountAddress="0xadmin"
        isAdmin
        onAdminAction={onAdminAction}
      />,
    );

    expect(screen.getByText("Admin Vote Control")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close Vote" }));

    expect(onAdminAction).toHaveBeenCalledWith("close");
  });

  it("renders admin controls for reopening an admin-closed poll", () => {
    const onAdminAction = vi.fn();

    render(
      <VotePanel
        {...defaultProps}
        accountAddress="0xadmin"
        canReopenPoll
        isAdmin
        onAdminAction={onAdminAction}
        pollIsOpen={false}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Reopen Vote" }));

    expect(onAdminAction).toHaveBeenCalledWith("reopen");
  });

  it("does not render admin controls for public wallets", () => {
    render(<VotePanel {...defaultProps} accountAddress="0xpublic" />);

    expect(screen.queryByText("Admin Vote Control")).not.toBeInTheDocument();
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
