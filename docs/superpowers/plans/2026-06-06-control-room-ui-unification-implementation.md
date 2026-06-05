# Control Room UI Unification Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the Chapter 2 vote page and Chapter Map into a unified Incident Control Room interface using the approved Dashboard First layout.

**Architecture:** Keep the current React component boundaries and redesign `VotePanel` and `ChapterMap` in place. Use small CSS utilities in `app/globals.css` for live status lights and signal-bar animation, and make minimal `DappExperience` changes to pass errors into the vote dashboard and clean Chapter 2 navigation copy.

**Tech Stack:** Next.js App Router, React, TypeScript, Tailwind CSS, lucide-react, Vitest, Testing Library.

---

## File Structure

- Modify `apps/web/app/globals.css`: add control-room pulse and signal-fill keyframes plus reusable CSS classes.
- Modify `apps/web/app/globals.test.ts`: assert the new global control-room animation classes exist and respect reduced motion through the existing reduced-motion rule.
- Modify `apps/web/components/vote-panel.tsx`: replace the card grid with the Dashboard First signal console, clean mojibake, add optional `errorMessage`, and keep poll behavior unchanged.
- Modify `apps/web/components/vote-panel.test.tsx`: replace mojibake expectations with English dashboard expectations and preserve `fetchPollResults` API tests.
- Modify `apps/web/components/chapter-map.tsx`: redesign the three chapter entries as control-console modules with status lights and clean copy.
- Modify `apps/web/components/chapter-map.test.tsx`: update expectations for control-console layout, live/locked/completed states, and clean copy.
- Modify `apps/web/components/dapp-experience.tsx`: clean Chapter 2 header/back-button copy and pass vote errors into `VotePanel`.
- Modify `apps/web/components/dapp-experience.test.tsx`: update Chapter 2 navigation expectations from mojibake to English copy.

Do not introduce a new design-system abstraction. If duplication appears, use local constants inside the touched component files.

## Task 1: Add Control-Room Motion CSS

**Files:**
- Modify: `apps/web/app/globals.css`
- Modify: `apps/web/app/globals.test.ts`

- [ ] **Step 1: Add failing CSS tests**

Append this `describe` block to `apps/web/app/globals.test.ts`:

```ts
describe("global control room motion CSS", () => {
  it("defines reusable live status and signal fill classes", () => {
    expect(getRuleBody(".control-room-status-light")).toMatch(/border-radius:\s*999px/);
    expect(getRuleBody(".control-room-status-light[data-state=\"live\"]")).toMatch(
      /animation:\s*control-room-pulse/,
    );
    expect(getRuleBody(".control-room-signal-fill")).toMatch(/animation:\s*control-room-signal-fill/);
  });
});
```

- [ ] **Step 2: Run the CSS test to verify it fails**

Run:

```bash
bun --cwd apps/web test app/globals.test.ts
```

Expected: FAIL because `.control-room-status-light` and `.control-room-signal-fill` are not defined.

- [ ] **Step 3: Add control-room CSS utilities**

Insert this block in `apps/web/app/globals.css` after the existing `@keyframes lyric-slide-left` block and before the `@media (prefers-reduced-motion: reduce)` block:

```css
@keyframes control-room-pulse {
  0%,
  100% {
    opacity: 0.56;
    transform: scale(0.92);
    box-shadow: 0 0 0 rgba(20, 209, 255, 0);
  }

  50% {
    opacity: 1;
    transform: scale(1);
    box-shadow: 0 0 18px rgba(20, 209, 255, 0.76);
  }
}

@keyframes control-room-signal-fill {
  from {
    transform: scaleX(0);
  }

  to {
    transform: scaleX(1);
  }
}

.control-room-status-light {
  display: inline-block;
  height: 0.5rem;
  width: 0.5rem;
  border-radius: 999px;
  background: #667085;
  box-shadow: none;
}

.control-room-status-light[data-state="live"] {
  background: #14d1ff;
  animation: control-room-pulse 2.4s ease-in-out infinite;
}

.control-room-status-light[data-state="complete"] {
  background: #74ffcf;
  box-shadow: 0 0 14px rgba(116, 255, 207, 0.46);
}

.control-room-status-light[data-state="locked"] {
  background: #687083;
}

.control-room-signal-fill {
  transform-origin: left center;
  animation: control-room-signal-fill 700ms ease-out both;
}
```

- [ ] **Step 4: Run the CSS test to verify it passes**

Run:

```bash
bun --cwd apps/web test app/globals.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/app/globals.css apps/web/app/globals.test.ts
git commit -m "style: add control room motion primitives"
```

## Task 2: Redesign VotePanel Tests Around Dashboard First

**Files:**
- Modify: `apps/web/components/vote-panel.test.tsx`

- [ ] **Step 1: Replace the mocked poll copy with clean English**

In `apps/web/components/vote-panel.test.tsx`, update the `mockPoll` object to:

```ts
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
```

- [ ] **Step 2: Replace mojibake dashboard tests**

Replace the `describe("VotePanel", ...)` block with these tests. Keep the existing `describe("fetchPollResults", ...)` block unchanged after it.

```tsx
describe("VotePanel", () => {
  beforeEach(() => {
    mockPoll.isOpen = true;
  });

  it("renders the dashboard header, signal feed, and metric row", () => {
    render(
      <VotePanel
        accountAddress="0xpublic"
        hasSft={false}
        isSubmitting={false}
        onVote={vi.fn()}
        selectedOptionId={null}
      />,
    );

    expect(screen.getByText("Chapter 02 / Signal Vote")).toBeInTheDocument();
    expect(screen.getByTestId("signal-strength-badge")).toHaveTextContent("1x Public Signal");
    expect(screen.getByTestId("vote-dashboard-metrics")).toHaveTextContent("Weighted Signal");
    expect(screen.getByTestId("vote-dashboard-metrics")).toHaveTextContent("Raw Wallets");
    expect(screen.getByTestId("vote-dashboard-metrics")).toHaveTextContent("Holder / Public");
    expect(screen.getByTestId("signal-feed")).toHaveTextContent("Latest Vote Wins");
    expect(screen.getByTestId("signal-feed")).toHaveTextContent("SFT Holder");
  });

  it("shows disconnected, public, holder, and closed signal states", () => {
    const { rerender } = render(
      <VotePanel hasSft={false} isSubmitting={false} onVote={vi.fn()} selectedOptionId={null} />,
    );

    expect(screen.getByTestId("signal-strength-badge")).toHaveTextContent("Wallet Disconnected");
    expect(screen.getAllByRole("button", { name: /Connect wallet to vote:/i })[0]).toBeDisabled();

    rerender(
      <VotePanel
        accountAddress="0xpublic"
        hasSft={false}
        isSubmitting={false}
        onVote={vi.fn()}
        selectedOptionId={null}
      />,
    );
    expect(screen.getByTestId("signal-strength-badge")).toHaveTextContent("1x Public Signal");
    expect(screen.getByRole("button", { name: /Transmit 1x signal: Beg for \$100,000 Liquidity/i })).toHaveTextContent(
      "Transmit 1x",
    );

    rerender(
      <VotePanel accountAddress="0xholder" hasSft isSubmitting={false} onVote={vi.fn()} selectedOptionId={null} />,
    );
    expect(screen.getByTestId("signal-strength-badge")).toHaveTextContent("100x Holder Amplifier");
    expect(screen.getByRole("button", { name: /Transmit 100x signal: Invite Justin Bieber/i })).toHaveTextContent(
      "Transmit 100x",
    );

    mockPoll.isOpen = false;
    rerender(
      <VotePanel accountAddress="0xholder" hasSft isSubmitting={false} onVote={vi.fn()} selectedOptionId={null} />,
    );
    expect(screen.getByTestId("signal-strength-badge")).toHaveTextContent("Poll Closed");
    expect(screen.getAllByRole("button", { name: /Poll closed:/i })).toHaveLength(mockPoll.options.length);
  });

  it("shows weighted totals and per-option signal bars without layout churn", () => {
    render(
      <VotePanel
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
        selectedOptionId="beg_for_liquidity"
      />,
    );

    expect(screen.getByText("102")).toBeInTheDocument();
    expect(screen.getByText("3 wallets")).toBeInTheDocument();
    expect(screen.getByText("101 weighted / 2 raw")).toBeInTheDocument();
    expect(screen.getByText("1 holder / 1 public")).toBeInTheDocument();
    expect(screen.getByTestId("signal-bar-beg_for_liquidity")).toHaveStyle({ width: "100%" });
    expect(screen.getByTestId("signal-bar-justin_bieber_concert")).toHaveStyle({ width: "6%" });
    expect(screen.getByRole("article", { current: "true" })).toHaveClass("border-[#14d1ff]");
  });

  it("renders loading placeholders and dashboard-local errors", () => {
    render(
      <VotePanel
        accountAddress="0xholder"
        errorMessage="Poll service offline."
        hasSft
        isLoadingResults
        isSubmitting={false}
        onVote={vi.fn()}
        selectedOptionId={null}
      />,
    );

    expect(screen.getByTestId("vote-dashboard-metrics")).toHaveTextContent("-");
    expect(screen.getByRole("alert")).toHaveTextContent("Poll service offline.");
  });

  it("keeps vote actions keyboard-visible and responsive", () => {
    render(
      <VotePanel accountAddress="0xholder" hasSft isSubmitting={false} onVote={vi.fn()} selectedOptionId={null} />,
    );

    expect(screen.getByTestId("vote-options-grid")).toHaveClass("lg:grid-cols-2", "xl:grid-cols-3");
    expect(screen.getByRole("button", { name: /Transmit 100x signal: Beg for \$100,000 Liquidity/i })).toHaveClass(
      "focus-visible:ring-2",
      "focus-visible:ring-[#14d1ff]",
    );
  });
});
```

- [ ] **Step 3: Run the VotePanel tests to verify they fail**

Run:

```bash
bun --cwd apps/web test components/vote-panel.test.tsx
```

Expected: FAIL because `VotePanel` does not yet render `signal-strength-badge`, `vote-dashboard-metrics`, `signal-feed`, clean English button labels, or `errorMessage`.

- [ ] **Step 4: Commit the failing test update**

Commit the red tests only if the team convention allows red commits. If not, defer this commit until Task 3 passes. Preferred command after Task 3:

```bash
git add apps/web/components/vote-panel.test.tsx apps/web/components/vote-panel.tsx
git commit -m "feat: redesign vote panel as signal dashboard"
```

## Task 3: Implement VotePanel Dashboard First

**Files:**
- Modify: `apps/web/components/vote-panel.tsx`

- [ ] **Step 1: Update props and helpers**

In `apps/web/components/vote-panel.tsx`, add `errorMessage?: string` to `VotePanelProps` and add these helpers above the component:

```ts
type SignalState = {
  actionLabel: string;
  badgeLabel: string;
  buttonLabel: string;
  disabledReason?: string;
};

function formatCount(value: number | undefined, suffix = "") {
  const safeValue = value ?? 0;
  return `${safeValue.toLocaleString()}${suffix}`;
}

function getSignalState({
  accountAddress,
  hasSft,
  isOpen,
}: {
  accountAddress?: string;
  hasSft: boolean;
  isOpen: boolean;
}): SignalState {
  if (!isOpen) {
    return {
      actionLabel: "Poll closed",
      badgeLabel: "Poll Closed",
      buttonLabel: "Poll Closed",
      disabledReason: "Poll closed",
    };
  }

  if (!accountAddress) {
    return {
      actionLabel: "Connect wallet to vote",
      badgeLabel: "Wallet Disconnected",
      buttonLabel: "Connect Wallet",
      disabledReason: "Connect wallet to vote",
    };
  }

  if (hasSft) {
    return {
      actionLabel: "Transmit 100x signal",
      badgeLabel: "100x Holder Amplifier",
      buttonLabel: "Transmit 100x",
    };
  }

  return {
    actionLabel: "Transmit 1x signal",
    badgeLabel: "1x Public Signal",
    buttonLabel: "Transmit 1x",
  };
}

function getSignalWidth(optionResult: OptionResult, optionResults: OptionResult[]) {
  const maxWeightedVoteCount = Math.max(0, ...optionResults.map((result) => result.weightedVoteCount));

  if (maxWeightedVoteCount <= 0 || optionResult.weightedVoteCount <= 0) {
    return "0%";
  }

  return `${Math.max(6, Math.round((optionResult.weightedVoteCount / maxWeightedVoteCount) * 100))}%`;
}
```

- [ ] **Step 2: Replace the VotePanel JSX**

Replace the current `return (...)` body with a Dashboard First structure that includes:

```tsx
const poll = getChapterVotePoll();
const signalState = getSignalState({ accountAddress, hasSft, isOpen: poll.isOpen });
const optionResults = poll.options.map((option) => getOptionResult(results, option.id));
```

The rendered section must include these stable targets and labels:

```tsx
<section
  aria-labelledby="chapter-vote-title"
  className="mx-auto w-full max-w-7xl px-4 py-5 text-[#e1e2eb] sm:px-6 lg:px-8"
>
  <div className="overflow-hidden rounded-lg border border-[#adc7ff]/15 bg-[linear-gradient(180deg,rgba(5,18,29,0.86),rgba(3,7,13,0.94))] shadow-[0_28px_90px_rgba(0,0,0,0.46)]">
    <div className="flex flex-col gap-4 border-b border-white/10 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div>
        <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#14d1ff]">
          Chapter 02 / Signal Vote
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold tracking-normal text-white sm:text-3xl" id="chapter-vote-title">
          {poll.title}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#c1c6d6]">{poll.subtitle}</p>
      </div>
      <div
        className="inline-flex w-fit items-center gap-2 rounded-full border border-[#14d1ff]/30 bg-[#06131d] px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[#14d1ff]"
        data-testid="signal-strength-badge"
      >
        <span className="control-room-status-light" data-state={poll.isOpen ? "live" : "locked"} />
        {signalState.badgeLabel}
      </div>
    </div>

    {errorMessage ? (
      <p className="mx-4 mt-4 rounded-md border border-[#ffb4ab]/30 bg-[#2a1010]/70 px-4 py-3 text-sm text-[#ffb4ab] sm:mx-5" role="alert">
        {errorMessage}
      </p>
    ) : null}

    <div className="grid gap-4 p-4 lg:grid-cols-[minmax(15rem,0.72fr)_minmax(0,1.28fr)] lg:p-5">
      <aside className="rounded-lg border border-[#adc7ff]/15 bg-[#05121d]/80 p-4" data-testid="signal-feed">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#adc7ff]">Signal Feed</p>
        <dl className="mt-4 space-y-3 font-mono text-[11px] uppercase tracking-[0.08em]">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
            <dt className="text-[#8ea6c9]">Poll State</dt>
            <dd className="font-bold text-white">{poll.isOpen ? "Open" : "Closed"}</dd>
          </div>
          <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
            <dt className="text-[#8ea6c9]">Vote Rule</dt>
            <dd className="font-bold text-white">Latest Vote Wins</dd>
          </div>
          <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
            <dt className="text-[#8ea6c9]">Public Wallet</dt>
            <dd className="font-bold text-white">1x</dd>
          </div>
          <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
            <dt className="text-[#8ea6c9]">SFT Holder</dt>
            <dd className="font-bold text-white">100x</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[#8ea6c9]">Results</dt>
            <dd className="font-bold text-white">{isLoadingResults ? "Syncing" : "Live Sync"}</dd>
          </div>
        </dl>
      </aside>

      <div>
        <div className="grid gap-3 sm:grid-cols-3" data-testid="vote-dashboard-metrics">
          <div className="rounded-lg border border-[#14d1ff]/25 bg-[#06131d] px-4 py-3">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#14d1ff]">Weighted Signal</p>
            <p className="mt-2 text-3xl font-bold text-white">{isLoadingResults ? "-" : formatCount(results?.totalWeightedVotes)}</p>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/[0.035] px-4 py-3">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#adc7ff]">Raw Wallets</p>
            <p className="mt-2 text-2xl font-bold text-white">{isLoadingResults ? "-" : formatCount(results?.totalRawVotes, " wallets")}</p>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/[0.035] px-4 py-3">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#adc7ff]">Holder / Public</p>
            <p className="mt-2 text-2xl font-bold text-white">
              {isLoadingResults ? "-" : `${results?.totalHolderVotes ?? 0} / ${results?.totalPublicVotes ?? 0}`}
            </p>
          </div>
        </div>

        <div className="mt-3 grid gap-3 lg:grid-cols-2 xl:grid-cols-3" data-testid="vote-options-grid">
          {poll.options.map((option, index) => {
            const optionResult = optionResults[index] ?? getOptionResult(results, option.id);
            const isSelected = selectedOptionId === option.id;
            const signalWidth = getSignalWidth(optionResult, optionResults);
            const buttonLabel = signalState.buttonLabel;
            const actionLabel = signalState.disabledReason ?? signalState.actionLabel;

            return (
              <article
                aria-current={isSelected ? "true" : undefined}
                className={`flex min-h-[18rem] flex-col justify-between rounded-lg border bg-[rgba(6,19,29,0.72)] p-4 shadow-[0_18px_42px_rgba(0,0,0,0.36)] backdrop-blur-xl ${
                  isSelected ? "border-[#14d1ff] shadow-[0_0_38px_rgba(20,209,255,0.18)]" : "border-white/10"
                }`}
                key={option.id}
              >
                <div className="space-y-3">
                  <RadioTower aria-hidden="true" className="h-5 w-5 text-[#14d1ff]" />
                  <h3 className="text-base font-bold leading-6 text-white">{option.title}</h3>
                  <p className="text-xs leading-5 text-[#c1c6d6]">{option.joke}</p>
                  <p className="border-t border-white/10 pt-3 font-mono text-[11px] uppercase leading-4 tracking-[0.1em] text-[#adc7ff]">
                    {option.signal}
                  </p>
                  <div className="rounded-md border border-white/10 bg-black/20 px-3 py-2 font-mono text-[11px] uppercase leading-5 tracking-[0.08em] text-[#e1e2eb]">
                    <p>{optionResult.weightedVoteCount} weighted / {optionResult.rawVoteCount} raw</p>
                    <p className="text-[#adc7ff]">
                      {optionResult.holderVoteCount} holder / {optionResult.publicVoteCount} public
                    </p>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <span
                      className="control-room-signal-fill block h-full rounded-full bg-[linear-gradient(90deg,#14d1ff,#74ffcf)]"
                      data-testid={`signal-bar-${option.id}`}
                      style={{ width: signalWidth }}
                    />
                  </div>
                </div>
                <button
                  aria-label={`${actionLabel}: ${option.title}`}
                  aria-pressed={isSelected}
                  className="mt-4 min-h-11 rounded-lg border border-[#adc7ff]/20 bg-[#1a73e8]/90 px-3 text-center font-mono text-[11px] font-bold uppercase leading-4 tracking-[0.12em] text-white shadow-[0_0_18px_rgba(26,115,232,0.32)] transition hover:bg-[#237bff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14d1ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070d] disabled:cursor-not-allowed disabled:opacity-55"
                  disabled={!accountAddress || isSubmitting || !poll.isOpen}
                  onClick={() => onVote(option.id)}
                  title={`${actionLabel}: ${option.title}`}
                  type="button"
                >
                  {isSubmitting ? "Transmitting" : buttonLabel}
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </div>

    <p className="border-t border-white/10 px-4 py-4 text-center text-xs text-[#c1c6d6] sm:px-5">{poll.disclaimer}</p>
  </div>
</section>
```

- [ ] **Step 3: Run the VotePanel tests**

Run:

```bash
bun --cwd apps/web test components/vote-panel.test.tsx
```

Expected: PASS.

- [ ] **Step 4: Commit VotePanel changes**

If Task 2 was not committed separately, commit tests and implementation together:

```bash
git add apps/web/components/vote-panel.tsx apps/web/components/vote-panel.test.tsx
git commit -m "feat: redesign vote panel as signal dashboard"
```

## Task 4: Redesign ChapterMap As Control Console

**Files:**
- Modify: `apps/web/components/chapter-map.test.tsx`
- Modify: `apps/web/components/chapter-map.tsx`

- [ ] **Step 1: Replace ChapterMap tests**

Replace the current `describe("ChapterMap", ...)` block in `apps/web/components/chapter-map.test.tsx` with:

```tsx
describe("ChapterMap", () => {
  it("renders the control console title and chapter routing states", () => {
    render(<ChapterMap hasSft onOpenChapter={vi.fn()} />);

    expect(screen.getByText("Outage Control Console")).toBeInTheDocument();
    expect(screen.getByText("Chapter 01")).toBeInTheDocument();
    expect(screen.getByText("Completed")).toBeInTheDocument();
    expect(screen.getByText("Chapter 02")).toBeInTheDocument();
    expect(screen.getByText("Live Vote")).toBeInTheDocument();
    expect(screen.getByText("Chapter 03")).toBeInTheDocument();
    expect(screen.getByText("Locked")).toBeInTheDocument();
  });

  it("shows Chapter 1 mint state when the wallet has not minted", () => {
    render(<ChapterMap hasSft={false} onOpenChapter={vi.fn()} />);

    expect(screen.getByText("Mint Available")).toBeInTheDocument();
    expect(screen.queryByText("Completed")).not.toBeInTheDocument();
  });

  it("uses control-room module styling and status lights", () => {
    render(<ChapterMap hasSft={false} onOpenChapter={vi.fn()} />);

    expect(screen.getByLabelText("Chapter 1 thumbnail")).toHaveClass("grid", "place-items-center");
    expect(screen.getByLabelText("Chapter 2 thumbnail")).toHaveClass("grid", "place-items-center");
    expect(screen.getByLabelText("Chapter 3 thumbnail")).toHaveClass("grid", "place-items-center");
    expect(screen.getByTestId("chapter-2-status-light")).toHaveAttribute("data-state", "live");
    expect(screen.getByTestId("chapter-3-status-light")).toHaveAttribute("data-state", "locked");
  });

  it("keeps the unified chapter header with the wallet on the right", () => {
    render(<ChapterMap connectButton={<button type="button">Connect</button>} hasSft={false} onOpenChapter={vi.fn()} />);

    expect(screen.getByTestId("app-menu-bar")).toHaveClass(
      "grid-cols-1",
      "sm:grid-cols-[minmax(0,1fr)_minmax(0,auto)_minmax(0,1fr)]",
    );
    expect(screen.getByTestId("chapter-page-title")).toHaveTextContent("Outage Control Console");
    expect(within(screen.getByTestId("header-actions")).getByRole("button", { name: "Connect" })).toBeInTheDocument();
  });

  it("allows vertical scrolling without horizontal overflow on mobile chapter lists", () => {
    render(<ChapterMap connectButton={<button type="button">Connect</button>} hasSft={false} onOpenChapter={vi.fn()} />);

    expect(screen.getByRole("main")).toHaveClass("overflow-x-hidden", "overflow-y-auto");
    expect(screen.getByRole("button", { name: /The Outage Concert/i })).toHaveClass("motion-safe:hover:-translate-y-1");
  });
});
```

- [ ] **Step 2: Run ChapterMap tests to verify they fail**

Run:

```bash
bun --cwd apps/web test components/chapter-map.test.tsx
```

Expected: FAIL because the current map still says `Chapter Select`, contains mojibake, and lacks status-light test IDs.

- [ ] **Step 3: Update `ChapterMap` copy and card structure**

In `apps/web/components/chapter-map.tsx`:

- Change the header title from `Chapter Select` to `Outage Control Console`.
- Replace visible mojibake in Chapter 2 with English:
  - eyebrow: `Chapter 02`
  - title: `Signal Vote`
  - description: `Choose the next incident direction. Public wallets count 1x; SFT holders transmit at 100x.`
  - status badge: `Live Vote`
- Keep `ChapterThumbnail` but wrap chapter copy in control-room module styling.
- Add status-light spans:

```tsx
<span
  className="control-room-status-light"
  data-state={hasSft ? "complete" : "live"}
  data-testid="chapter-1-status-light"
/>
```

```tsx
<span className="control-room-status-light" data-state="live" data-testid="chapter-2-status-light" />
```

```tsx
<span className="control-room-status-light" data-state="locked" data-testid="chapter-3-status-light" />
```

Use this local card base:

```ts
const cardBaseClass =
  "flex min-h-[25rem] flex-col overflow-hidden rounded-lg border text-left shadow-[0_20px_52px_rgba(0,0,0,0.42)] outline-none transition duration-200 motion-safe:hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-[#14d1ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070d]";

const moduleBodyClass = "flex flex-1 flex-col border-t border-white/10 bg-[rgba(5,18,29,0.68)] p-5";
```

Use this page background:

```tsx
<div className="fixed inset-0 bg-[linear-gradient(115deg,transparent_0_48%,rgba(20,209,255,0.055)_49%,transparent_50%)] bg-[length:22px_22px]" />
<div className="fixed inset-0 bg-[radial-gradient(ellipse_at_72%_16%,rgba(20,209,255,0.18),transparent_36%),linear-gradient(180deg,#04070d,#09131d_52%,#020409)]" />
```

- [ ] **Step 4: Run ChapterMap tests**

Run:

```bash
bun --cwd apps/web test components/chapter-map.test.tsx
```

Expected: PASS.

- [ ] **Step 5: Commit ChapterMap changes**

```bash
git add apps/web/components/chapter-map.tsx apps/web/components/chapter-map.test.tsx
git commit -m "feat: redesign chapter map as control console"
```

## Task 5: Wire Vote Errors And Clean Chapter 2 Navigation Copy

**Files:**
- Modify: `apps/web/components/dapp-experience.tsx`
- Modify: `apps/web/components/dapp-experience.test.tsx`

- [ ] **Step 1: Update DappExperience tests**

In `apps/web/components/dapp-experience.test.tsx`, update the returning visitor test to click Chapter 2 by clean copy:

```tsx
fireEvent.click(screen.getByRole("button", { name: /Signal Vote/i }));
```

Update the return button expectation:

```tsx
fireEvent.click(screen.getByRole("button", { name: /Back to Console/i }));
```

Update the chapter 2 header test:

```tsx
expect(within(screen.getByTestId("header-left")).getByRole("button", { name: "Back to Console" })).toBeInTheDocument();
expect(within(header).getByTestId("chapter-page-title")).toHaveTextContent("Chapter 02 / Signal Vote");
```

- [ ] **Step 2: Run DappExperience tests to verify they fail**

Run:

```bash
bun --cwd apps/web test components/dapp-experience.test.tsx
```

Expected: FAIL because the current UI still uses mojibake back/title copy and does not pass errors into `VotePanel`.

- [ ] **Step 3: Update vote branch in DappExperience**

In `apps/web/components/dapp-experience.tsx`, change the vote branch to:

```tsx
if (activeChapter === "vote") {
  return (
    <main className="min-h-dvh bg-black text-white">
      <ChapterPageHeader
        leftSlot={
          <button className={appMenuButtonClass} onClick={() => setActiveChapter("map")} type="button">
            Back to Console
          </button>
        }
        rightSlot={<ConnectButton />}
        title="Chapter 02 / Signal Vote"
      />
      <VotePanel
        accountAddress={accountAddress}
        errorMessage={error ?? pollResultsError}
        hasSft={Boolean(ownedSft)}
        isLoadingResults={isPollResultsLoading}
        isSubmitting={isVoteSubmitting}
        onVote={handleVote}
        results={pollResults}
        selectedOptionId={selectedOptionId}
      />
    </main>
  );
}
```

Also update the disconnected vote error in `handleVote` from mojibake to:

```ts
setError("Connect wallet to vote.");
```

- [ ] **Step 4: Run DappExperience tests**

Run:

```bash
bun --cwd apps/web test components/dapp-experience.test.tsx
```

Expected: PASS.

- [ ] **Step 5: Commit DappExperience changes**

```bash
git add apps/web/components/dapp-experience.tsx apps/web/components/dapp-experience.test.tsx
git commit -m "feat: align chapter vote navigation copy"
```

## Task 6: Focused Verification And Visual Smoke

**Files:**
- No new files.

- [ ] **Step 1: Run focused UI tests**

Run:

```bash
bun --cwd apps/web test app/globals.test.ts components/vote-panel.test.tsx components/chapter-map.test.tsx components/dapp-experience.test.tsx
```

Expected: PASS.

- [ ] **Step 2: Run typecheck**

Run:

```bash
bun --cwd apps/web typecheck
```

Expected: PASS.

- [ ] **Step 3: Start the web app**

Run:

```bash
bun --cwd apps/web dev
```

Expected: Next.js dev server starts and prints a local URL, normally `http://localhost:3000`.

- [ ] **Step 4: Browser visual smoke test**

Open the local app in the browser and verify:

- Returning visitor Chapter Map shows `Outage Control Console`.
- Chapter 1 shows `Mint Available` or `Completed`.
- Chapter 2 shows `Signal Vote` and `Live Vote`.
- Chapter 3 shows `Locked`.
- Opening Chapter 2 shows the Dashboard First layout.
- Vote page shows `Signal Feed`, `Weighted Signal`, `Raw Wallets`, and `Holder / Public`.
- Mobile viewport does not horizontally overflow.
- No visible mojibake remains in `ChapterMap`, Chapter 2 header, or `VotePanel`.

- [ ] **Step 5: Stop the dev server**

Stop the running dev server with `Ctrl-C` in the terminal session that started it.

- [ ] **Step 6: Final status check**

Run:

```bash
git status --short
```

Expected: only intentional files from this plan are modified.

## Self-Review

- Spec coverage: Tasks cover control-room motion, VotePanel dashboard layout, ChapterMap control-console layout, Chapter 2 navigation copy, dashboard-local errors, tests, typecheck, and browser smoke checks.
- Scope check: The plan stays within the approved first pass. It does not modify Sui contract code, backend poll logic, mint flow, or the Concert media behavior.
- Placeholder scan: The plan contains no `TBD`, `TODO`, or unspecified implementation steps.
- Type consistency: `VotePanel` introduces exactly one new optional prop, `errorMessage?: string`, and `DappExperience` passes that prop in the vote branch.
