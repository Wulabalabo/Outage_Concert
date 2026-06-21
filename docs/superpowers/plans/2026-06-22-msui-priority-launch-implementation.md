# MSUI Priority Launch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add mainnet-safe MSUI launch mechanics: sponsored SFT burn rewards, non-transferable voter mint passes, window-capped public minting, and deployment operations for snapshots and pass issuance.

**Architecture:** Extend `contracts/micro_suitegy` rather than replacing it. Keep SUI custody deposit-only, keep `TreasuryCap<MSUI>` inside `ReserveState`, and add explicit launch-gated entry points so the existing public mint cannot bypass priority phases. Frontend and operations code should build the new transaction paths without weakening existing Chapter 1 SFT mint or Chapter 2 vote behavior.

**Tech Stack:** Sui Move 2024.beta, Sui `Coin<T>`, Outage Chronicles Move SFT package, Next.js App Router, React, TypeScript, `@mysten/sui`, `@mysten/dapp-kit-react`, Vitest, Cloudflare D1/Wrangler.

---

## Scope Check

This plan touches four connected areas, but they form one launch surface and must ship together before mainnet:

1. Move protocol launch gates and reward/pass objects.
2. Frontend Sui transaction helpers and Chapter 3 UI states.
3. D1 voter snapshot and on-chain voter pass issuance operations.
4. Deployment checklist and testnet rehearsal.

Do not add redemption, treasury withdrawal, oracle pricing, staking, buyback execution, or 2x risk-sleeve execution in this plan.

## File Structure

### Move

- Modify `contracts/micro_suitegy/Move.toml`: add a local dependency on `contracts/outage_chronicles` for tests and local builds. Mainnet publish instructions must replace the dependency address with the deployed Outage package address.
- Modify `contracts/micro_suitegy/sources/msui.move`: add launch phases, window caps, sponsored reward pool accounting, `VoterMintPass`, admin seed mint, SFT burn reward claim, voter pass mint, and events.
- Modify `contracts/micro_suitegy/tests/msui_tests.move`: add TDD coverage for each launch invariant.

### Frontend Sui Helpers

- Modify `apps/web/lib/sui/micro-suitegy-objects.ts`: parse new reserve fields and voter pass objects.
- Modify `apps/web/lib/sui/micro-suitegy-objects.test.ts`: add fixtures for phase, cap, reward, and pass parsing.
- Modify `apps/web/lib/sui/micro-suitegy-transactions.ts`: build new transaction blocks for admin seed mint, reward funding, voter pass mint, SFT burn reward claim, window config, and pass creation.
- Modify `apps/web/lib/sui/micro-suitegy-transactions.test.ts`: validate targets and arguments.
- Modify `apps/web/lib/sui/micro-suitegy-config.ts`: add optional Outage package IDs or object IDs needed for SFT reward interactions if not already present in the base dapp config.

### Frontend UI

- Modify `apps/web/components/micro-suitegy-panel.tsx`: show phase-aware actions and claim/mint states.
- Modify `apps/web/components/micro-suitegy-panel.test.tsx`: cover closed, SFT claim, voter pass, and public mint states.
- Modify `apps/web/components/dapp-experience.tsx`: load voter pass and SFT burn permit ownership; route actions to new transaction builders.
- Modify `apps/web/components/dapp-experience.test.tsx`: cover successful and failing action routing.

### Operations

- Create `apps/web/scripts/export-msui-voter-snapshot.ts`: export normalized Chapter 2 voter wallets from D1.
- Create `apps/web/scripts/validate-msui-voter-snapshot.ts`: check duplicate/malformed wallet entries.
- Create `docs/deployment/msui-priority-launch-checklist.md`: mainnet/testnet launch checklist with object IDs, snapshots, pass issuance digests, and rehearsal results.
- Modify `apps/web/package.json`: add scripts for snapshot export/validation if the repo prefers script aliases.

---

### Task 1: Add Failing Move Tests For Launch Phases

**Files:**
- Modify: `contracts/micro_suitegy/tests/msui_tests.move`

- [ ] **Step 1: Add tests for closed and public phases**

Add tests asserting:

```move
#[test]
fun public_mint_aborts_when_phase_closed() { /* set mint enabled, leave phase closed, call mint, expect E_WRONG_MINT_PHASE */ }

#[test]
fun public_mint_tracks_active_window_cap() { /* open public window at 1 SUI cap, mint 0.6, second 0.5 aborts */ }
```

- [ ] **Step 2: Run tests and verify failure**

Run:

```powershell
bun run move:msui:test
```

Expected: fail because phase constants and window-cap errors do not exist yet.

- [ ] **Step 3: Commit test-only failure if using TDD checkpoints**

Do not commit failing tests to shared branch unless this plan is being executed in an isolated worktree.

---

### Task 2: Implement Launch Phase State

**Files:**
- Modify: `contracts/micro_suitegy/sources/msui.move`
- Modify: `contracts/micro_suitegy/tests/msui_tests.move`

- [ ] **Step 1: Add constants and fields**

Add constants:

```move
const E_WRONG_MINT_PHASE: u64 = 4;
const E_WINDOW_CAP_EXCEEDED: u64 = 5;

const PHASE_CLOSED: u8 = 0;
const PHASE_VOTER_PRIORITY: u8 = 1;
const PHASE_PUBLIC: u8 = 2;
```

Add fields to `ReserveState`:

```move
mint_phase: u8,
active_window_rate_msui_per_sui: u64,
active_window_cap_mist: u64,
active_window_minted_mist: u64,
```

Initialize:

```move
mint_phase: PHASE_CLOSED,
active_window_rate_msui_per_sui: DEFAULT_MINT_RATE_MSUI_PER_SUI,
active_window_cap_mist: 0,
active_window_minted_mist: 0,
```

- [ ] **Step 2: Add admin window function**

Implement:

```move
public fun set_mint_window(
    _: &AdminCap,
    state: &mut ReserveState,
    phase: u8,
    rate_msui_per_sui: u64,
    cap_mist: u64,
) {
    assert!(phase <= PHASE_PUBLIC, E_WRONG_MINT_PHASE);
    assert!(rate_msui_per_sui > 0, E_MINT_TOO_SMALL);
    state.mint_phase = phase;
    state.active_window_rate_msui_per_sui = rate_msui_per_sui;
    state.active_window_cap_mist = cap_mist;
    state.active_window_minted_mist = 0;
}
```

- [ ] **Step 3: Gate the existing public `mint`**

Modify `mint` so it requires:

```move
assert!(state.mint_enabled, E_MINT_PAUSED);
assert!(state.mint_phase == PHASE_PUBLIC, E_WRONG_MINT_PHASE);
```

Before accepting payment, check:

```move
let next_window_minted =
    (state.active_window_minted_mist as u128) + (payment_mist as u128);
assert!(next_window_minted <= (state.active_window_cap_mist as u128), E_WINDOW_CAP_EXCEEDED);
```

After deposit, update:

```move
state.active_window_minted_mist = (next_window_minted as u64);
```

- [ ] **Step 4: Run tests**

Run:

```powershell
bun run move:msui:test
```

Expected: launch phase tests pass; existing mint tests may need to open public phase before minting.

- [ ] **Step 5: Update existing tests**

Where tests previously used only `set_mint_enabled`, add:

```move
msui::set_mint_window(&cap, &mut reserve, msui::phase_public(), 1_000, 1_000_000_000);
```

Add accessors for phase constants if needed by tests.

---

### Task 3: Add Admin Seed Mint

**Files:**
- Modify: `contracts/micro_suitegy/sources/msui.move`
- Modify: `contracts/micro_suitegy/tests/msui_tests.move`

- [ ] **Step 1: Add failing tests**

Add tests asserting:

- admin can seed mint while phase is closed,
- seed SUI enters treasury,
- seed MSUI is sent to requested recipient,
- non-admin cannot call seed mint because the function requires `&AdminCap`.

- [ ] **Step 2: Implement shared mint helper**

Extract existing payment/mint accounting into an internal helper:

```move
fun deposit_and_mint(
    state: &mut ReserveState,
    treasury: &mut TreasuryVault,
    payment: Coin<SUI>,
    rate_msui_per_sui: u64,
    ctx: &mut TxContext,
): Coin<MSUI> { /* existing deposit + mint math */ }
```

Keep total supply and treasury accounting identical to the current public mint behavior.

- [ ] **Step 3: Implement `admin_seed_mint`**

```move
public fun admin_seed_mint(
    _: &AdminCap,
    state: &mut ReserveState,
    treasury: &mut TreasuryVault,
    payment: Coin<SUI>,
    recipient: address,
    ctx: &mut TxContext,
) {
    let minted = deposit_and_mint(
        state,
        treasury,
        payment,
        state.active_window_rate_msui_per_sui,
        ctx,
    );
    transfer::public_transfer(minted, recipient)
}
```

- [ ] **Step 4: Run tests**

Run:

```powershell
bun run move:msui:test
```

Expected: all seed mint tests pass.

---

### Task 4: Add Sponsored SFT Reward Pool

**Files:**
- Modify: `contracts/micro_suitegy/Move.toml`
- Modify: `contracts/micro_suitegy/sources/msui.move`
- Modify: `contracts/micro_suitegy/tests/msui_tests.move`

- [ ] **Step 1: Add dependency**

Update `contracts/micro_suitegy/Move.toml` for local development:

```toml
[dependencies]
outage_chronicles = { local = "../outage_chronicles" }
```

Confirm local `sui move build --path contracts/micro_suitegy` still resolves both packages.

- [ ] **Step 2: Add failing reward tests**

Tests should cover:

- admin funds reward pool with 50 SUI,
- reward pool capacity is 500 claims at 0.1 SUI equivalent,
- one burned SFT with permit mints 100 MSUI,
- claim decrements capacity,
- claim aborts when reward disabled,
- claim aborts when pool exhausted,
- reward amount does not change after paid mint rate changes.

- [ ] **Step 3: Add reward state**

Add fields:

```move
sft_reward_enabled: bool,
sft_reward_sui_equivalent_mist: u64,
sft_reward_rate_msui_per_sui: u64,
sft_reward_sponsored_mist: u64,
sft_reward_claimed_count: u64,
sft_reward_max_claim_count: u64,
sft_reward_minted_base_units: u64,
```

Initialize:

```move
sft_reward_enabled: false,
sft_reward_sui_equivalent_mist: 100_000_000,
sft_reward_rate_msui_per_sui: DEFAULT_MINT_RATE_MSUI_PER_SUI,
sft_reward_sponsored_mist: 0,
sft_reward_claimed_count: 0,
sft_reward_max_claim_count: 0,
sft_reward_minted_base_units: 0,
```

- [ ] **Step 4: Implement reward funding**

```move
public fun fund_sft_reward_pool(
    _: &AdminCap,
    state: &mut ReserveState,
    treasury: &mut TreasuryVault,
    payment: Coin<SUI>,
) { /* deposit payment, increment sponsored_mist and max claim count */ }
```

Do not mint MSUI to the sponsor.

- [ ] **Step 5: Implement reward claim**

Import the existing SFT burn path:

```move
use outage_chronicles::outage_chronicles::{Self, BurnPermit, OutageSft};
```

Implement:

```move
public fun burn_sft_for_msui(
    state: &mut ReserveState,
    sft: OutageSft,
    permit: BurnPermit,
    ctx: &mut TxContext,
) { /* burn_with_permit, mint locked reward, update counters */ }
```

This function should not accept SUI payment.

- [ ] **Step 6: Run tests**

Run:

```powershell
bun run move:msui:test
```

Expected: all reward tests pass.

---

### Task 5: Add Voter Mint Passes

**Files:**
- Modify: `contracts/micro_suitegy/sources/msui.move`
- Modify: `contracts/micro_suitegy/tests/msui_tests.move`

- [ ] **Step 1: Add failing pass tests**

Tests should cover:

- admin creates a pass for a voter,
- pass has owner and 100 SUI cap,
- pass owner can mint in voter priority phase,
- non-owner cannot use pass,
- pass cannot exceed cap across multiple mints,
- pass cannot mint during public or closed phase,
- pass mint increments active window usage and treasury balance.

- [ ] **Step 2: Add pass type**

```move
public struct VoterMintPass has key {
    id: UID,
    owner: address,
    cap_mist: u64,
    used_mist: u64,
}
```

Do not give it `store`. It should not be transferable by public wallet calls.

- [ ] **Step 3: Add admin create function**

```move
public fun create_voter_mint_pass(
    _: &AdminCap,
    owner: address,
    cap_mist: u64,
    ctx: &mut TxContext,
) {
    transfer::transfer(VoterMintPass {
        id: object::new(ctx),
        owner,
        cap_mist,
        used_mist: 0,
    }, owner)
}
```

- [ ] **Step 4: Add voter mint function**

```move
public fun mint_with_voter_pass(
    state: &mut ReserveState,
    treasury: &mut TreasuryVault,
    pass: &mut VoterMintPass,
    payment: Coin<SUI>,
    ctx: &mut TxContext,
) { /* owner check, phase check, pass cap, window cap, deposit and mint */ }
```

- [ ] **Step 5: Run tests**

Run:

```powershell
bun run move:msui:test
```

Expected: all pass tests pass.

---

### Task 6: Update Frontend Transaction Builders

**Files:**
- Modify: `apps/web/lib/sui/micro-suitegy-transactions.ts`
- Modify: `apps/web/lib/sui/micro-suitegy-transactions.test.ts`

- [ ] **Step 1: Add target helpers and failing tests**

Add helpers for:

```ts
msuiSetMintWindowTarget(packageId)
msuiAdminSeedMintTarget(packageId)
msuiFundSftRewardPoolTarget(packageId)
msuiBurnSftForMsuiTarget(packageId)
msuiCreateVoterMintPassTarget(packageId)
msuiMintWithVoterPassTarget(packageId)
```

- [ ] **Step 2: Add transaction builders**

Add builders:

```ts
buildSetMsuiMintWindowTransaction(...)
buildMsuiAdminSeedMintTransaction(...)
buildFundSftRewardPoolTransaction(...)
buildBurnSftForMsuiTransaction(...)
buildCreateVoterMintPassTransaction(...)
buildMintWithVoterPassTransaction(...)
```

Use existing `normalizePositiveU64` for all u64 inputs.

- [ ] **Step 3: Run focused tests**

Run:

```powershell
bun --cwd apps/web test lib/sui/micro-suitegy-transactions.test.ts
```

Expected: all transaction builder tests pass.

---

### Task 7: Update Object Parsers

**Files:**
- Modify: `apps/web/lib/sui/micro-suitegy-objects.ts`
- Modify: `apps/web/lib/sui/micro-suitegy-objects.test.ts`

- [ ] **Step 1: Extend reserve parser tests**

Add fixture fields for:

```ts
mint_phase
active_window_rate_msui_per_sui
active_window_cap_mist
active_window_minted_mist
sft_reward_enabled
sft_reward_sui_equivalent_mist
sft_reward_rate_msui_per_sui
sft_reward_sponsored_mist
sft_reward_claimed_count
sft_reward_max_claim_count
```

- [ ] **Step 2: Add voter pass parser**

Implement:

```ts
export type VoterMintPassView = {
  objectId: string;
  owner: string;
  capMist: bigint;
  usedMist: bigint;
};
```

Add parser and malformed-object tests.

- [ ] **Step 3: Run focused tests**

Run:

```powershell
bun --cwd apps/web test lib/sui/micro-suitegy-objects.test.ts
```

Expected: parser tests pass.

---

### Task 8: Update Chapter 3 UI States

**Files:**
- Modify: `apps/web/components/micro-suitegy-panel.tsx`
- Modify: `apps/web/components/micro-suitegy-panel.test.tsx`
- Modify: `apps/web/components/dapp-experience.tsx`
- Modify: `apps/web/components/dapp-experience.test.tsx`

- [ ] **Step 1: Add panel props and tests**

Cover:

- closed phase shows no enabled paid mint button,
- SFT holder with burn permit sees claim action,
- voter pass holder in voter phase sees voter mint action and remaining cap,
- public phase shows public mint and window usage,
- public wallet without pass cannot mint in voter phase.

- [ ] **Step 2: Implement display states**

Keep the UI compact and operational. Do not add a marketing landing page.

Required copy:

```text
SFT burn reward is sponsored by treasury seed funding.
Voter mint pass cap: 100 SUI.
Mint rate is not NAV.
MSUI has no phase-one redemption claim.
```

- [ ] **Step 3: Wire dapp experience actions**

Load owned:

- `VoterMintPass`,
- `BurnPermit`,
- Outage SFT,
- MSUI coin balance.

Route action handlers to the new transaction builders.

- [ ] **Step 4: Run focused component tests**

Run:

```powershell
bun --cwd apps/web test components/micro-suitegy-panel.test.tsx components/dapp-experience.test.tsx
```

Expected: all Chapter 3 tests pass.

---

### Task 9: Add Voter Snapshot Operations

**Files:**
- Create: `apps/web/scripts/export-msui-voter-snapshot.ts`
- Create: `apps/web/scripts/validate-msui-voter-snapshot.ts`
- Modify: `apps/web/package.json`
- Create: `docs/deployment/msui-priority-launch-checklist.md`

- [ ] **Step 1: Write snapshot export script**

The script should execute or document the D1 query:

```sql
SELECT DISTINCT lower(wallet_address) AS wallet_address
FROM votes
WHERE poll_id = 'chapter-2-next-signal'
ORDER BY wallet_address;
```

Output JSON:

```json
{
  "pollId": "chapter-2-next-signal",
  "capturedAt": "ISO-8601 timestamp",
  "wallets": ["0x..."]
}
```

- [ ] **Step 2: Write validation script**

Validate:

- all wallets start with `0x`,
- no duplicates,
- non-empty list,
- optional expected count range can be passed for launch.

- [ ] **Step 3: Add package scripts**

Add to `apps/web/package.json`:

```json
"msui:voters:export": "bun scripts/export-msui-voter-snapshot.ts",
"msui:voters:validate": "bun scripts/validate-msui-voter-snapshot.ts"
```

- [ ] **Step 4: Add checklist**

The checklist must capture:

- D1 database name and environment,
- snapshot file hash,
- voter pass issuance transaction digests,
- SFT holder snapshot source,
- BurnPermit issuance transaction digests,
- testnet rehearsal digests,
- final mainnet package/object IDs.

---

### Task 10: Verification

**Files:**
- All changed files

- [ ] **Step 1: Run Move tests**

Run:

```powershell
bun run move:msui:test
```

Expected: all MSUI Move tests pass.

- [ ] **Step 2: Run frontend tests**

Run:

```powershell
bun run web:test
```

Expected: all Vitest tests pass.

- [ ] **Step 3: Run frontend typecheck**

Run:

```powershell
bun run web:typecheck
```

Expected: TypeScript passes.

- [ ] **Step 4: Run build**

Run:

```powershell
bun run web:build
```

Expected: Next build passes.

- [ ] **Step 5: Run Cloudflare build if Windows/OpenNext permits**

Run:

```powershell
bun run web:cf:build
```

Expected: pass. If it fails with the known Windows OpenNext reparse/access error, document the exact failure and rerun on the deployment environment before mainnet launch.

---

### Task 11: Testnet Launch Rehearsal

**Files:**
- Update: `docs/deployment/msui-priority-launch-checklist.md`

- [ ] **Step 1: Publish to testnet**

Record:

- package ID,
- ReserveState ID,
- TreasuryVault ID,
- AdminCap ID,
- MSUI coin type.

- [ ] **Step 2: Run admin seed mint**

Use:

```text
10 SUI -> 10,000 MSUI
```

Record digest and resulting treasury balance.

- [ ] **Step 3: Fund SFT reward pool**

Use:

```text
50 SUI sponsor funding
```

Record digest and reward capacity.

- [ ] **Step 4: Issue at least one BurnPermit and claim reward**

Record:

- permit issuance digest,
- claim digest,
- burned SFT object ID,
- MSUI reward amount.

- [ ] **Step 5: Issue one voter pass and mint with it**

Record:

- pass creation digest,
- mint digest,
- pass cap,
- pass used amount.

- [ ] **Step 6: Open public window and test cap**

Open a small testnet public cap. Confirm mint beyond cap aborts.

---

## Execution Handoff

After this plan is approved, use either:

1. `superpowers:subagent-driven-development` for task-by-task worker execution with review checkpoints.
2. `superpowers:executing-plans` for inline execution in this session.

Do not proceed to mainnet deployment until Task 10 and Task 11 are complete.
