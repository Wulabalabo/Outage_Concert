# Chapter Vote Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Chapter 2 voting to Outage Chronicles with a returning-visitor chapter map, wallet-gated signed voting, 1x public signal, 100x SFT holder signal, latest-vote-wins counting, and aggregate results.

**Architecture:** Keep Chapter 1 as the existing concert/mint experience and add a Chapter Map shell for returning visitors. Use off-chain signed votes stored in Cloudflare D1 through Next route handlers; the backend verifies wallet signatures, checks SFT ownership through Sui RPC, and records both current effective votes and vote event history.

**Tech Stack:** Next.js App Router, React, TypeScript, Tailwind CSS, `@mysten/dapp-kit-react`, `@mysten/sui`, Cloudflare OpenNext, Cloudflare D1, Vitest, Testing Library.

---

## File Structure

- Create `apps/web/lib/polls/config.ts`: static Chapter 2 poll definition, option ids, labels, deadlines, and poll validation helpers.
- Create `apps/web/lib/polls/config.test.ts`: unit tests for poll status and option validation.
- Create `apps/web/lib/polls/results.ts`: pure vote aggregation helpers for raw voter counts and weighted signal totals.
- Create `apps/web/lib/polls/results.test.ts`: unit tests for latest-vote aggregation and holder/public splits.
- Create `apps/web/lib/polls/signing.ts`: canonical signed-message creation and validation helpers.
- Create `apps/web/lib/polls/signing.test.ts`: unit tests for canonical message shape, expiry validation, and replay fields.
- Create `apps/web/lib/polls/client.ts`: browser API helpers for fetching poll results and submitting signed votes.
- Create `apps/web/lib/server/d1.ts`: Cloudflare D1 binding accessor for route handlers.
- Create `apps/web/lib/server/holder.ts`: server-side Sui RPC check for whether a wallet owns at least one `OutageSft`.
- Create `apps/web/lib/server/holder.test.ts`: unit tests with fake Sui client responses.
- Create `apps/web/lib/server/vote-store.ts`: D1 queries for current votes, vote history insertion, and aggregate reads.
- Create `apps/web/lib/server/vote-store.test.ts`: unit tests with a fake D1 implementation.
- Create `apps/web/app/api/polls/[pollId]/route.ts`: `GET` endpoint returning poll metadata and results.
- Create `apps/web/app/api/polls/[pollId]/vote/route.ts`: `POST` endpoint verifying signed votes and upserting the latest vote.
- Create `apps/web/app/api/polls/[pollId]/vote/route.test.ts`: route-level tests for wallet signature flow, duplicate voting, and closed polls.
- Create `apps/web/components/chapter-map.tsx`: returning-visitor game-style chapter selection UI.
- Create `apps/web/components/chapter-map.test.tsx`: UI tests for Chapter 1 completed state and Chapter 2 live state.
- Create `apps/web/components/vote-panel.tsx`: Chapter 2 voting UI and results display.
- Create `apps/web/components/vote-panel.test.tsx`: UI tests for 1x/100x status, submit button labels, and result display.
- Create `apps/web/lib/visit-state.ts`: localStorage helpers for first visit and default chapter view.
- Create `apps/web/lib/visit-state.test.ts`: unit tests for localStorage read/write behavior.
- Modify `apps/web/components/dapp-experience.tsx`: integrate chapter map, voting panel, signed message hook, and existing concert flow.
- Modify `apps/web/components/dapp-experience.test.tsx`: cover first visit vs returning visit behavior.
- Modify `apps/web/wrangler.jsonc`: add D1 binding after the Cloudflare D1 database is created.
- Create `apps/web/db/chapter_vote.sql`: D1 table schema for effective votes and vote events.
- Modify `docs/deployment.md`: add D1 setup, migration, and deployment commands.

## Task 1: Poll Definition And Validation

**Files:**
- Create: `apps/web/lib/polls/config.ts`
- Create: `apps/web/lib/polls/config.test.ts`

- [ ] **Step 1: Write failing tests for the Chapter 2 poll config**

Create `apps/web/lib/polls/config.test.ts`:

```ts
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
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `bun --cwd apps/web test lib/polls/config.test.ts`

Expected: FAIL because `apps/web/lib/polls/config.ts` does not exist.

- [ ] **Step 3: Add the poll config**

Create `apps/web/lib/polls/config.ts`:

```ts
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
  {
    id: "airdrop_10000",
    title: "Airdrop $10,000 to Every Holder",
    joke: "The developer sells the keyboard, chair, and remaining dignity to thank holders.",
    signal: "Rewards, holder benefits, and future airdrop expectations.",
  },
  {
    id: "emergency_control_room",
    title: "Build the Emergency Control Room",
    joke: "Every holder receives red buttons, useless meters, and a professional incident dashboard.",
    signal: "Holder console and product utility.",
  },
  {
    id: "burn_become_outage",
    title: "Burn the SFT, Become the Outage",
    joke: "Destroy your SFT to receive something more dangerous, more useless, and probably more expensive-looking.",
    signal: "Burn-to-upgrade and scarce NFT progression.",
  },
];

export function getChapterVotePoll(now = new Date()): ChapterVotePoll {
  const closesAt = process.env.NEXT_PUBLIC_CHAPTER_2_POLL_CLOSES_AT || "2026-06-08T00:00:00.000Z";

  return {
    id: CHAPTER_2_POLL_ID,
    title: "Chapter 2: Next Signal Vote",
    subtitle: "Everyone can vote. Holders vote louder.",
    disclaimer: "The winning option guides the next experiment, not a financial promise.",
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
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `bun --cwd apps/web test lib/polls/config.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/lib/polls/config.ts apps/web/lib/polls/config.test.ts
git commit -m "feat: define chapter vote poll"
```

## Task 2: Vote Aggregation Model

**Files:**
- Create: `apps/web/lib/polls/results.ts`
- Create: `apps/web/lib/polls/results.test.ts`

- [ ] **Step 1: Write failing tests for raw and weighted results**

Create `apps/web/lib/polls/results.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { aggregateVotes, type EffectiveVote } from "./results";

describe("aggregateVotes", () => {
  const votes: EffectiveVote[] = [
    { optionId: "burn_become_outage", walletAddress: "0x1", weight: 100, hasSft: true },
    { optionId: "burn_become_outage", walletAddress: "0x2", weight: 1, hasSft: false },
    { optionId: "emergency_control_room", walletAddress: "0x3", weight: 100, hasSft: true },
  ];

  it("separates raw wallet count from weighted signal", () => {
    const results = aggregateVotes(votes);

    expect(results.byOption.burn_become_outage).toMatchObject({
      rawVoteCount: 2,
      weightedVoteCount: 101,
      holderVoteCount: 1,
      publicVoteCount: 1,
    });
    expect(results.byOption.emergency_control_room).toMatchObject({
      rawVoteCount: 1,
      weightedVoteCount: 100,
      holderVoteCount: 1,
      publicVoteCount: 0,
    });
  });

  it("reports total unique wallets and weighted signal", () => {
    const results = aggregateVotes(votes);

    expect(results.totalRawVotes).toBe(3);
    expect(results.totalWeightedVotes).toBe(201);
    expect(results.totalHolderVotes).toBe(2);
    expect(results.totalPublicVotes).toBe(1);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `bun --cwd apps/web test lib/polls/results.test.ts`

Expected: FAIL because `aggregateVotes` does not exist.

- [ ] **Step 3: Add the aggregation helper**

Create `apps/web/lib/polls/results.ts`:

```ts
import type { PollOptionId } from "./config";

export type EffectiveVote = {
  optionId: PollOptionId;
  walletAddress: string;
  weight: 1 | 100;
  hasSft: boolean;
};

export type OptionResult = {
  rawVoteCount: number;
  weightedVoteCount: number;
  holderVoteCount: number;
  publicVoteCount: number;
};

export type PollResults = {
  byOption: Partial<Record<PollOptionId, OptionResult>>;
  totalRawVotes: number;
  totalWeightedVotes: number;
  totalHolderVotes: number;
  totalPublicVotes: number;
};

function emptyOptionResult(): OptionResult {
  return {
    rawVoteCount: 0,
    weightedVoteCount: 0,
    holderVoteCount: 0,
    publicVoteCount: 0,
  };
}

export function aggregateVotes(votes: EffectiveVote[]): PollResults {
  const results: PollResults = {
    byOption: {},
    totalRawVotes: 0,
    totalWeightedVotes: 0,
    totalHolderVotes: 0,
    totalPublicVotes: 0,
  };

  for (const vote of votes) {
    const optionResult = results.byOption[vote.optionId] ?? emptyOptionResult();

    optionResult.rawVoteCount += 1;
    optionResult.weightedVoteCount += vote.weight;

    if (vote.hasSft) {
      optionResult.holderVoteCount += 1;
      results.totalHolderVotes += 1;
    } else {
      optionResult.publicVoteCount += 1;
      results.totalPublicVotes += 1;
    }

    results.totalRawVotes += 1;
    results.totalWeightedVotes += vote.weight;
    results.byOption[vote.optionId] = optionResult;
  }

  return results;
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `bun --cwd apps/web test lib/polls/results.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/lib/polls/results.ts apps/web/lib/polls/results.test.ts
git commit -m "feat: aggregate chapter vote results"
```

## Task 3: Signed Vote Message Contract

**Files:**
- Create: `apps/web/lib/polls/signing.ts`
- Create: `apps/web/lib/polls/signing.test.ts`

- [ ] **Step 1: Write failing tests for canonical signed messages**

Create `apps/web/lib/polls/signing.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { createVoteMessage, parseVoteMessage } from "./signing";

describe("vote signing message", () => {
  it("creates a replay-resistant canonical message", () => {
    const message = createVoteMessage({
      pollId: "chapter-2-next-signal",
      optionId: "burn_become_outage",
      walletAddress: "0xabc",
      nonce: "nonce-1",
      issuedAt: "2026-06-05T12:00:00.000Z",
      expiresAt: "2026-06-05T12:05:00.000Z",
    });

    expect(JSON.parse(message)).toEqual({
      app: "Outage Chronicles",
      action: "chapter_vote",
      version: 1,
      pollId: "chapter-2-next-signal",
      optionId: "burn_become_outage",
      walletAddress: "0xabc",
      nonce: "nonce-1",
      issuedAt: "2026-06-05T12:00:00.000Z",
      expiresAt: "2026-06-05T12:05:00.000Z",
    });
  });

  it("rejects expired messages", () => {
    const message = createVoteMessage({
      pollId: "chapter-2-next-signal",
      optionId: "burn_become_outage",
      walletAddress: "0xabc",
      nonce: "nonce-1",
      issuedAt: "2026-06-05T12:00:00.000Z",
      expiresAt: "2026-06-05T12:05:00.000Z",
    });

    expect(() => parseVoteMessage(message, new Date("2026-06-05T12:06:00.000Z"))).toThrow("Vote signature expired.");
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `bun --cwd apps/web test lib/polls/signing.test.ts`

Expected: FAIL because `apps/web/lib/polls/signing.ts` does not exist.

- [ ] **Step 3: Add signing helpers**

Create `apps/web/lib/polls/signing.ts`:

```ts
import { CHAPTER_2_POLL_ID, isPollOptionId, type PollOptionId } from "./config";

export type VoteMessageInput = {
  pollId: string;
  optionId: PollOptionId;
  walletAddress: string;
  nonce: string;
  issuedAt: string;
  expiresAt: string;
};

export type VoteMessage = VoteMessageInput & {
  app: "Outage Chronicles";
  action: "chapter_vote";
  version: 1;
};

export function createVoteMessage(input: VoteMessageInput) {
  return JSON.stringify({
    app: "Outage Chronicles",
    action: "chapter_vote",
    version: 1,
    pollId: input.pollId,
    optionId: input.optionId,
    walletAddress: input.walletAddress,
    nonce: input.nonce,
    issuedAt: input.issuedAt,
    expiresAt: input.expiresAt,
  } satisfies VoteMessage);
}

export function parseVoteMessage(message: string, now = new Date()): VoteMessage {
  let parsed: unknown;

  try {
    parsed = JSON.parse(message);
  } catch {
    throw new Error("Vote message is not valid JSON.");
  }

  if (!parsed || typeof parsed !== "object") {
    throw new Error("Vote message is invalid.");
  }

  const value = parsed as Record<string, unknown>;

  if (
    value.app !== "Outage Chronicles" ||
    value.action !== "chapter_vote" ||
    value.version !== 1 ||
    value.pollId !== CHAPTER_2_POLL_ID ||
    !isPollOptionId(value.optionId) ||
    typeof value.walletAddress !== "string" ||
    typeof value.nonce !== "string" ||
    typeof value.issuedAt !== "string" ||
    typeof value.expiresAt !== "string"
  ) {
    throw new Error("Vote message fields are invalid.");
  }

  const expiresAt = new Date(value.expiresAt);

  if (!Number.isFinite(expiresAt.getTime()) || now.getTime() > expiresAt.getTime()) {
    throw new Error("Vote signature expired.");
  }

  return value as VoteMessage;
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `bun --cwd apps/web test lib/polls/signing.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/lib/polls/signing.ts apps/web/lib/polls/signing.test.ts
git commit -m "feat: define chapter vote signature message"
```

## Task 4: D1 Schema And Vote Store

**Files:**
- Create: `apps/web/db/chapter_vote.sql`
- Create: `apps/web/lib/server/d1.ts`
- Create: `apps/web/lib/server/vote-store.ts`
- Create: `apps/web/lib/server/vote-store.test.ts`

- [ ] **Step 1: Add the D1 schema file**

Create `apps/web/db/chapter_vote.sql`:

```sql
CREATE TABLE IF NOT EXISTS votes (
  poll_id TEXT NOT NULL,
  wallet_address TEXT NOT NULL,
  option_id TEXT NOT NULL,
  weight INTEGER NOT NULL,
  has_sft INTEGER NOT NULL,
  signature TEXT NOT NULL,
  signed_message TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (poll_id, wallet_address)
);

CREATE TABLE IF NOT EXISTS vote_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  poll_id TEXT NOT NULL,
  wallet_address TEXT NOT NULL,
  option_id TEXT NOT NULL,
  weight INTEGER NOT NULL,
  has_sft INTEGER NOT NULL,
  signature TEXT NOT NULL,
  signed_message TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_votes_poll_id ON votes (poll_id);
CREATE INDEX IF NOT EXISTS idx_vote_events_poll_id ON vote_events (poll_id);
CREATE INDEX IF NOT EXISTS idx_vote_events_wallet ON vote_events (poll_id, wallet_address);
```

- [ ] **Step 2: Write failing store tests with a fake D1 database**

Create `apps/web/lib/server/vote-store.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { listEffectiveVotes, recordVote, type D1DatabaseLike } from "./vote-store";

function createFakeD1(): D1DatabaseLike {
  const votes = new Map<string, Record<string, unknown>>();
  const events: Record<string, unknown>[] = [];

  return {
    prepare(query: string) {
      const bound: unknown[] = [];

      return {
        bind(...values: unknown[]) {
          bound.push(...values);
          return this;
        },
        async all() {
          if (query.includes("FROM votes")) {
            return { results: Array.from(votes.values()) };
          }

          return { results: events };
        },
        async run() {
          if (query.includes("INSERT INTO votes")) {
            const [pollId, walletAddress, optionId, weight, hasSft, signature, signedMessage, createdAt, updatedAt] = bound;
            votes.set(`${pollId}:${walletAddress}`, {
              poll_id: pollId,
              wallet_address: walletAddress,
              option_id: optionId,
              weight,
              has_sft: hasSft,
              signature,
              signed_message: signedMessage,
              created_at: createdAt,
              updated_at: updatedAt,
            });
          }

          if (query.includes("INSERT INTO vote_events")) {
            const [pollId, walletAddress, optionId, weight, hasSft, signature, signedMessage, createdAt] = bound;
            events.push({
              poll_id: pollId,
              wallet_address: walletAddress,
              option_id: optionId,
              weight,
              has_sft: hasSft,
              signature,
              signed_message: signedMessage,
              created_at: createdAt,
            });
          }

          return { success: true };
        },
      };
    },
  };
}

describe("vote-store", () => {
  it("keeps only the latest effective vote per wallet while preserving events", async () => {
    const db = createFakeD1();

    await recordVote(db, {
      pollId: "chapter-2-next-signal",
      walletAddress: "0xabc",
      optionId: "beg_for_liquidity",
      weight: 1,
      hasSft: false,
      signature: "sig-1",
      signedMessage: "message-1",
      now: "2026-06-05T12:00:00.000Z",
    });
    await recordVote(db, {
      pollId: "chapter-2-next-signal",
      walletAddress: "0xabc",
      optionId: "burn_become_outage",
      weight: 100,
      hasSft: true,
      signature: "sig-2",
      signedMessage: "message-2",
      now: "2026-06-05T12:01:00.000Z",
    });

    await expect(listEffectiveVotes(db, "chapter-2-next-signal")).resolves.toEqual([
      {
        optionId: "burn_become_outage",
        walletAddress: "0xabc",
        weight: 100,
        hasSft: true,
      },
    ]);
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `bun --cwd apps/web test lib/server/vote-store.test.ts`

Expected: FAIL because `vote-store.ts` does not exist.

- [ ] **Step 4: Add D1 access and store functions**

Create `apps/web/lib/server/d1.ts`:

```ts
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { D1DatabaseLike } from "./vote-store";

export function getVotesDb(): D1DatabaseLike {
  const context = getCloudflareContext();
  const db = context.env.OUTAGE_VOTES_DB as D1DatabaseLike | undefined;

  if (!db) {
    throw new Error("OUTAGE_VOTES_DB binding is not configured.");
  }

  return db;
}
```

Create `apps/web/lib/server/vote-store.ts`:

```ts
import type { PollOptionId } from "@/lib/polls/config";
import type { EffectiveVote } from "@/lib/polls/results";

export type D1StatementLike = {
  bind(...values: unknown[]): D1StatementLike;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
  run(): Promise<{ success?: boolean }>;
};

export type D1DatabaseLike = {
  prepare(query: string): D1StatementLike;
};

export type RecordVoteInput = {
  pollId: string;
  walletAddress: string;
  optionId: PollOptionId;
  weight: 1 | 100;
  hasSft: boolean;
  signature: string;
  signedMessage: string;
  now: string;
};

type VoteRow = {
  wallet_address: string;
  option_id: PollOptionId;
  weight: number;
  has_sft: number;
};

export async function recordVote(db: D1DatabaseLike, input: RecordVoteInput) {
  await db
    .prepare(
      `INSERT INTO votes (
        poll_id, wallet_address, option_id, weight, has_sft, signature, signed_message, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(poll_id, wallet_address) DO UPDATE SET
        option_id = excluded.option_id,
        weight = excluded.weight,
        has_sft = excluded.has_sft,
        signature = excluded.signature,
        signed_message = excluded.signed_message,
        updated_at = excluded.updated_at`,
    )
    .bind(
      input.pollId,
      input.walletAddress.toLowerCase(),
      input.optionId,
      input.weight,
      input.hasSft ? 1 : 0,
      input.signature,
      input.signedMessage,
      input.now,
      input.now,
    )
    .run();

  await db
    .prepare(
      `INSERT INTO vote_events (
        poll_id, wallet_address, option_id, weight, has_sft, signature, signed_message, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      input.pollId,
      input.walletAddress.toLowerCase(),
      input.optionId,
      input.weight,
      input.hasSft ? 1 : 0,
      input.signature,
      input.signedMessage,
      input.now,
    )
    .run();
}

export async function listEffectiveVotes(db: D1DatabaseLike, pollId: string): Promise<EffectiveVote[]> {
  const response = await db
    .prepare(
      `SELECT wallet_address, option_id, weight, has_sft
       FROM votes
       WHERE poll_id = ?`,
    )
    .bind(pollId)
    .all<VoteRow>();

  return (response.results ?? []).map((row) => ({
    walletAddress: row.wallet_address,
    optionId: row.option_id,
    weight: row.weight === 100 ? 100 : 1,
    hasSft: row.has_sft === 1,
  }));
}
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `bun --cwd apps/web test lib/server/vote-store.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add apps/web/db/chapter_vote.sql apps/web/lib/server/d1.ts apps/web/lib/server/vote-store.ts apps/web/lib/server/vote-store.test.ts
git commit -m "feat: store chapter votes in d1"
```

## Task 5: Server-Side Holder Detection

**Files:**
- Create: `apps/web/lib/server/holder.ts`
- Create: `apps/web/lib/server/holder.test.ts`

- [ ] **Step 1: Write failing holder detection tests**

Create `apps/web/lib/server/holder.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { walletHasOutageSft } from "./holder";

describe("walletHasOutageSft", () => {
  it("returns true when Sui RPC returns at least one owned SFT", async () => {
    const client = {
      getOwnedObjects: vi.fn().mockResolvedValue({ data: [{ data: { objectId: "0xsft" } }] }),
    };

    await expect(walletHasOutageSft(client, "0xowner", "0xpackage")).resolves.toBe(true);
    expect(client.getOwnedObjects).toHaveBeenCalledWith({
      owner: "0xowner",
      filter: { StructType: "0xpackage::outage_chronicles::OutageSft" },
      limit: 1,
    });
  });

  it("returns false when the wallet has no SFT", async () => {
    const client = {
      getOwnedObjects: vi.fn().mockResolvedValue({ data: [] }),
    };

    await expect(walletHasOutageSft(client, "0xowner", "0xpackage")).resolves.toBe(false);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `bun --cwd apps/web test lib/server/holder.test.ts`

Expected: FAIL because `holder.ts` does not exist.

- [ ] **Step 3: Add holder detection**

Create `apps/web/lib/server/holder.ts`:

```ts
import { SuiClient, getFullnodeUrl } from "@mysten/sui/client";
import type { SuiNetwork } from "@/lib/sui/config";

export type SuiOwnedObjectClient = {
  getOwnedObjects(input: {
    owner: string;
    filter: { StructType: string };
    limit: number;
  }): Promise<{ data?: unknown[] }>;
};

export function createServerSuiClient(network: SuiNetwork) {
  return new SuiClient({ url: getFullnodeUrl(network) });
}

export async function walletHasOutageSft(client: SuiOwnedObjectClient, walletAddress: string, packageId: string) {
  const response = await client.getOwnedObjects({
    owner: walletAddress,
    filter: { StructType: `${packageId}::outage_chronicles::OutageSft` },
    limit: 1,
  });

  return (response.data ?? []).length > 0;
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `bun --cwd apps/web test lib/server/holder.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/lib/server/holder.ts apps/web/lib/server/holder.test.ts
git commit -m "feat: detect holder voting weight"
```

## Task 6: Poll API Routes

**Files:**
- Create: `apps/web/app/api/polls/[pollId]/route.ts`
- Create: `apps/web/app/api/polls/[pollId]/vote/route.ts`
- Create: `apps/web/app/api/polls/[pollId]/vote/route.test.ts`

- [ ] **Step 1: Write route tests for voting behavior**

Create `apps/web/app/api/polls/[pollId]/vote/route.test.ts`:

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createVoteMessage } from "@/lib/polls/signing";

vi.mock("@mysten/sui/verify", () => ({
  verifyPersonalMessageSignature: vi.fn().mockResolvedValue({
    toSuiAddress: () => "0xabc",
  }),
}));

vi.mock("@/lib/server/d1", () => ({
  getVotesDb: () => ({ prepare: vi.fn() }),
}));

vi.mock("@/lib/server/vote-store", () => ({
  recordVote: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/server/holder", () => ({
  createServerSuiClient: () => ({
    getOwnedObjects: vi.fn().mockResolvedValue({ data: [{ data: { objectId: "0xsft" } }] }),
  }),
  walletHasOutageSft: vi.fn().mockResolvedValue(true),
}));

describe("POST chapter vote", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("records a holder vote as 100x signal", async () => {
    const { POST } = await import("./route");
    const message = createVoteMessage({
      pollId: "chapter-2-next-signal",
      optionId: "burn_become_outage",
      walletAddress: "0xabc",
      nonce: "nonce-1",
      issuedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    });

    const response = await POST(
      new Request("https://outage.test/api/polls/chapter-2-next-signal/vote", {
        method: "POST",
        body: JSON.stringify({ message, signature: "signature" }),
      }),
      { params: Promise.resolve({ pollId: "chapter-2-next-signal" }) },
    );

    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      walletAddress: "0xabc",
      weight: 100,
      hasSft: true,
    });
  });
});
```

- [ ] **Step 2: Run the route test to verify it fails**

Run: `bun --cwd apps/web test app/api/polls/[pollId]/vote/route.test.ts`

Expected: FAIL because the route does not exist.

- [ ] **Step 3: Add the poll results GET route**

Create `apps/web/app/api/polls/[pollId]/route.ts`:

```ts
import { NextResponse } from "next/server";
import { CHAPTER_2_POLL_ID, getChapterVotePoll } from "@/lib/polls/config";
import { aggregateVotes } from "@/lib/polls/results";
import { getVotesDb } from "@/lib/server/d1";
import { listEffectiveVotes } from "@/lib/server/vote-store";

export async function GET(_: Request, context: { params: Promise<{ pollId: string }> }) {
  const { pollId } = await context.params;

  if (pollId !== CHAPTER_2_POLL_ID) {
    return NextResponse.json({ error: "Poll not found." }, { status: 404 });
  }

  const poll = getChapterVotePoll();
  const votes = await listEffectiveVotes(getVotesDb(), pollId);

  return NextResponse.json({
    poll,
    results: aggregateVotes(votes),
  });
}
```

- [ ] **Step 4: Add the signed vote POST route**

Create `apps/web/app/api/polls/[pollId]/vote/route.ts`:

```ts
import { verifyPersonalMessageSignature } from "@mysten/sui/verify";
import { NextResponse } from "next/server";
import { CHAPTER_2_POLL_ID, getChapterVotePoll, isPollOpen } from "@/lib/polls/config";
import { parseVoteMessage } from "@/lib/polls/signing";
import { dappConfig } from "@/lib/sui/config";
import { getVotesDb } from "@/lib/server/d1";
import { createServerSuiClient, walletHasOutageSft } from "@/lib/server/holder";
import { recordVote } from "@/lib/server/vote-store";

type VoteRequestBody = {
  message?: unknown;
  signature?: unknown;
};

export async function POST(request: Request, context: { params: Promise<{ pollId: string }> }) {
  const { pollId } = await context.params;

  if (pollId !== CHAPTER_2_POLL_ID) {
    return NextResponse.json({ error: "Poll not found." }, { status: 404 });
  }

  const poll = getChapterVotePoll();

  if (!isPollOpen(poll)) {
    return NextResponse.json({ error: "Poll is closed." }, { status: 409 });
  }

  const body = (await request.json()) as VoteRequestBody;

  if (typeof body.message !== "string" || typeof body.signature !== "string") {
    return NextResponse.json({ error: "Vote message and signature are required." }, { status: 400 });
  }

  const voteMessage = parseVoteMessage(body.message);
  const publicKey = await verifyPersonalMessageSignature(new TextEncoder().encode(body.message), body.signature);
  const walletAddress = publicKey.toSuiAddress().toLowerCase();

  if (walletAddress !== voteMessage.walletAddress.toLowerCase()) {
    return NextResponse.json({ error: "Signature wallet does not match vote message." }, { status: 401 });
  }

  if (!dappConfig.isConfigured) {
    return NextResponse.json({ error: "Dapp deployment is not configured." }, { status: 500 });
  }

  const hasSft = await walletHasOutageSft(createServerSuiClient(dappConfig.network), walletAddress, dappConfig.packageId);
  const weight = hasSft ? 100 : 1;
  const now = new Date().toISOString();

  await recordVote(getVotesDb(), {
    pollId,
    walletAddress,
    optionId: voteMessage.optionId,
    weight,
    hasSft,
    signature: body.signature,
    signedMessage: body.message,
    now,
  });

  return NextResponse.json({
    ok: true,
    pollId,
    optionId: voteMessage.optionId,
    walletAddress,
    weight,
    hasSft,
  });
}
```

- [ ] **Step 5: Run the route test to verify it passes**

Run: `bun --cwd apps/web test app/api/polls/[pollId]/vote/route.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add apps/web/app/api/polls/[pollId]/route.ts apps/web/app/api/polls/[pollId]/vote/route.ts apps/web/app/api/polls/[pollId]/vote/route.test.ts
git commit -m "feat: add signed chapter vote api"
```

## Task 7: Vote Panel Client

**Files:**
- Create: `apps/web/lib/polls/client.ts`
- Create: `apps/web/components/vote-panel.tsx`
- Create: `apps/web/components/vote-panel.test.tsx`

- [ ] **Step 1: Write failing UI tests for voting power presentation**

Create `apps/web/components/vote-panel.test.tsx`:

```tsx
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { VotePanel } from "./vote-panel";

describe("VotePanel", () => {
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
    expect(screen.getAllByRole("button", { name: /Cast 1x Signal/i }).length).toBeGreaterThan(0);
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
    expect(screen.getAllByRole("button", { name: /Cast 100x Holder Signal/i }).length).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `bun --cwd apps/web test components/vote-panel.test.tsx`

Expected: FAIL because `VotePanel` does not exist.

- [ ] **Step 3: Add browser API helpers**

Create `apps/web/lib/polls/client.ts`:

```ts
import type { PollOptionId } from "./config";

export async function fetchPollResults(pollId: string) {
  const response = await fetch(`/api/polls/${pollId}`);

  if (!response.ok) {
    throw new Error("Failed to load poll results.");
  }

  return response.json();
}

export async function submitSignedVote(input: {
  pollId: string;
  optionId: PollOptionId;
  message: string;
  signature: string;
}) {
  const response = await fetch(`/api/polls/${input.pollId}/vote`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      optionId: input.optionId,
      message: input.message,
      signature: input.signature,
    }),
  });

  if (!response.ok) {
    const errorBody = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(errorBody?.error ?? "Failed to submit vote.");
  }

  return response.json();
}
```

- [ ] **Step 4: Add the vote panel**

Create `apps/web/components/vote-panel.tsx`:

```tsx
"use client";

import { RadioTower } from "lucide-react";
import { getChapterVotePoll, type PollOptionId } from "@/lib/polls/config";

type VotePanelProps = {
  accountAddress?: string;
  hasSft: boolean;
  isSubmitting: boolean;
  selectedOptionId: PollOptionId | null;
  onVote: (optionId: PollOptionId) => void;
};

export function VotePanel({ accountAddress, hasSft, isSubmitting, selectedOptionId, onVote }: VotePanelProps) {
  const poll = getChapterVotePoll();
  const signalLabel = hasSft ? "Signal Strength: 100x Holder Amplifier Active" : "Signal Strength: 1x Civilian Noise";
  const buttonLabel = hasSft ? "Cast 100x Holder Signal" : "Cast 1x Signal";

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-6 text-[#e1e2eb]">
      <div className="mb-6 flex flex-col gap-3 border-b border-white/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#14d1ff]">Chapter 2</p>
          <h2 className="font-display text-3xl font-bold tracking-normal">{poll.title}</h2>
          <p className="mt-2 text-sm text-[#c1c6d6]">{poll.subtitle}</p>
        </div>
        <div className="rounded-lg border border-[#adc7ff]/25 bg-white/[0.04] px-4 py-3 font-mono text-xs uppercase tracking-[0.12em] text-[#adc7ff]">
          {accountAddress ? signalLabel : "Connect Wallet To Make Noise"}
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        {poll.options.map((option) => (
          <article
            className={`flex min-h-[19rem] flex-col justify-between rounded-lg border bg-[rgba(16,19,26,0.58)] p-4 shadow-[0_18px_42px_rgba(0,0,0,0.36)] backdrop-blur-xl ${
              selectedOptionId === option.id ? "border-[#14d1ff] ring-1 ring-[#14d1ff]/55" : "border-white/10"
            }`}
            key={option.id}
          >
            <div className="space-y-3">
              <RadioTower className="h-5 w-5 text-[#14d1ff]" />
              <h3 className="text-base font-bold leading-6">{option.title}</h3>
              <p className="text-xs leading-5 text-[#c1c6d6]">{option.joke}</p>
              <p className="border-t border-white/10 pt-3 font-mono text-[11px] uppercase leading-4 tracking-[0.1em] text-[#adc7ff]">
                {option.signal}
              </p>
            </div>
            <button
              className="mt-4 h-11 rounded-lg border border-[#adc7ff]/20 bg-[#1a73e8]/90 px-3 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-white disabled:cursor-not-allowed disabled:opacity-55"
              disabled={!accountAddress || isSubmitting || !poll.isOpen}
              onClick={() => onVote(option.id)}
              type="button"
            >
              {buttonLabel}
            </button>
          </article>
        ))}
      </div>

      <p className="mt-5 text-center text-xs text-[#c1c6d6]">{poll.disclaimer}</p>
    </section>
  );
}
```

- [ ] **Step 5: Run the UI test to verify it passes**

Run: `bun --cwd apps/web test components/vote-panel.test.tsx`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add apps/web/lib/polls/client.ts apps/web/components/vote-panel.tsx apps/web/components/vote-panel.test.tsx
git commit -m "feat: add chapter vote panel"
```

## Task 8: Chapter Map And Returning Visitor State

**Files:**
- Create: `apps/web/lib/visit-state.ts`
- Create: `apps/web/lib/visit-state.test.ts`
- Create: `apps/web/components/chapter-map.tsx`
- Create: `apps/web/components/chapter-map.test.tsx`

- [ ] **Step 1: Write failing localStorage tests**

Create `apps/web/lib/visit-state.test.ts`:

```ts
import { beforeEach, describe, expect, it } from "vitest";
import { getHasVisited, markVisited } from "./visit-state";

describe("visit-state", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("starts as a first visit", () => {
    expect(getHasVisited()).toBe(false);
  });

  it("persists that the visitor has opened the dapp", () => {
    markVisited();
    expect(getHasVisited()).toBe(true);
  });
});
```

- [ ] **Step 2: Write failing chapter map tests**

Create `apps/web/components/chapter-map.test.tsx`:

```tsx
import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ChapterMap } from "./chapter-map";

describe("ChapterMap", () => {
  it("shows Chapter 1 completed when the wallet owns an SFT", () => {
    render(<ChapterMap hasSft onOpenChapter={vi.fn()} />);

    expect(screen.getByText("Chapter 1")).toBeInTheDocument();
    expect(screen.getByText("Completed")).toBeInTheDocument();
    expect(screen.getByText("Chapter 2")).toBeInTheDocument();
    expect(screen.getByText("Live Vote")).toBeInTheDocument();
  });

  it("keeps Chapter 1 available when the wallet has not minted", () => {
    render(<ChapterMap hasSft={false} onOpenChapter={vi.fn()} />);

    expect(screen.getByText("Mint Available")).toBeInTheDocument();
  });
});
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `bun --cwd apps/web test lib/visit-state.test.ts components/chapter-map.test.tsx`

Expected: FAIL because the files do not exist.

- [ ] **Step 4: Add visit-state helpers**

Create `apps/web/lib/visit-state.ts`:

```ts
const VISIT_KEY = "outage_chronicles_has_visited";

export function getHasVisited(storage: Storage = window.localStorage) {
  return storage.getItem(VISIT_KEY) === "1";
}

export function markVisited(storage: Storage = window.localStorage) {
  storage.setItem(VISIT_KEY, "1");
}
```

- [ ] **Step 5: Add the chapter map**

Create `apps/web/components/chapter-map.tsx`:

```tsx
"use client";

import { Droplet, RadioTower, Lock } from "lucide-react";

export type ChapterId = "concert" | "vote";

type ChapterMapProps = {
  hasSft: boolean;
  onOpenChapter: (chapter: ChapterId) => void;
};

export function ChapterMap({ hasSft, onOpenChapter }: ChapterMapProps) {
  return (
    <main className="relative isolate min-h-dvh overflow-hidden bg-black text-white">
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_50%_20%,rgba(20,209,255,0.14),transparent_42%),linear-gradient(180deg,#05070d,#0b0e14_52%,#020409)]" />
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 py-5 sm:px-7">
        <header className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Droplet className="h-9 w-9 text-[#237bff]" />
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#14d1ff]">Outage Chronicles</p>
              <h1 className="text-2xl font-bold tracking-normal">Chapter Select</h1>
            </div>
          </div>
        </header>

        <section className="grid flex-1 content-center gap-4 md:grid-cols-3">
          <button
            className={`min-h-[23rem] rounded-lg border p-5 text-left shadow-[0_20px_52px_rgba(0,0,0,0.42)] ${
              hasSft
                ? "border-white/10 bg-white/[0.035] grayscale"
                : "border-[#237bff]/45 bg-[#0f1726] shadow-[0_0_42px_rgba(35,123,255,0.18)]"
            }`}
            onClick={() => onOpenChapter("concert")}
            type="button"
          >
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#adc7ff]">Chapter 1</p>
            <h2 className="mt-3 text-2xl font-bold">The Outage Concert</h2>
            <p className="mt-3 text-sm leading-6 text-[#c1c6d6]">The first signal. Mint the SFT and enter the incident log.</p>
            <span className="mt-8 inline-flex rounded-md border border-white/10 px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] text-[#e1e2eb]">
              {hasSft ? "Completed" : "Mint Available"}
            </span>
          </button>

          <button
            className="min-h-[23rem] rounded-lg border border-[#14d1ff]/55 bg-[#102235] p-5 text-left shadow-[0_0_48px_rgba(20,209,255,0.2)]"
            onClick={() => onOpenChapter("vote")}
            type="button"
          >
            <RadioTower className="h-8 w-8 text-[#14d1ff]" />
            <p className="mt-5 font-mono text-xs uppercase tracking-[0.16em] text-[#14d1ff]">Chapter 2</p>
            <h2 className="mt-3 text-2xl font-bold">The Vote</h2>
            <p className="mt-3 text-sm leading-6 text-[#c1c6d6]">Everyone can vote. SFT holders broadcast with 100x signal.</p>
            <span className="mt-8 inline-flex rounded-md border border-[#14d1ff]/35 px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] text-[#14d1ff]">
              Live Vote
            </span>
          </button>

          <article className="min-h-[23rem] rounded-lg border border-white/10 bg-white/[0.025] p-5 text-left opacity-65">
            <Lock className="h-8 w-8 text-[#c1c6d6]" />
            <p className="mt-5 font-mono text-xs uppercase tracking-[0.16em] text-[#c1c6d6]">Chapter 3</p>
            <h2 className="mt-3 text-2xl font-bold">Classified Incident</h2>
            <p className="mt-3 text-sm leading-6 text-[#c1c6d6]">The next door opens after the community signal stabilizes.</p>
            <span className="mt-8 inline-flex rounded-md border border-white/10 px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] text-[#c1c6d6]">
              Locked
            </span>
          </article>
        </section>
      </div>
    </main>
  );
}
```

- [ ] **Step 6: Run the tests to verify they pass**

Run: `bun --cwd apps/web test lib/visit-state.test.ts components/chapter-map.test.tsx`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add apps/web/lib/visit-state.ts apps/web/lib/visit-state.test.ts apps/web/components/chapter-map.tsx apps/web/components/chapter-map.test.tsx
git commit -m "feat: add chapter map"
```

## Task 9: Integrate Chapter Flow And Signed Voting

**Files:**
- Modify: `apps/web/components/dapp-experience.tsx`
- Modify: `apps/web/components/dapp-experience.test.tsx`

- [ ] **Step 1: Extend component tests for first visit and returning visit**

Modify `apps/web/components/dapp-experience.test.tsx` with tests that:

```tsx
it("shows the concert start screen on first visit", async () => {
  window.localStorage.clear();
  const { default: DappExperience } = await import("./dapp-experience");

  render(<DappExperience />);

  expect(screen.getByRole("button", { name: /Start Concert/i })).toBeInTheDocument();
});

it("shows chapter select for returning visitors", async () => {
  window.localStorage.setItem("outage_chronicles_has_visited", "1");
  const { default: DappExperience } = await import("./dapp-experience");

  render(<DappExperience />);

  expect(screen.getByText("Chapter Select")).toBeInTheDocument();
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `bun --cwd apps/web test components/dapp-experience.test.tsx`

Expected: FAIL because `DappExperience` does not yet branch to chapter select.

- [ ] **Step 3: Wire chapter state into `DappSurface`**

Modify `apps/web/components/dapp-experience.tsx`:

```tsx
import { useSignPersonalMessage } from "@mysten/dapp-kit-react";
import { ChapterMap, type ChapterId } from "@/components/chapter-map";
import { VotePanel } from "@/components/vote-panel";
import { CHAPTER_2_POLL_ID, type PollOptionId } from "@/lib/polls/config";
import { createVoteMessage } from "@/lib/polls/signing";
import { submitSignedVote } from "@/lib/polls/client";
import { getHasVisited, markVisited } from "@/lib/visit-state";
```

Add state inside `DappSurface`:

```tsx
const signPersonalMessage = useSignPersonalMessage();
const [activeChapter, setActiveChapter] = useState<ChapterId | "map">("concert");
const [isVoteSubmitting, setIsVoteSubmitting] = useState(false);
const [selectedOptionId, setSelectedOptionId] = useState<PollOptionId | null>(null);

useEffect(() => {
  if (getHasVisited()) {
    setActiveChapter("map");
    return;
  }

  markVisited();
}, []);
```

Add a vote handler:

```tsx
const handleVote = useCallback(
  async (optionId: PollOptionId) => {
    if (!accountAddress) {
      setError("Connect wallet to make noise.");
      return;
    }

    setIsVoteSubmitting(true);
    setError(undefined);

    try {
      const issuedAt = new Date();
      const expiresAt = new Date(issuedAt.getTime() + 5 * 60_000);
      const message = createVoteMessage({
        pollId: CHAPTER_2_POLL_ID,
        optionId,
        walletAddress: accountAddress,
        nonce: crypto.randomUUID(),
        issuedAt: issuedAt.toISOString(),
        expiresAt: expiresAt.toISOString(),
      });
      const result = await signPersonalMessage.mutateAsync({
        message: new TextEncoder().encode(message),
      });

      await submitSignedVote({
        pollId: CHAPTER_2_POLL_ID,
        optionId,
        message,
        signature: result.signature,
      });

      setSelectedOptionId(optionId);
    } catch (voteError) {
      setError(getErrorMessage(voteError));
    } finally {
      setIsVoteSubmitting(false);
    }
  },
  [accountAddress, signPersonalMessage],
);
```

Add the view switch before returning the existing `AppShell`:

```tsx
if (activeChapter === "map") {
  return (
    <ChapterMap
      hasSft={Boolean(ownedSft)}
      onOpenChapter={(chapter) => setActiveChapter(chapter)}
    />
  );
}

if (activeChapter === "vote") {
  return (
    <main className="min-h-dvh bg-black text-white">
      <VotePanel
        accountAddress={accountAddress}
        hasSft={Boolean(ownedSft)}
        isSubmitting={isVoteSubmitting}
        onVote={handleVote}
        selectedOptionId={selectedOptionId}
      />
    </main>
  );
}
```

- [ ] **Step 4: Run the component tests**

Run: `bun --cwd apps/web test components/dapp-experience.test.tsx`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/web/components/dapp-experience.tsx apps/web/components/dapp-experience.test.tsx
git commit -m "feat: integrate chapter vote flow"
```

## Task 10: Cloudflare D1 Deployment Wiring

**Files:**
- Modify: `apps/web/wrangler.jsonc`
- Modify: `docs/deployment.md`

- [ ] **Step 1: Create the D1 database**

Run from `apps/web`:

```bash
bunx wrangler d1 create outage-chronicles-votes
```

Expected: Wrangler prints a `database_id` for `outage-chronicles-votes`.

- [ ] **Step 2: Add the D1 binding**

Modify `apps/web/wrangler.jsonc` by appending the complete `d1_databases` block printed by `bunx wrangler d1 create outage-chronicles-votes`. Keep the current `assets` binding and use `OUTAGE_VOTES_DB` as the D1 binding name. The committed file must contain the real Cloudflare-generated `database_id`.

- [ ] **Step 3: Apply the schema locally and remotely**

Run from `apps/web`:

```bash
bunx wrangler d1 execute OUTAGE_VOTES_DB --local --file db/chapter_vote.sql
bunx wrangler d1 execute OUTAGE_VOTES_DB --remote --file db/chapter_vote.sql
```

Expected: both commands complete without SQL errors.

- [ ] **Step 4: Document the deployment steps**

Update `docs/deployment.md` with:

```md
## Chapter 2 Vote Storage

Create the D1 database:

```bash
bunx wrangler d1 create outage-chronicles-votes
```

Add the returned database id to `apps/web/wrangler.jsonc` under the `OUTAGE_VOTES_DB` binding.

Apply the schema:

```bash
bunx wrangler d1 execute OUTAGE_VOTES_DB --local --file db/chapter_vote.sql
bunx wrangler d1 execute OUTAGE_VOTES_DB --remote --file db/chapter_vote.sql
```

Set `NEXT_PUBLIC_CHAPTER_2_POLL_CLOSES_AT` to the UTC close time used for the live vote.
```

- [ ] **Step 5: Commit**

```bash
git add apps/web/wrangler.jsonc docs/deployment.md
git commit -m "docs: add chapter vote d1 deployment"
```

## Task 11: Full Verification

**Files:**
- No new files.

- [ ] **Step 1: Run focused tests**

Run:

```bash
bun --cwd apps/web test lib/polls/config.test.ts lib/polls/results.test.ts lib/polls/signing.test.ts lib/server/holder.test.ts lib/server/vote-store.test.ts components/chapter-map.test.tsx components/vote-panel.test.tsx components/dapp-experience.test.tsx
```

Expected: PASS for all focused tests.

- [ ] **Step 2: Run the full frontend test suite**

Run:

```bash
bun --cwd apps/web test
```

Expected: PASS.

- [ ] **Step 3: Run typecheck**

Run:

```bash
bun --cwd apps/web typecheck
```

Expected: PASS with no TypeScript errors.

- [ ] **Step 4: Run production build**

Run:

```bash
bun --cwd apps/web build
```

Expected: PASS and `.next` output is generated.

- [ ] **Step 5: Run Cloudflare build**

Run:

```bash
bun --cwd apps/web cf:build
```

Expected: PASS and `.open-next` output is generated.

- [ ] **Step 6: Manual UI smoke test**

Run:

```bash
bun --cwd apps/web dev
```

Open `http://localhost:3000` and verify:

- First visit shows the existing concert start screen.
- Returning visit shows Chapter Select.
- Chapter 1 is grayscale and marked Completed when the connected wallet owns an SFT.
- Chapter 2 is colorful and marked Live Vote.
- Disconnected voting panel says `Connect Wallet To Make Noise`.
- Non-holder connected wallet shows `Signal Strength: 1x Civilian Noise`.
- Holder connected wallet shows `Signal Strength: 100x Holder Amplifier Active`.
- Vote submission requests a wallet signature, not a transaction.

- [ ] **Step 7: Commit final fixes**

```bash
git status --short
git add apps/web docs
git commit -m "feat: launch chapter vote experience"
```

## Self-Review

- Spec coverage: The plan covers returning-visitor chapter mode, Chapter 1 completed state, Chapter 2 live vote state, wallet-required voting, 1x public weight, 100x SFT holder weight, latest-vote-wins storage, vote history storage, signed-message verification, D1 persistence, and result aggregation.
- Scope check: No Move changes are required because current `OutageSft` ownership already provides the holder signal. No admin dashboard is included in this MVP; poll options and deadline are static config.
- Ambiguity resolved: localStorage controls default UI only, not voting eligibility or chapter completion. Backend computes `hasSft` and `weight`; frontend never supplies trusted weight.
- Risk to check during execution: verify the exact `useSignPersonalMessage` return shape from `@mysten/dapp-kit-react` after dependencies are installed. The planned integration expects `mutateAsync({ message: Uint8Array })` to return `{ signature: string }`; update the integration test and handler call if the installed package exposes a different field name.
