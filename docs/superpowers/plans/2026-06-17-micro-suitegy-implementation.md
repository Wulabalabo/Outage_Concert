# Micro SUItegy Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the `$MSUI` MVP: a deposit-only Sui `Coin<MSUI>` mint protocol, a Chapter 3 Micro SUItegy dashboard/mint surface, and a later generalized holder-signal path without weakening existing Outage SFT or Chapter 2 vote behavior.

**Architecture:** Add a separate `contracts/micro_suitegy` Move package for `Coin<MSUI>`, `ReserveState`, and `TreasuryVault`; add isolated frontend config/read/transaction helpers under `apps/web/lib/sui/`; add a new `MicroSuitegyPanel` routed from Chapter 3. Keep governance signal-only in the MVP and do not ship redeem, treasury withdrawal, risk-sleeve, or generalized D1 proposal execution until later tasks explicitly add those surfaces.

**Tech Stack:** Sui Move 2024.beta, Sui `Coin<T>`, Next.js App Router, React, TypeScript, `@mysten/sui`, `@mysten/dapp-kit-react`, Vitest, Cloudflare OpenNext/D1 for later signal voting.

---

## Scope Check

This feature spans three subsystems:

1. Move protocol for `$MSUI` minting and deposit-only treasury custody.
2. Frontend Chapter 3 strategy room with wallet, read model, and mint transaction.
3. Generalized signal voting, which builds on the existing Chapter 2 D1 poll but is not the same system.

Implementation must happen in that order. Do not start the generalized signal backend until the Move package and Chapter 3 mint surface are independently verified.

## Commit Discipline For Every Task

Before every commit step in this plan:

```powershell
git status --short
git diff --cached --name-only
git diff --cached --check
```

Expected:

- Only files listed in that task's **Files** section are staged.
- No unrelated local changes are staged.
- Whitespace check is clean.

If unrelated files are staged, unstage them before committing. Do not use blanket staging when the worktree is dirty.

## File Structure

### New Contract Files

- Create `contracts/micro_suitegy/Move.toml`: new Move package with address `micro_suitegy = "0x0"`.
- Create `contracts/micro_suitegy/sources/msui.move`: `Coin<MSUI>`, `ReserveState`, `TreasuryVault`, minting, admin pause/rate functions, optional signal burn, and deposit-only invariants.
- Create `contracts/micro_suitegy/tests/msui_tests.move`: Move tests for init, mint, pause, cap, treasury deposit, no redeem, no withdrawal, and optional signal burn.

### Root Scripts

- Modify `package.json`: add `move:msui:build` and `move:msui:test`; keep existing Outage SFT scripts unchanged.

### Frontend Sui Helpers

- Create `apps/web/lib/sui/micro-suitegy-config.ts`: parse `NEXT_PUBLIC_MICRO_SUITEGY_*` and `NEXT_PUBLIC_MSUI_COIN_TYPE`.
- Create `apps/web/lib/sui/micro-suitegy-config.test.ts`: missing/valid config coverage.
- Create `apps/web/lib/sui/micro-suitegy-objects.ts`: parse `ReserveState`, `TreasuryVault`, and owned `Coin<MSUI>` data.
- Create `apps/web/lib/sui/micro-suitegy-objects.test.ts`: object parsing fixtures.
- Create `apps/web/lib/sui/micro-suitegy-transactions.ts`: build mint and admin transactions.
- Create `apps/web/lib/sui/micro-suitegy-transactions.test.ts`: target strings and transaction construction.

### Frontend UI

- Create `apps/web/components/micro-suitegy-panel.tsx`: Chapter 3 dashboard and mint panel.
- Create `apps/web/components/micro-suitegy-panel.test.tsx`: state/copy/mint form coverage.
- Modify `apps/web/components/chapter-map.tsx`: add Chapter 3 as unlocked Micro SUItegy.
- Modify `apps/web/components/chapter-map.test.tsx`: Chapter 3 state and click coverage.
- Modify `apps/web/components/dapp-experience.tsx`: add `strategy` chapter, load `$MSUI` state, execute mint.
- Modify `apps/web/components/dapp-experience.test.tsx`: Chapter 3 routing and wallet/config states.

### Later Signal Backend

- Modify `apps/web/lib/polls/config.ts`: introduce generic poll/proposal config without breaking `CHAPTER_2_POLL_ID`.
- Modify `apps/web/lib/polls/signing.ts`: support proposal-scoped signed messages.
- Modify `apps/web/lib/server/vote-store.ts`: support proposal votes and keep Chapter 2 vote compatibility.
- Modify `apps/web/db/chapter_vote.sql`: add migration-compatible proposal tables; do not destroy existing tables.
- Modify `apps/web/app/api/polls/[pollId]/route.ts` and `.../vote/route.ts`: preserve Chapter 2 behavior and add generic proposal behavior.
- Add or update tests alongside every changed file.

---

### Task 1: Scaffold The `$MSUI` Move Package

**Files:**
- Create: `contracts/micro_suitegy/Move.toml`
- Create: `contracts/micro_suitegy/sources/msui.move`
- Create: `contracts/micro_suitegy/tests/msui_tests.move`
- Modify: `package.json`

- [ ] **Step 1: Add root scripts for the new package**

Modify `package.json` scripts:

```json
"move:msui:build": "sui move build --path contracts/micro_suitegy",
"move:msui:test": "sui move test --path contracts/micro_suitegy"
```

Do not remove or rename `move:build` / `move:test`; they still target the existing Outage SFT package.

- [ ] **Step 2: Create `Move.toml`**

Use the existing package style:

```toml
[package]
name = "micro_suitegy"
edition = "2024.beta"

[addresses]
micro_suitegy = "0x0"
```

- [ ] **Step 3: Create a minimal `msui.move` module**

Start with the module, structs, constants, and init skeleton only:

```move
module micro_suitegy::msui;

use sui::balance::{Self, Balance};
use sui::coin::{Self, Coin, TreasuryCap};
use sui::sui::SUI;
use sui::transfer;
use sui::tx_context::{Self, TxContext};
use sui::url;

const E_MINT_PAUSED: u64 = 0;
const E_MINT_TOO_SMALL: u64 = 1;
const E_MAX_SUPPLY_EXCEEDED: u64 = 2;
const E_MINT_OVERFLOW: u64 = 3;

const MIST_PER_SUI: u128 = 1_000_000_000;
const MSUI_BASE_UNITS_PER_MSUI: u128 = 1_000_000_000;
const DEFAULT_MINT_RATE_MSUI_PER_SUI: u64 = 1_000;
const DEFAULT_MIN_MINT_MIST: u64 = 100_000_000;
const DEFAULT_MAX_SUPPLY_BASE_UNITS: u64 = 1_000_000_000_000_000_000;

public struct MSUI has drop {}

public struct AdminCap has key, store {
    id: UID,
}

public struct ReserveState has key {
    id: UID,
    treasury_cap: TreasuryCap<MSUI>,
    mint_enabled: bool,
    mint_rate_msui_per_sui: u64,
    min_mint_mist: u64,
    max_supply_base_units: u64,
    total_minted_base_units: u64,
    total_burned_for_signal_base_units: u64,
    redeem_status: u8,
    risk_sleeve_status: u8,
    governance_mode: u8,
}

public struct TreasuryVault has key {
    id: UID,
    balance: Balance<SUI>,
    total_sui_received_mist: u64,
    total_sui_withdrawn_mist: u64,
    reserved_sui_mist: u64,
    deployed_sui_mist: u64,
}
```

If Sui framework function signatures differ locally, adjust to the current installed framework while preserving the same public objects and invariants.

- [ ] **Step 4: Write initial tests that assert objects are created**

In `contracts/micro_suitegy/tests/msui_tests.move`, write a test that initializes the package test state and asserts:

- `ReserveState.mint_enabled == false` or the selected deployment default.
- `TreasuryVault.total_sui_received_mist == 0`.
- `TreasuryVault.total_sui_withdrawn_mist == 0`.
- `ReserveState.redeem_status == Disabled`.
- `ReserveState.risk_sleeve_status == Disabled`.

- [ ] **Step 5: Run the Move test and confirm the expected failure**

Run:

```powershell
bun run move:msui:test
```

Expected before full implementation: failure caused by missing init/test helper or incomplete accessors, not a dependency/path failure.

If dependency fetch fails because of sandbox/network limits, rerun the same command with required network approval before interpreting the result.

- [ ] **Step 6: Implement init/test helper and accessors**

Implement:

- `fun init(witness: MSUI, ctx: &mut TxContext)`
- `#[test_only] public fun init_for_testing(ctx: &mut TxContext)`
- Read accessors for mint enabled, mint rate, min mint, max supply, totals, redeem status, risk status, governance mode, and treasury counters.

The init function must:

- Create metadata for `Micro SUItegy` / `MSUI` / decimals `9`.
- Store `TreasuryCap<MSUI>` inside `ReserveState`.
- Transfer `AdminCap` to `ctx.sender()`.
- Share `ReserveState`.
- Share `TreasuryVault`.

- [ ] **Step 7: Run package tests**

Run:

```powershell
bun run move:msui:test
```

Expected: init/accessor tests pass.

- [ ] **Step 8: Commit**

```powershell
git add package.json contracts/micro_suitegy
git diff --cached --check
git commit -m "feat(move): scaffold msui reserve package"
```

---

### Task 2: Implement Deposit-Only `$MSUI` Minting

**Files:**
- Modify: `contracts/micro_suitegy/sources/msui.move`
- Modify: `contracts/micro_suitegy/tests/msui_tests.move`

- [ ] **Step 1: Write failing mint tests**

Add tests for:

- Mint fails when `mint_enabled == false`.
- Admin can enable mint.
- Mint below `100_000_000` MIST aborts.
- Minting `1 SUI` creates `1,000 MSUI` base-unit equivalent.
- Treasury balance increases by the full SUI payment.
- `total_minted_base_units` increases.
- `total_sui_withdrawn_mist` remains `0`.
- Mint beyond `max_supply_base_units` aborts.

- [ ] **Step 2: Run tests and confirm failure**

Run:

```powershell
bun run move:msui:test
```

Expected: failures for missing `mint`, admin enable, and mint math.

- [ ] **Step 3: Implement mint math**

Implement helper logic equivalent to:

```text
msui_base_units =
  payment_mist * mint_rate_msui_per_sui * MSUI_BASE_UNITS_PER_MSUI / MIST_PER_SUI
```

Implementation requirements:

- Use `u128` multiplication.
- Abort on overflow or narrowing beyond `u64`.
- Abort if payment is below min.
- Abort if minted amount is zero.
- Abort if the max supply would be exceeded.

- [ ] **Step 4: Implement `mint`**

`mint(state, treasury, payment, ctx)` must:

- Require mint enabled.
- Convert `Coin<SUI>` into `Balance<SUI>` and join it into `TreasuryVault.balance`.
- Mint `Coin<MSUI>` with the `TreasuryCap<MSUI>` stored in `ReserveState`.
- Transfer `Coin<MSUI>` to `ctx.sender()`.
- Update `total_minted_base_units` and `total_sui_received_mist`.
- Emit a mint event.

- [ ] **Step 5: Implement admin functions**

Add:

- `set_mint_enabled(&AdminCap, &mut ReserveState, bool)`
- `set_mint_rate(&AdminCap, &mut ReserveState, u64)`

Do not add:

- `set_redeem_enabled`
- `redeem`
- treasury withdrawal
- risk-sleeve execution

- [ ] **Step 6: Run tests**

Run:

```powershell
bun run move:msui:test
```

Expected: all mint and custody tests pass.

- [ ] **Step 7: Commit**

```powershell
git add contracts/micro_suitegy
git diff --cached --check
git commit -m "feat(move): add deposit-only msui mint"
```

---

### Task 3: Add Frontend `$MSUI` Config And Object Parsers

**Files:**
- Create: `apps/web/lib/sui/micro-suitegy-config.ts`
- Create: `apps/web/lib/sui/micro-suitegy-config.test.ts`
- Create: `apps/web/lib/sui/micro-suitegy-objects.ts`
- Create: `apps/web/lib/sui/micro-suitegy-objects.test.ts`

- [ ] **Step 1: Write config parser tests**

Create tests that cover:

```ts
expect(parseMicroSuitegyConfig({
  NEXT_PUBLIC_SUI_NETWORK: "testnet",
  NEXT_PUBLIC_MICRO_SUITEGY_PACKAGE_ID: "0xabc",
  NEXT_PUBLIC_MICRO_SUITEGY_RESERVE_STATE_ID: "0xstate",
  NEXT_PUBLIC_MICRO_SUITEGY_TREASURY_VAULT_ID: "0xvault",
  NEXT_PUBLIC_MICRO_SUITEGY_ADMIN_CAP_ID: "0xadmin",
  NEXT_PUBLIC_MSUI_COIN_TYPE: "0xabc::msui::MSUI",
}).isConfigured).toBe(true);
```

Also test missing values return `isConfigured: false` plus a useful `missing` list.

- [ ] **Step 2: Run config tests and confirm failure**

Run:

```powershell
bun --cwd apps/web vitest run lib/sui/micro-suitegy-config.test.ts
```

Expected: file/module missing failure.

- [ ] **Step 3: Implement `micro-suitegy-config.ts`**

Export:

- `type MicroSuitegyConfig`
- `parseMicroSuitegyConfig(env = process.env)`
- `microSuitegyConfig`

Keep it separate from `apps/web/lib/sui/config.ts` so existing Outage SFT deployment config is untouched.

- [ ] **Step 4: Write object parser tests**

Use fixtures that mimic Sui object JSON for:

- `ReserveState`
- `TreasuryVault`
- owned `Coin<MSUI>`

Tests should reject wrong object types and malformed values.

- [ ] **Step 5: Implement object parsers**

Export:

- `parseReserveStateObject`
- `parseTreasuryVaultObject`
- `findOwnedMsuiCoinBalance`
- `msuiCoinType(packageId: string)`
- Display helpers for converting base units to user text.

- [ ] **Step 6: Run tests**

Run:

```powershell
bun --cwd apps/web vitest run lib/sui/micro-suitegy-config.test.ts lib/sui/micro-suitegy-objects.test.ts
```

Expected: parser tests pass.

- [ ] **Step 7: Commit**

```powershell
git add apps/web/lib/sui/micro-suitegy-config.ts apps/web/lib/sui/micro-suitegy-config.test.ts apps/web/lib/sui/micro-suitegy-objects.ts apps/web/lib/sui/micro-suitegy-objects.test.ts
git diff --cached --check
git commit -m "feat(web): add micro suitegy sui readers"
```

---

### Task 4: Add `$MSUI` Transaction Builders

**Files:**
- Create: `apps/web/lib/sui/micro-suitegy-transactions.ts`
- Create: `apps/web/lib/sui/micro-suitegy-transactions.test.ts`

- [ ] **Step 1: Write transaction tests**

Cover target builders:

```ts
expect(msuiMintTarget("0xabc")).toBe("0xabc::msui::mint");
expect(msuiSetMintEnabledTarget("0xabc")).toBe("0xabc::msui::set_mint_enabled");
expect(msuiSetMintRateTarget("0xabc")).toBe("0xabc::msui::set_mint_rate");
```

Cover transaction builder behavior:

- Mint splits the requested SUI amount from gas.
- Mint passes `ReserveState`, `TreasuryVault`, and the payment coin.
- Admin functions pass `AdminCap` and `ReserveState`.

- [ ] **Step 2: Run tests and confirm failure**

Run:

```powershell
bun --cwd apps/web vitest run lib/sui/micro-suitegy-transactions.test.ts
```

Expected: missing module failure.

- [ ] **Step 3: Implement transaction builders**

Export:

- `msuiMintTarget`
- `msuiSetMintEnabledTarget`
- `msuiSetMintRateTarget`
- `buildMsuiMintTransaction`
- `buildSetMsuiMintEnabledTransaction`
- `buildSetMsuiMintRateTransaction`

Use `Transaction` from `@mysten/sui/transactions`, matching existing `apps/web/lib/sui/transactions.ts` style.

- [ ] **Step 4: Run tests**

Run:

```powershell
bun --cwd apps/web vitest run lib/sui/micro-suitegy-transactions.test.ts
```

Expected: transaction tests pass.

- [ ] **Step 5: Commit**

```powershell
git add apps/web/lib/sui/micro-suitegy-transactions.ts apps/web/lib/sui/micro-suitegy-transactions.test.ts
git diff --cached --check
git commit -m "feat(web): add msui transaction builders"
```

---

### Task 5: Build The Micro SUItegy Panel In Mock/Read-Only Mode

**Files:**
- Create: `apps/web/components/micro-suitegy-panel.tsx`
- Create: `apps/web/components/micro-suitegy-panel.test.tsx`

- [ ] **Step 1: Write component tests first**

Test states:

- Not configured: shows setup state.
- Configured but wallet disconnected: shows treasury metrics and disabled mint button.
- Wallet connected: enables SUI amount input when mint is open.
- No phase-one redemption claim text is visible.
- Token is transferable and market-priced text is visible.
- Mint rate is not NAV text is visible.
- No treasury ownership claim text is visible.
- Treasury value can go down text is visible.
- 2x SUI exposure can lose money quickly and may be liquidated text is visible.
- Not investment advice text is visible.
- No fiduciary-duty language is visible.
- Redeem disabled text is visible.
- Risk sleeve disabled text is visible.
- "This is not staking" text is visible.
- "MVP votes are holder signals" text is visible.
- "Future redemption, burn, and 2x policy require governance and additional protocol work" text is visible.
- Initial governance panel proposals are visible: continue accumulation, pause issuance, buyback/burn research, keep 2x disabled, research 2x activation.
- Governance panel marks proposals as signal-only and does not imply automatic execution.
- Mint estimate displays expected `$MSUI` for `1 SUI`.

- [ ] **Step 2: Run component tests and confirm failure**

Run:

```powershell
bun --cwd apps/web vitest run components/micro-suitegy-panel.test.tsx
```

Expected: missing component failure.

- [ ] **Step 3: Implement `MicroSuitegyPanel` props**

Use controlled props so the component is easy to test:

```ts
type MicroSuitegyPanelProps = {
  accountAddress?: string;
  configState: "missing" | "ready";
  treasurySuiText: string;
  totalMintedText: string;
  walletMsuiText: string;
  mintRateText: string;
  isMintEnabled: boolean;
  isMintPending: boolean;
  signalProposals?: Array<{
    id: string;
    title: string;
    status: "signal-only" | "queued" | "executed" | "rejected";
  }>;
  error?: string;
  digest?: string;
  onMint: (suiAmount: string) => void;
};
```

- [ ] **Step 4: Implement the dashboard UI**

Follow the existing Incident Control Room style:

- restrained dashboard layout
- no nested cards
- 8px radius or existing style
- clear operational labels
- compact risk copy
- visible governance/signal panel
- no landing-page hero

Required panel sections:

- Treasury metrics.
- Mint form.
- Rights/risk copy.
- Signal-only governance proposals.
- Disabled future modules.

- [ ] **Step 5: Run tests**

Run:

```powershell
bun --cwd apps/web vitest run components/micro-suitegy-panel.test.tsx
```

Expected: panel tests pass.

- [ ] **Step 6: Commit**

```powershell
git add apps/web/components/micro-suitegy-panel.tsx apps/web/components/micro-suitegy-panel.test.tsx
git diff --cached --check
git commit -m "feat(web): add micro suitegy panel"
```

---

### Task 6: Unlock Chapter 3 And Route To The Panel

**Files:**
- Modify: `apps/web/components/chapter-map.tsx`
- Modify: `apps/web/components/chapter-map.test.tsx`
- Modify: `apps/web/components/dapp-experience.tsx`
- Modify: `apps/web/components/dapp-experience.test.tsx`

- [ ] **Step 1: Write failing Chapter Map tests**

Update tests to expect:

- `ChapterId` includes `"strategy"`.
- Chapter 3 renders `Micro SUItegy`.
- Chapter 3 is clickable.
- Clicking Chapter 3 calls `onOpenChapter("strategy")`.

- [ ] **Step 2: Run Chapter Map tests and confirm failure**

Run:

```powershell
bun --cwd apps/web vitest run components/chapter-map.test.tsx
```

Expected: tests fail because Chapter 3 is locked/static.

- [ ] **Step 3: Update `chapter-map.tsx`**

Change:

```ts
export type ChapterId = "concert" | "vote";
```

to:

```ts
export type ChapterId = "concert" | "vote" | "strategy";
```

Replace the locked Chapter 3 article with a button that opens `"strategy"`. Keep the shared header and layout stable.

- [ ] **Step 4: Write DappSurface routing tests**

Update tests to expect:

- Chapter 3 opens `MicroSuitegyPanel`.
- Returning to chapters still works.
- Existing concert and vote routes still work.

- [ ] **Step 5: Update `dapp-experience.tsx`**

Add `"strategy"` to active chapter state and render `MicroSuitegyPanel` behind the existing `AppShell` / `ChapterPageHeader` pattern.

- [ ] **Step 6: Run focused tests**

Run:

```powershell
bun --cwd apps/web vitest run components/chapter-map.test.tsx components/dapp-experience.test.tsx components/micro-suitegy-panel.test.tsx
```

Expected: focused tests pass.

- [ ] **Step 7: Commit**

```powershell
git add apps/web/components/chapter-map.tsx apps/web/components/chapter-map.test.tsx apps/web/components/dapp-experience.tsx apps/web/components/dapp-experience.test.tsx
git diff --cached --check
git commit -m "feat(web): route chapter 3 to micro suitegy"
```

---

### Task 7: Wire Live Chain Reads And Mint Execution

**Files:**
- Modify: `apps/web/components/dapp-experience.tsx`
- Modify: `apps/web/components/dapp-experience.test.tsx`
- Modify: `apps/web/components/micro-suitegy-panel.tsx`
- Modify: `apps/web/components/micro-suitegy-panel.test.tsx`

- [ ] **Step 1: Write failing integration tests around config states**

Cover:

- Missing Micro SUItegy config does not break existing Concert/Vote flows.
- Missing Micro SUItegy config disables only Chapter 3 mint.
- Existing `dappConfig` and Outage SFT config remain independent.

- [ ] **Step 2: Add live read flow**

In `DappSurface`, add a separate Micro SUItegy refresh path:

- Fetch `ReserveState`.
- Fetch `TreasuryVault`.
- Fetch connected wallet owned `Coin<MSUI>` balance.
- Keep failures scoped to Chapter 3 state.

Do not merge this state into existing `MintConfigView`.

- [ ] **Step 3: Add mint execution flow**

Use `buildMsuiMintTransaction` and existing `dAppKit.signAndExecuteTransaction` style.

States:

- `isMsuiMinting`
- `msuiDigest`
- `msuiError`

On success, refresh Micro SUItegy state only.

- [ ] **Step 4: Run focused tests**

Run:

```powershell
bun --cwd apps/web vitest run components/dapp-experience.test.tsx components/micro-suitegy-panel.test.tsx lib/sui/micro-suitegy-objects.test.ts lib/sui/micro-suitegy-transactions.test.ts
```

Expected: focused tests pass.

- [ ] **Step 5: Run typecheck**

Run:

```powershell
bun run web:typecheck
```

Expected: TypeScript passes.

- [ ] **Step 6: Commit**

```powershell
git add apps/web/components/dapp-experience.tsx apps/web/components/dapp-experience.test.tsx apps/web/components/micro-suitegy-panel.tsx apps/web/components/micro-suitegy-panel.test.tsx
git diff --cached --check
git commit -m "feat(web): wire live msui mint flow"
```

---

### Task 8: Generalize Holder Signal Voting

**Files:**
- Modify: `apps/web/lib/polls/config.ts`
- Modify: `apps/web/lib/polls/config.test.ts`
- Modify: `apps/web/lib/polls/signing.ts`
- Modify: `apps/web/lib/polls/signing.test.ts`
- Modify: `apps/web/lib/server/vote-store.ts`
- Modify: `apps/web/lib/server/vote-store.test.ts`
- Modify: `apps/web/components/micro-suitegy-panel.tsx`
- Modify: `apps/web/components/micro-suitegy-panel.test.tsx`
- Modify: `apps/web/db/chapter_vote.sql`
- Modify: `apps/web/app/api/polls/[pollId]/route.ts`
- Modify: `apps/web/app/api/polls/[pollId]/route.test.ts`
- Modify: `apps/web/app/api/polls/[pollId]/vote/route.ts`
- Modify: `apps/web/app/api/polls/[pollId]/vote/route.test.ts`

- [ ] **Step 1: Write config tests for multiple poll/proposal definitions**

Keep `CHAPTER_2_POLL_ID` behavior unchanged and add a Micro SUItegy signal proposal id, for example:

```ts
export const MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID = "micro-suitegy-accumulation-signal";
```

Tests must prove Chapter 2 options and weighting still work.

- [ ] **Step 2: Design D1 migration as additive**

Extend `chapter_vote.sql` with additive tables only:

- `signal_proposals`
- `signal_votes`
- `signal_vote_events`

Do not drop existing `votes`, `vote_events`, or `poll_admin_state`.

- [ ] **Step 3: Write vote-store tests before changing implementation**

Cover:

- records Chapter 2 vote as before
- records proposal signal vote
- rejects duplicate nonce per proposal
- returns proposal aggregate
- preserves weighted/raw count distinction

- [ ] **Step 4: Write governance panel integration tests**

Update `micro-suitegy-panel.test.tsx` to cover:

- Proposal states render as `signal-only`, `queued`, `executed`, or `rejected`.
- Signal-only proposals do not render automatic execution language.
- A missing backend proposal list falls back to static research proposals.
- Copy still shows no phase-one redemption claim, market-priced token, mint rate is not NAV, and future modules require additional governance/protocol work.

- [ ] **Step 5: Generalize signing**

Add proposal-scoped message parsing while preserving Chapter 2 message compatibility. Include max-age/skew and nonce behavior.

- [ ] **Step 6: Update routes**

Keep current Chapter 2 route behavior:

- unsupported poll IDs still 404 unless configured
- closed Chapter 2 poll still blocks POST
- SFT holder weight still computed server-side

Add proposal route behavior:

- returns proposal state
- accepts signed signal vote
- records nonce per proposal
- returns raw/weighted counts

- [ ] **Step 7: Wire proposal state into Chapter 3 UI**

Connect proposal state returned by the generalized poll route to `MicroSuitegyPanel.signalProposals`.

Rules:

- Chapter 3 must still render when the proposal backend is unavailable.
- Backend failure should show a compact signal-status warning, not block minting.
- UI must keep saying signals are non-binding unless a proposal status is explicitly executed.

- [ ] **Step 8: Run focused server and panel tests**

Run:

```powershell
bun --cwd apps/web vitest run lib/polls/config.test.ts lib/polls/signing.test.ts lib/server/vote-store.test.ts app/api/polls/[pollId]/route.test.ts app/api/polls/[pollId]/vote/route.test.ts components/micro-suitegy-panel.test.tsx
```

If PowerShell treats `[pollId]` as a wildcard in ad-hoc file reads, use `-LiteralPath`; Vitest path arguments should be passed as shown or quoted if needed.

- [ ] **Step 9: Commit**

```powershell
git add apps/web/lib/polls apps/web/lib/server apps/web/db/chapter_vote.sql apps/web/app/api/polls apps/web/components/micro-suitegy-panel.tsx apps/web/components/micro-suitegy-panel.test.tsx
git diff --cached --check
git commit -m "feat(web): generalize holder signal voting"
```

---

### Task 9: Final Verification And Documentation

**Files:**
- Modify: `docs/deployment.md`
- Modify: `docs/superpowers/specs/2026-06-16-micro-suitegy-design.md` only if implementation changes the accepted constants or scope.

- [ ] **Step 1: Update deployment docs**

Document:

- How to build/test `contracts/micro_suitegy`.
- Required `NEXT_PUBLIC_MICRO_SUITEGY_*` env vars.
- That `NEXT_PUBLIC_*` values are build-time bundled.
- That Chapter 3 mint can run without generalized signal backend.
- That signal voting requires OpenNext Worker + D1, not static Pages-only hosting.

- [ ] **Step 2: Run Move tests**

Run:

```powershell
bun run move:msui:test
```

Expected: all Micro SUItegy Move tests pass.

- [ ] **Step 3: Run focused frontend tests**

Run:

```powershell
bun --cwd apps/web vitest run lib/sui/micro-suitegy-config.test.ts lib/sui/micro-suitegy-objects.test.ts lib/sui/micro-suitegy-transactions.test.ts components/micro-suitegy-panel.test.tsx components/chapter-map.test.tsx components/dapp-experience.test.tsx
```

Expected: focused tests pass.

- [ ] **Step 4: Run full frontend checks**

Run:

```powershell
bun run web:typecheck
bun run web:test
```

Expected: typecheck passes and Vitest passes.

- [ ] **Step 5: Run manual desktop/mobile strategy room checks**

Start the app using the repo-appropriate mode for the feature under test:

- For Chapter 3 frontend-only checks before signal routes: `bun run web:dev`.
- For signal route checks after Task 8: use OpenNext/Cloudflare preview because D1-backed APIs are not fully represented by plain `next dev`.

Manual checklist:

- Desktop Chapter Map shows Chapter 3 as Micro SUItegy and opens the strategy room.
- Mobile Chapter Map shows Chapter 3 without text overlap.
- Wallet disconnected state keeps mint disabled.
- Wallet connected state shows SUI amount input and estimated `$MSUI`.
- Mint pending/success/error states fit inside the panel.
- Required copy is visible: not staking, no redemption claim, transferable/market-priced, mint rate is not NAV, MVP signals are not automatic execution, future redeem/burn/2x requires more governance/protocol work.
- Risk boundary copy is visible: no treasury ownership claim, treasury value can go down, 2x liquidation risk, not investment advice, and no fiduciary-duty language.
- Signal proposals display without implying automatic execution.
- Chinese copy renders as UTF-8 and does not show mojibake.

Capture screenshots or browser notes for desktop and mobile before marking this task complete.

- [ ] **Step 6: Run Cloudflare build if signal routes changed**

Run:

```powershell
bun run web:cf:build
```

Expected: OpenNext build completes and middleware manifest patch succeeds.

If this fails due sandbox/output path issues, capture the exact error and verify whether it matches prior Windows/OpenNext environment constraints before changing code.

- [ ] **Step 7: Run final diff checks**

Run:

```powershell
git status --short
git diff --check
```

Expected: only intended files changed and no whitespace errors.

- [ ] **Step 8: Commit docs and final cleanup**

```powershell
git add docs/deployment.md docs/superpowers/specs/2026-06-16-micro-suitegy-design.md
git diff --cached --check
git commit -m "docs: document micro suitegy deployment"
```

---

## Execution Order

1. Task 1: Move package scaffold.
2. Task 2: Deposit-only mint protocol.
3. Task 3: Frontend config/readers.
4. Task 4: Frontend transaction builders.
5. Task 5: Micro SUItegy panel.
6. Task 6: Chapter 3 routing.
7. Task 7: Live chain read and mint execution.
8. Task 8: Generalized holder signal voting.
9. Task 9: Final verification and deployment docs.

## Stop Conditions

Stop and ask for direction if:

- Sui framework APIs make storing `TreasuryCap<MSUI>` in `ReserveState` impossible without changing the custody design.
- `Coin<MSUI>` one-time witness requirements conflict with the proposed `micro_suitegy::msui` module layout.
- The user wants a different initial mint rate, minimum mint, or max supply.
- The user wants binding governance in MVP instead of signal-only governance.
- The user wants 2x exposure, redeem, buyback, or treasury withdrawal in MVP.
