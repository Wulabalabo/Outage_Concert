# Micro SUItegy Product And Protocol Design

Date: 2026-06-16

## Summary

Micro SUItegy is the on-chain MicroStrategy for SUI: a tradable strategy asset built around a public treasury that accumulates SUI.

Users spend SUI to mint `$MSUI`. The incoming SUI goes into a transparent treasury. `$MSUI` is not a staking receipt and does not guarantee redemption in the first phase. It is a transferable strategy asset whose value is priced by the market around the treasury, the SUI accumulation narrative, holder signaling, and future protocol decisions.

The product should keep the MicroStrategy-style narrative because it explains the user story quickly: the protocol exists to accumulate SUI in public. The implementation must still be precise about rights and risks: phase one has no redemption claim, no yield promise, no treasury ownership claim, and no guarantee that `$MSUI` tracks treasury net asset value.

## Positioning

Product name:

```text
Micro SUItegy
```

Token symbol:

```text
MSUI
```

Primary tagline:

> The on-chain MicroStrategy for SUI.

Plain-language explanation:

> You buy `$MSUI` with SUI. The SUI enters a public treasury. Micro SUItegy uses that treasury to accumulate SUI in public. During the MVP, holders can signal on future issuance, accumulation, burn, buyback, redemption, and optional 2x SUI risk modules; binding execution remains admin-controlled until a later governance system is implemented.

Chinese user-facing explanation:

> Micro SUItegy 不是质押，而是一个可交易的链上策略资产，背后是一座公开累积 SUI 的 treasury。用户用 SUI 买入 `$MSUI`，协议把 SUI 放入公开储备。MVP 阶段持有人可以对未来的增发、增持、销毁、回购、赎回和高风险 2x 多头策略进行 signal；真正的绑定执行需要后续治理系统或明确的 admin execution 流程。

## Branding And Analogy Boundary

Use "on-chain MicroStrategy for SUI" as narrative shorthand because users understand it quickly. The product name should remain Micro SUItegy, and public UI must not imply affiliation with Strategy, MicroStrategy, or any public company.

What the analogy means:

- Public treasury accumulation.
- A simple "we accumulate SUI" story.
- Market pricing around treasury, conviction, and future policy.
- Community attention around a transparent balance sheet.

What the analogy does not mean:

- No public-company equity.
- No shareholder rights.
- No corporate debt strategy.
- No audited public-company reporting guarantee.
- No redemption claim on treasury assets in phase one.
- No affiliation with Strategy, MicroStrategy, or any public company.

Recommended public framing:

- "Inspired by the public treasury playbook."
- "A community SUI accumulation treasury."
- "The on-chain MicroStrategy for SUI."

Avoid public framing:

- "Official MicroStrategy on Sui."
- "MicroStrategy-backed."
- Any claim that a public company endorses, manages, or guarantees the protocol.

## Goals

- Launch a simple SUI accumulation asset that users can understand in one sentence.
- Make `$MSUI` transferable and DEX-ready from the beginning.
- Route mint proceeds into a public SUI treasury.
- Keep phase one non-redeemable to avoid pretending that `$MSUI` is a guaranteed SUI claim.
- Preserve a future governance path for burn/redeem, buyback/burn, issuance changes, and a capped 2x SUI risk sleeve.
- Integrate the story into Outage Chronicles as Chapter 3 or a new strategy room without breaking the existing mint and vote flows.

## Non-Goals

- No guaranteed yield.
- No fixed redemption promise in phase one.
- No default full-treasury 2x leverage.
- No claim that `$MSUI` is equity, a fund share, or a risk-free treasury receipt.
- No automatic market-making or DEX listing in the first implementation pass.
- No migration of the existing Outage SFT mint into `$MSUI`; the existing SFT can become an access, vote, or identity layer.

## What Users Buy

Users buy a tradable on-chain strategy asset.

`$MSUI` should be explained as:

- A fungible asset minted by paying SUI into the Micro SUItegy treasury.
- A market-traded expression of the SUI accumulation thesis.
- A holder signal asset for future treasury policy.
- A possible future redemption or buyback participant if a later governance and accounting system enables those mechanisms.

`$MSUI` should not be explained as:

- A staking receipt.
- A guaranteed claim on 1:1 SUI.
- A fixed-yield product.
- A promise that treasury assets will always increase.
- A guarantee that the token price equals treasury NAV.

### User Rights And Non-Rights

| Area | Phase-one user gets | Phase-one user does not get |
| --- | --- | --- |
| Transferability | `$MSUI` can be transferred and later paired in DEX liquidity. | No guarantee of exchange listing or liquidity. |
| Treasury visibility | Public treasury balance and protocol state are visible. | No direct ownership claim over treasury assets. |
| Redemption | None in MVP. | No right to redeem SUI, withdraw treasury assets, or force buybacks. |
| Governance | Holder signal votes if implemented in the app. | No binding governance execution unless admin or future on-chain governance executes it. |
| Economics | Market exposure to the Micro SUItegy story and treasury policy expectations. | No fixed yield, APY, principal protection, or NAV peg. |
| Future modules | Possible participation in future burn, buyback, redeem, or risk-sleeve modules. | No guarantee that any future module will launch. |

## Product Story

1. SUI is perceived as undervalued.
2. Outage Chronicles evolves from an incident artifact into an incident response treasury: Chapter 1 mints identity, Chapter 2 gathers signal, and Chapter 3 turns that signal into a public SUI reserve experiment.
3. Micro SUItegy launches as a public on-chain treasury for accumulating SUI.
4. Users mint `$MSUI` with SUI, adding to the treasury.
5. The dashboard shows treasury SUI, `$MSUI` supply, mint activity, and holder signal state.
6. In the MVP, holders signal on whether to continue issuing, pause issuance, buy back and burn, open redemption, or allocate a capped amount of treasury into higher-risk SUI exposure.
7. Binding execution is admin-controlled until a future governance system is implemented.
8. The protocol becomes a live public story: every treasury decision is visible and narratively tied to the SUI thesis.

## Phase Model

### Phase 1: Public Accumulation

Phase one is the MVP.

- Users mint `$MSUI` by paying SUI.
- SUI enters the treasury.
- `$MSUI` is transferable.
- Redemption is disabled and no redeem entry function ships.
- Risk-sleeve execution is disabled and no risk-sleeve entry function ships.
- Governance is signal-only unless an admin executes a policy change.
- The dashboard shows treasury, supply, mint state, and disclaimers.

MVP mint policy:

- Token standard: Sui `Coin<MSUI>`.
- Token decimals: `9`, matching SUI display precision.
- Proposed launch rate: `1 SUI -> 1,000 MSUI`.
- Minimum mint: `0.1 SUI`.
- Max supply is required at deployment; proposed launch cap: `1,000,000,000 MSUI`.
- Mint calculation uses integer fixed-point math and rounds down to the nearest `$MSUI` base unit.
- If rounding would mint `0` base units, the transaction aborts.
- The full SUI payment is deposited into the treasury; there is no implicit dust refund unless explicitly added to the contract.
- Admin can pause or unpause minting.
- No bonding curve in the first implementation unless the spec is revised.

Required mint-panel warning:

> Mint rate is not NAV. Future mint rates may change for new mint windows, and `$MSUI` can trade above or below any implied treasury value.

### Phase 2: Treasury Policy

Phase two turns the asset into an active strategy community.

Governance can propose or signal on:

- Continue issuing.
- Pause issuing.
- Change mint rate for future mint windows.
- Open new mint epochs.
- Execute buyback and burn.
- Stake part of treasury SUI.
- Keep a minimum treasury reserve ratio.

Treasury staking, if enabled, is a treasury policy only. It does not make `$MSUI` a staking receipt and does not guarantee staking rewards to holders.

### Phase 3: 2x SUI Risk Sleeve

The 2x idea should exist, but not as the default phase-one behavior.

Governance may later vote to allocate a capped part of treasury exposure into a higher-risk SUI long module. This should be presented as a risk sleeve rather than the whole product.

Required future design before implementation:

- Venue or protocol integration.
- Position object model.
- Oracle source.
- Liquidation monitoring.
- Funding cost accounting.
- Collateral segregation.
- Realized and unrealized P&L reporting.
- Emergency unwind mechanism.

Recommended constraints:

- Default allocation: `0%`.
- Initial maximum: `20%` to `30%` of treasury.
- Required reserve buffer before activation.
- Clear liquidation, oracle, funding, and execution-risk warnings.
- Emergency pause controlled by governance or guardian policy.

This preserves the aggressive SUI accumulation story without turning the whole asset into a simple leveraged token.

### Phase 4: Burn And Redeem

Future governance can decide whether to enable redemption.

Possible mechanisms:

- Burn `$MSUI` for a pro-rata SUI redemption.
- Burn `$MSUI` only during redemption windows.
- Buyback and burn using treasury SUI without direct holder redemption.
- Hybrid model: partial redeem plus discretionary buyback.

The MVP must not ship `set_redeem_enabled` or `redeem(...)`. Redemption requires a future module with pro-rata accounting, reserve policy, governance authorization, and outflow limits.

## Protocol Architecture

### Move Package

Create a new Move module rather than overloading the existing `outage_chronicles::outage_chronicles` SFT mint module.

Suggested package/module:

```text
micro_suitegy::msui
```

The `msui` module owns both the `Coin<MSUI>` witness and the phase-one reserve state. If the implementation later splits coin and reserve logic into separate modules, the coin witness module must still satisfy Sui's one-time-witness requirements for creating the currency.

### Token Standard

`$MSUI` is a Sui `Coin<MSUI>`.

Required token design:

- Define `public struct MSUI has drop {}` as the coin type witness in the `msui` module, following Sui one-time-witness requirements.
- Create metadata for name `Micro SUItegy`, symbol `MSUI`, decimals `9`, and a project-controlled icon URL.
- Create a `TreasuryCap<MSUI>` during initialization.
- Store the `TreasuryCap<MSUI>` inside the protocol's shared reserve state.
- Never transfer the `TreasuryCap<MSUI>` to a user wallet.
- Use the cap only through protocol entry functions.
- Track total minted and total burned in protocol state in addition to Sui coin supply inspection.

### Core Objects

`AdminCap`

- Owned object.
- Controls phase-one admin operations before binding governance is fully implemented.
- Should be held by a multisig or operational wallet, not a casual hot wallet, before any public launch.

`ReserveState`

- Shared object.
- Stores:
  - `treasury_cap: TreasuryCap<MSUI>`
  - `mint_enabled: bool`
  - `mint_rate_msui_per_sui: u64`
  - `min_mint_mist: u64`
  - `max_supply_base_units: u64`
  - `total_minted_base_units: u64`
  - `total_burned_for_signal_base_units: u64`
  - `redeem_status: RedeemStatus`
  - `risk_sleeve_status: RiskSleeveStatus`
  - `governance_mode: GovernanceMode`

MVP invariants:

- `redeem_status == Disabled`.
- `risk_sleeve_status == Disabled`.
- `governance_mode == SignalOnly`.
- `total_minted_base_units <= max_supply_base_units`.
- No function can withdraw SUI from the treasury.
- No function can enable redeem or risk-sleeve execution.

`TreasuryVault`

- Shared object.
- Stores SUI as `Balance<SUI>`.
- Stores:
  - `balance: Balance<SUI>`
  - `total_sui_received_mist: u64`
  - `total_sui_withdrawn_mist: u64`
  - `reserved_sui_mist: u64`
  - `deployed_sui_mist: u64`

MVP custody rule:

- The MVP has deposit-only treasury custody.
- `total_sui_withdrawn_mist` must remain `0`.
- No admin drain, withdrawal, staking, risk-sleeve, buyback, or redeem function ships in phase one.
- Any future outflow requires a new audited module or explicit spec revision with access control, timelock or multisig policy, accounting, and tests.

`StrategyEvent`

- Event type for dashboard indexing.
- Emitted for mint, pause, unpause, policy update, signal burn, future buyback, future burn, future redeem, and future risk-sleeve decisions.

### Mint Math

Use base units throughout the contract.

Constants and fields:

- `MIST_PER_SUI = 1_000_000_000`.
- `MSUI_DECIMALS = 9`.
- `MSUI_BASE_UNITS_PER_MSUI = 1_000_000_000`.
- `mint_rate_msui_per_sui` stores whole `$MSUI` minted per `1 SUI`.

Calculation:

```text
msui_base_units = payment_mist * mint_rate_msui_per_sui * MSUI_BASE_UNITS_PER_MSUI / MIST_PER_SUI
```

Implementation requirements:

- Use `u128` for multiplication before narrowing to `u64`.
- Abort on multiplication overflow.
- Abort if `payment_mist < min_mint_mist`.
- Abort if `msui_base_units == 0`.
- Abort if `total_minted_base_units + msui_base_units > max_supply_base_units`.
- Deposit the full payment into `TreasuryVault.balance`.
- Emit the exact SUI payment and minted `$MSUI` amount.

### Entry Functions

`mint(state, treasury, sui_payment, ctx)`

- Requires `state.mint_enabled`.
- Requires payment above `min_mint_mist`.
- Converts the SUI payment into `$MSUI` according to `mint_rate_msui_per_sui`.
- Deposits SUI into `TreasuryVault.balance`.
- Mints `Coin<MSUI>` using the `TreasuryCap<MSUI>` stored in `ReserveState`.
- Transfers `Coin<MSUI>` to the sender.
- Emits a mint event.

`set_mint_enabled(admin_cap, state, enabled)`

- Phase-one admin function.
- Later replaced or gated by binding governance.

`set_mint_rate(admin_cap, state, mint_rate_msui_per_sui)`

- Changes only future issuance.
- Must not retroactively affect existing holders.
- Must emit an event.

`burn_for_signal(state, msui, ctx)`

- Optional MVP function.
- Lets users burn `Coin<MSUI>` for narrative or governance effects without claiming SUI.
- Uses the stored `TreasuryCap<MSUI>` to burn the submitted coin.
- Emits a signal-burn event.

Not shipped in MVP:

- `set_redeem_enabled`.
- `redeem`.
- Treasury withdrawal.
- Treasury staking.
- Buyback execution.
- Risk-sleeve deposit.
- Risk-sleeve unwind.

## Governance Model

Phase one can reuse the existing Outage Chronicles voting UX as an off-chain or server-backed signaling layer while the Move protocol remains admin-controlled.

MVP governance language:

- Say "holders signal."
- Do not say "holders decide" unless the decision is binding through an implemented execution path.
- Show whether a signal is non-binding, queued for admin action, executed, or rejected.

MVP signal scopes:

- Mint pause/unpause preference.
- New issuance window preference.
- Mint rate preference.
- Treasury staking research preference.
- Buyback and burn research preference.
- Redeem activation research preference.
- 2x SUI risk-sleeve research preference.
- Risk-sleeve cap preference.

Binding governance requires a later spec covering:

- Snapshot rules.
- Vote weighting.
- Quorum.
- Proposal lifecycle.
- Timelock.
- Execution authority.
- Guardian or emergency veto.
- Failed execution handling.

Voting power can combine:

- `$MSUI` balance.
- Existing Outage SFT holder boost.
- Chapter participation history.

Recommendation:

- Keep binding treasury execution admin-controlled in MVP.
- Label early votes as "holder signal."
- Use the dashboard to show whether a vote is signaling, queued, executed, or rejected.

## Frontend Design

### Chapter Placement

Add a Chapter 3 or strategy room:

```text
Chapter 03 / Micro SUItegy
```

Alternative labels:

- `Sui Strategy Room`
- `Reserve Control Room`
- `On-chain MicroStrategy`

This should extend the accepted Incident Control Room and Dashboard First UI direction.

### Outage Chronicles Story Bridge

Chapter 3 should not feel like a disconnected DeFi product.

Narrative progression:

- Chapter 1: mint the outage artifact.
- Chapter 2: vote through the incident control room.
- Chapter 3: convert signal into a public SUI reserve experiment.

Tone:

- Keep the incident-control console language.
- Treat the treasury as an operational reserve, not a polished bank product.
- Keep risk warnings visible and dry.
- Avoid generic "DeFi yield dashboard" copy.

### Main Dashboard

The first screen should explain what the user is buying and show the treasury state.

Required panels:

- Treasury SUI.
- `$MSUI` circulating supply.
- Mint rate.
- Mint open/paused state.
- Redeem disabled state.
- Risk sleeve disabled state.
- Holder count if available.
- Recent strategy events if available.

### Mint Panel

Inputs and states:

- SUI amount.
- Estimated `$MSUI` received.
- Wallet connect state.
- Mint disabled reason.
- Transaction pending/success/failure.
- Link to transaction digest.

Critical copy:

- "This is not staking."
- "No phase-one redemption claim."
- "Token is transferable and market-priced."
- "Mint rate is not NAV."
- "MVP votes are holder signals, not automatic execution."
- "Future redemption, burn, and 2x policy require governance and additional protocol work."

### Governance Panel

Initial proposals:

- Continue accumulation.
- Pause issuance.
- Open a buyback/burn research vote.
- Keep 2x risk sleeve disabled.
- Research 2x risk sleeve activation.

Governance UI should clearly distinguish:

- Active signal vote.
- Holder signal.
- Admin-executable action.
- Executed policy.
- Rejected or expired signal.

## Integration With Existing Outage Chronicles

Existing pieces to reuse:

- Chapter map navigation.
- Shared `AppShell` and stable menu bar.
- Chapter page header.
- Vote panel visual patterns.
- Wallet connection through Sui dapp kit.
- Existing SFT ownership as an optional boost or access layer.

Existing pieces to avoid overloading:

- The current `OutageSft` contract should stay focused on the original mint/burn story.
- The current Chapter 2 poll should not become the treasury governance system directly unless the backend and data model are extended intentionally.
- The existing `MintPanel` should not become the `$MSUI` mint surface; create a separate Micro SUItegy panel.

Recommended product relationship:

- Outage SFT = identity, access, and legacy chapter artifact.
- `$MSUI` = fungible strategy asset for the SUI accumulation treasury.
- Chapter 2 voting = precedent for weighted signal UX.
- Chapter 3 = treasury strategy control room.

## Repo Implementation Appendix

### New Contract Scope

Create a separate Move package:

```text
contracts/micro_suitegy/
  Move.toml
  sources/msui.move
  tests/msui_tests.move
```

Do not modify `contracts/outage_chronicles/sources/outage_chronicles.move` for the `$MSUI` MVP except for explicit integration hooks approved in a later plan.

### Frontend Files

Expected new files:

- `apps/web/components/micro-suitegy-panel.tsx`
- `apps/web/components/micro-suitegy-panel.test.tsx`
- `apps/web/lib/sui/micro-suitegy-config.ts`
- `apps/web/lib/sui/micro-suitegy-objects.ts`
- `apps/web/lib/sui/micro-suitegy-transactions.ts`
- `apps/web/lib/sui/micro-suitegy-objects.test.ts`
- `apps/web/lib/sui/micro-suitegy-transactions.test.ts`

Expected existing file changes:

- `apps/web/components/chapter-map.tsx`: add unlocked Chapter 3 entry.
- `apps/web/components/chapter-map.test.tsx`: cover Chapter 3 state.
- `apps/web/components/dapp-experience.tsx`: route active chapter to Micro SUItegy panel.
- `apps/web/components/dapp-experience.test.tsx`: cover Chapter 3 routing.

### Environment Variables

Add a separate config namespace so `$MSUI` does not collide with the existing Outage SFT deployment:

- `NEXT_PUBLIC_MICRO_SUITEGY_PACKAGE_ID`
- `NEXT_PUBLIC_MICRO_SUITEGY_RESERVE_STATE_ID`
- `NEXT_PUBLIC_MICRO_SUITEGY_TREASURY_VAULT_ID`
- `NEXT_PUBLIC_MICRO_SUITEGY_ADMIN_CAP_ID`
- `NEXT_PUBLIC_MSUI_COIN_TYPE`

### Poll Backend Generalization

Do not assume the existing Chapter 2 D1 poll backend is generic.

Before treasury signals rely on the backend, add a separate implementation phase for:

- Multiple poll IDs.
- Dynamic option sets.
- Proposal lifecycle state.
- Signal categories.
- Replay/nonce handling per proposal.
- D1 migration for proposal and vote tables.
- Tests for Chapter 2 compatibility and Chapter 3 signals.

## Risk And Compliance Boundaries

Required language:

- `$MSUI` is not staking.
- `$MSUI` is not a guaranteed SUI redemption receipt.
- `$MSUI` does not grant treasury ownership in phase one.
- Treasury value can go down.
- Market price can trade above or below any implied treasury value.
- MVP governance is holder signal only unless executed by an authorized admin.
- Future governance can change protocol policy.
- 2x SUI exposure, if activated, can lose money quickly and may be liquidated.
- This is not investment advice.
- No manager, admin, or protocol actor owes a fiduciary duty unless a later legal structure says otherwise.

Avoid language:

- Guaranteed returns.
- Principal protection.
- Fixed APY.
- "Redeem anytime" unless actually implemented.
- "Backed 1:1" unless the accounting and redemption model enforce it.
- "Holders decide" for MVP signal votes.

## Data Model

Frontend read model:

- `ReserveState`
- `TreasuryVault`
- `$MSUI` supply
- Connected wallet `$MSUI` balance
- Connected wallet Outage SFT ownership
- Recent `StrategyEvent` entries when available
- Current signal proposal states when available

MVP chain-readable fields:

- Mint enabled/paused state.
- Mint rate.
- Max supply.
- Total minted.
- Treasury SUI balance from `TreasuryVault`.
- Redeem disabled state.
- Risk sleeve disabled state.
- Connected wallet `$MSUI` balance.

Server or D1-backed fields:

- Signal proposals.
- Signal votes.
- Vote weights.
- Admin execution status.

Future indexer-backed fields:

- Holder count.
- Recent strategy event feed.
- Treasury snapshots.
- Circulating supply history.
- Future buyback, redeem, and risk-sleeve activity.

Phase one can render a minimal state from chain reads and hide unavailable panels behind explicit "not indexed yet" states. A production version should index events.

## Testing

Move tests:

- Initializes `MSUI` coin metadata, `ReserveState`, `TreasuryVault`, and `AdminCap`.
- Stores `TreasuryCap<MSUI>` inside `ReserveState`.
- Mints `$MSUI` when mint is enabled.
- Rejects mint when mint is paused.
- Rejects mint below minimum size.
- Rejects mint when max supply would be exceeded.
- Deposits SUI into `TreasuryVault.balance`.
- Keeps `total_sui_withdrawn_mist == 0` in MVP.
- Prevents redemption because no redeem entry function exists.
- Prevents risk-sleeve execution because no risk-sleeve entry function exists.
- Allows admin to pause/unpause mint.
- Allows admin to update future mint rate.
- Burns `$MSUI` for signal if `burn_for_signal` ships.
- Emits expected events where testable.

Frontend tests:

- Renders Micro SUItegy dashboard.
- Explains that the asset is not staking.
- Shows redeem disabled state.
- Shows risk sleeve disabled state.
- Explains MVP votes are signals.
- Calculates estimated `$MSUI` from SUI input.
- Disables mint when wallet is disconnected.
- Disables mint when Micro SUItegy config is missing or mint is paused.
- Shows config separately from existing Outage SFT config.
- Routes Chapter 3 to the Micro SUItegy panel.
- Shows governance proposal state without implying automatic execution.

Server/API tests before signal voting ships:

- Multiple poll IDs.
- Dynamic options.
- Proposal status.
- Signature replay protection per proposal.
- Chapter 2 poll compatibility.
- Chapter 3 signal vote behavior.

Manual checks:

- Desktop strategy room.
- Mobile strategy room.
- Wallet connect and mint transaction flow.
- Copy clarity around non-redemption and risk.
- Chinese copy renders as UTF-8, not mojibake.

## Acceptance Criteria

- A user can understand that they are buying `$MSUI`, a tradable SUI strategy asset, not staking SUI.
- A user can explain what they get and do not get in phase one.
- The product preserves the "on-chain MicroStrategy for SUI" narrative while making the analogy boundary explicit.
- Treasury accumulation is transparent.
- Phase-one redemption is clearly disabled and no redeem function ships.
- Phase-one treasury custody is deposit-only and has no admin drain function.
- `$MSUI` is designed as `Coin<MSUI>` with metadata, decimals, supply accounting, and `TreasuryCap` custody.
- MVP governance language says "holder signal," not binding holder control.
- Governance scope covers future issuance, accumulation, burn, buyback, redemption, and optional 2x risk sleeve.
- 2x SUI exposure is framed as a future capped module, not the default treasury strategy.
- Chapter 3 has a story bridge from Outage Chronicles rather than feeling like a separate DeFi page.
- The implementation appendix identifies separate contract, frontend, config, and poll-backend work.

## Implementation Gates

Before coding starts, confirm or revise these launch constants and scope choices in this SPEC:

1. Product name: `Micro SUItegy`.
2. Token symbol: `$MSUI`.
3. Initial mint rate: `1 SUI -> 1,000 MSUI`.
4. Minimum mint: `0.1 SUI`.
5. Max supply: `1,000,000,000 MSUI`.
6. Outage SFT holder treatment: no protocol-level mint boost in MVP; UI may show identity or signal boost only after a separate governance design.
7. Governance mode: signal-only in MVP.
8. Implementation order: Move package first, then frontend chain reads and minting, then generalized signal voting.
