import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHAPTER_2_POLL_ID } from "@/lib/polls/config";
import { fetchPollResults } from "@/lib/polls/client";
import type { PollResults } from "@/lib/polls/results";
import { VotePanel } from "./vote-panel";

const { mockPoll } = vi.hoisted(() => ({
  mockPoll: {
    id: "chapter-2-next-signal",
    title: "第二章：脑洞投票",
    subtitle: "拥有船票的人，脑洞是其他人的 100 倍。",
    disclaimer: "投票结果只决定下一场荒诞实验怎么继续，不构成任何承诺。",
    closesAt: "2026-06-21T15:59:59.000Z",
    isOpen: true,
    options: [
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
    mockPoll.closesAt = "2026-06-21T15:59:59.000Z";
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders the dashboard header and connected public signal overview", () => {
    render(<VotePanel {...defaultProps} accountAddress="0xpublic" />);

    expect(screen.getByText("第二章 / 脑洞投票")).toBeInTheDocument();
    expect(screen.getByTestId("signal-strength-badge")).toHaveTextContent("普通脑洞 1x");

    const metrics = screen.getByTestId("vote-dashboard-metrics");
    expect(within(metrics).getByText("脑洞权重")).toBeInTheDocument();
    expect(within(metrics).getByText("参与钱包")).toBeInTheDocument();
    expect(within(metrics).getByText("船票 / 普通")).toBeInTheDocument();

    const feed = screen.getByTestId("signal-feed");
    expect(within(feed).getByText("最后一票生效")).toBeInTheDocument();
    expect(within(feed).getByText("船票持有者")).toBeInTheDocument();
  });

  it("shows disconnected state and disables vote actions behind wallet connection", () => {
    render(<VotePanel {...defaultProps} />);

    expect(screen.getByTestId("signal-strength-badge")).toHaveTextContent("钱包未连接");
    for (const button of screen.getAllByRole("button", { name: /^连接钱包后投票:/ })) {
      expect(button).toBeDisabled();
    }
  });

  it("renders a live countdown to the configured close time", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-20T15:59:59.000Z"));

    render(<VotePanel {...defaultProps} accountAddress="0xpublic" />);

    const header = screen.getByTestId("vote-panel-header");
    const countdown = within(header).getByTestId("vote-countdown");
    expect(countdown).toHaveTextContent("01d 00h 00m 00s");
    expect(countdown).toHaveClass("lg:col-start-2", "lg:justify-self-center", "lg:text-[2rem]");
    expect(screen.queryByText("倒计时")).not.toBeInTheDocument();
    expect(within(screen.getByTestId("signal-feed")).queryByTestId("vote-countdown")).not.toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(1000);
    });

    expect(countdown).toHaveTextContent("23h 59m 59s");
  });

  it("shows connected public state with 1x signal actions", () => {
    render(<VotePanel {...defaultProps} accountAddress="0xpublic" />);

    expect(screen.getByTestId("signal-strength-badge")).toHaveTextContent("普通脑洞 1x");
    expect(
      screen.getByRole("button", {
        name: "投出 1 倍脑洞: 跪求流动性",
      }),
    ).toHaveTextContent("投 1x");
  });

  it("shows holder state with 100x amplifier actions", () => {
    render(<VotePanel {...defaultProps} accountAddress="0xholder" hasSft />);

    expect(screen.getByTestId("signal-strength-badge")).toHaveTextContent("船票脑洞 100x");
    expect(
      screen.getByRole("button", {
        name: "投出 100 倍脑洞: 请梁静茹唱《如果》",
      }),
    ).toHaveTextContent("投 100x");
  });

  it("shows closed state and labels all vote actions as closed", () => {
    mockPoll.isOpen = false;

    render(<VotePanel {...defaultProps} accountAddress="0xholder" hasSft />);

    expect(screen.getByTestId("signal-strength-badge")).toHaveTextContent("投票已关闭");
    for (const button of screen.getAllByRole("button", { name: /^投票已关闭:/ })) {
      expect(button).toBeDisabled();
    }
  });

  it("shows weighted totals, option result lines, and scaled signal bars", () => {
    render(<VotePanel {...defaultProps} accountAddress="0xholder" hasSft results={pollResults} />);

    expect(screen.getByText("102")).toBeInTheDocument();
    expect(screen.getByText("3 个钱包")).toBeInTheDocument();
    expect(screen.getByText("101 权重 / 2 票")).toBeInTheDocument();
    expect(screen.getByText("1 船票 / 1 普通")).toBeInTheDocument();
    expect(screen.getByTestId("signal-bar-beg_for_liquidity")).toHaveStyle({ width: "100%" });
    expect(screen.getByTestId("signal-bar-beg_for_liquidity")).toHaveClass("bg-[linear-gradient(90deg,#14d1ff,#237bff)]");
    expect(screen.getByTestId("signal-bar-justin_bieber_concert")).toHaveStyle({ width: "6%" });
  });

  it("marks the selected option article as current with the signal border", () => {
    render(<VotePanel {...defaultProps} accountAddress="0xholder" hasSft selectedOptionId="beg_for_liquidity" />);

    const selectedOption = screen.getByText("跪求流动性").closest("article");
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
    expect(within(metrics).getByText("脑洞权重")).toBeInTheDocument();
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
        name: "投出 100 倍脑洞: 跪求流动性",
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

    expect(screen.getByText("开发者投票控制")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "关闭投票" }));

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

    fireEvent.click(screen.getByRole("button", { name: "重新开票" }));

    expect(onAdminAction).toHaveBeenCalledWith("reopen");
  });

  it("does not render admin controls for public wallets", () => {
    render(<VotePanel {...defaultProps} accountAddress="0xpublic" />);

    expect(screen.queryByText("开发者投票控制")).not.toBeInTheDocument();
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
