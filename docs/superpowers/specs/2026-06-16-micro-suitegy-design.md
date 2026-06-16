# Micro SUItegy Product And Protocol Design

Date: 2026-06-16

## Summary

Micro SUItegy is the on-chain MicroStrategy for SUI: a tradable strategy asset built around a public treasury that accumulates SUI.

Users spend SUI to mint `$SUITEGY`. The incoming SUI goes into a transparent treasury. `$SUITEGY` is not a staking receipt and does not guarantee redemption in the first phase. It is a transferable strategy asset whose value is priced by the market around the treasury, the SUI accumulation narrative, holder governance, and future protocol decisions.

The product should keep the MicroStrategy-style narrative because it explains the user story quickly: the protocol exists to accumulate SUI in public. The implementation must still be precise about rights and risks: phase one has no redemption claim, no yield promise, and no guarantee that `$SUITEGY` tracks treasury net asset value.

## Positioning

Primary tagline:

> The on-chain MicroStrategy for SUI.

Plain-language explanation:

> You buy `$SUITEGY` with SUI. The SUI enters a public treasury. Micro SUItegy uses that treasury to accumulate SUI, and holders vote on future issuance, accumulation, burn, buyback, redemption, and optional 2x SUI risk modules.

Chinese user-facing explanation:

> Micro SUItegy 不是质押，而是一个可交易的链上策略资产，背后是一座公开累积 SUI 的 treasury。用户用 SUI 买入 `$SUITEGY`，协议把 SUI 放入公开储备，并由持有人决定未来的增发、增持、销毁、回购、赎回和高风险 2x 多头策略。

## Branding Boundary

Use "on-chain MicroStrategy for SUI" as narrative shorthand because users understand it quickly. The product name should remain Micro SUItegy or another original brand, and public UI must not imply affiliation with Strategy, MicroStrategy, or any public company.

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
- Make `$SUITEGY` transferable and DEX-ready from the beginning.
- Route mint proceeds into a public SUI treasury.
- Keep phase one non-redeemable to avoid pretending that `$SUITEGY` is a guaranteed SUI claim.
- Preserve a future governance path for burn/redeem, buyback/burn, issuance changes, and a capped 2x SUI risk sleeve.
- Integrate the story into Outage Chronicles as Chapter 3 or a new strategy room without breaking the existing mint and vote flows.

## Non-Goals

- No guaranteed yield.
- No fixed redemption promise in phase one.
- No default full-treasury 2x leverage.
- No claim that `$SUITEGY` is equity, a fund share, or a risk-free treasury receipt.
- No automatic market-making or DEX listing in the first implementation pass.
- No migration of the existing Outage SFT mint into `$SUITEGY`; the existing SFT can become an access, vote, or identity layer.

## What Users Buy

Users buy a tradable on-chain strategy asset.

`$SUITEGY` should be explained as:

- A fungible asset minted by paying SUI into the Micro SUItegy treasury.
- A market-traded expression of the SUI accumulation thesis.
- A governance and signal asset for future treasury policy.
- A possible future redemption or buyback participant if holders vote to enable those mechanisms.

`$SUITEGY` should not be explained as:

- A staking receipt.
- A guaranteed claim on 1:1 SUI.
- A fixed-yield product.
- A promise that treasury assets will always increase.
- A guarantee that the token price equals treasury NAV.

## Product Story

1. SUI is perceived as undervalued.
2. Micro SUItegy launches as a public on-chain treasury for accumulating SUI.
3. Users mint `$SUITEGY` with SUI, adding to the treasury.
4. The dashboard shows treasury SUI, `$SUITEGY` supply, mint activity, and governance state.
5. Holders vote on whether to continue issuing, pause issuance, buy back and burn, open redemption, or allocate a capped amount of treasury into higher-risk SUI exposure.
6. The protocol becomes a live public story: every treasury decision is visible and narratively tied to the SUI thesis.

## Phase Model

### Phase 1: Public Accumulation

Phase one is the MVP.

- Users mint `$SUITEGY` by paying SUI.
- SUI enters the treasury.
- `$SUITEGY` is transferable.
- Redemption is disabled.
- Governance is limited to signaling or admin-executed policy changes.
- The dashboard shows treasury, supply, mint state, and disclaimers.

Recommended first mint policy:

- Fixed mint rate at launch, for example `1 SUI -> N SUITEGY`.
- Optional max supply or mint cap.
- Admin or governance can pause minting.
- No bonding curve in the first implementation unless the user explicitly chooses a more speculative launch.

### Phase 2: Treasury Policy

Phase two turns the asset into an active strategy community.

Governance can decide:

- Continue issuing.
- Pause issuing.
- Change mint rate for future mint windows.
- Open new mint epochs.
- Execute buyback and burn.
- Stake part of treasury SUI.
- Keep a minimum treasury reserve ratio.

### Phase 3: 2x SUI Risk Sleeve

The 2x idea should exist, but not as the default phase-one behavior.

Governance may vote to allocate a capped part of treasury exposure into a higher-risk SUI long module. This should be presented as a risk sleeve rather than the whole product.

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

- Burn `$SUITEGY` for a pro-rata SUI redemption.
- Burn `$SUITEGY` only during redemption windows.
- Buyback and burn using treasury SUI without direct holder redemption.
- Hybrid model: partial redeem plus discretionary buyback.

Phase-one contracts should reserve the concept of `redeem_enabled = false`, but implementation can defer the full redemption function until the governance and accounting model is finalized.

## Protocol Architecture

### Move Package

Create a new Move module rather than overloading the existing `outage_chronicles::outage_chronicles` SFT mint module.

Suggested package/module:

```text
micro_suitegy::reserve
```

### Core Objects

`AdminCap`

- Owned object.
- Controls phase-one admin operations before governance is fully implemented.

`TreasuryVault`

- Shared object.
- Holds SUI proceeds or manages access to a SUI balance.
- Stores accounting fields such as total SUI received, SUI deployed, and SUI reserved.

`ReserveConfig`

- Shared object.
- Stores:
  - `mint_enabled`
  - `redeem_enabled`
  - `mint_rate`
  - `max_supply`
  - `total_minted`
  - `risk_sleeve_enabled`
  - `risk_sleeve_bps_cap`
  - `governance_mode`

`SUITEGY`

- Fungible asset type.
- Minted to users when they pay SUI into the treasury.
- Transferable by default.

`StrategyEvent`

- Event type for dashboard indexing.
- Emitted for mint, pause, unpause, policy update, buyback, burn, redeem, and risk-sleeve decisions.

### Entry Functions

`mint(config, treasury, sui_payment, ctx)`

- Requires `mint_enabled`.
- Converts the SUI payment into `$SUITEGY` according to `mint_rate`.
- Deposits SUI into `TreasuryVault`.
- Mints `$SUITEGY` to the sender.
- Emits a mint event.

`set_mint_enabled(admin_cap, config, enabled)`

- Phase-one admin function.
- Later replaced or gated by governance.

`set_mint_rate(admin_cap, config, mint_rate)`

- Changes only future issuance.
- Must not retroactively affect existing holders.

`set_redeem_enabled(admin_cap, config, enabled)`

- Should remain `false` in MVP.
- Exists only if the implementation is ready to enforce a clear redemption model.

`burn_for_signal(suitegy, ctx)`

- Optional.
- Lets users burn `$SUITEGY` for narrative or governance effects without claiming SUI.
- Useful for Chapter mechanics if direct redeem is not enabled.

`redeem(...)`

- Future phase.
- Do not ship until pro-rata accounting, reserve policy, and governance authorization are fully specified.

## Governance Model

Phase one can reuse the existing Outage Chronicles voting architecture as an off-chain or server-backed signaling layer while the Move protocol remains admin-controlled.

Governance scopes:

- Mint pause/unpause.
- New issuance window.
- Mint rate change.
- Treasury staking allocation.
- Buyback and burn.
- Redeem activation.
- 2x SUI risk-sleeve activation.
- Risk-sleeve cap.
- Emergency pause.

Voting power can combine:

- `$SUITEGY` balance.
- Existing Outage SFT holder boost.
- Chapter participation history.

Recommendation:

- Keep binding treasury execution admin-controlled in MVP.
- Label early votes as "holder signal" unless on-chain execution is fully wired.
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

### Main Dashboard

The first screen should explain what the user is buying and show the treasury state.

Required panels:

- Treasury SUI.
- `$SUITEGY` circulating supply.
- Mint rate.
- Mint open/paused state.
- Redeem disabled/enabled state.
- Risk sleeve disabled/enabled state.
- Holder count.
- Recent strategy events.

### Mint Panel

Inputs and states:

- SUI amount.
- Estimated `$SUITEGY` received.
- Wallet connect state.
- Mint disabled reason.
- Transaction pending/success/failure.
- Link to transaction digest.

Critical copy:

- "This is not staking."
- "No phase-one redemption claim."
- "Token is transferable and market-priced."
- "Future redemption, burn, and 2x policy require governance."

### Governance Panel

Initial proposals:

- Continue accumulation.
- Pause issuance.
- Open a buyback/burn vote.
- Keep 2x risk sleeve disabled.
- Research 2x risk sleeve activation.

Governance UI should clearly distinguish:

- Active vote.
- Holder signal.
- Admin-executable action.
- Executed policy.

## Integration With Existing Outage Chronicles

Existing pieces to reuse:

- Chapter map navigation.
- Shared `AppShell` and stable menu bar.
- Chapter page header.
- Vote panel patterns.
- Wallet connection through Sui dapp kit.
- Existing SFT ownership as an optional boost or access layer.

Existing pieces to avoid overloading:

- The current `OutageSft` contract should stay focused on the original mint/burn story.
- The current Chapter 2 poll should not become the treasury governance system directly unless the backend and data model are extended intentionally.

Recommended product relationship:

- Outage SFT = identity, access, and legacy chapter artifact.
- `$SUITEGY` = fungible strategy asset for the SUI accumulation treasury.
- Chapter 2 voting = precedent for weighted signal UX.
- Chapter 3 = treasury strategy control room.

## Risk And Compliance Boundaries

Required language:

- `$SUITEGY` is not staking.
- `$SUITEGY` is not a guaranteed SUI redemption receipt.
- Treasury value can go down.
- Market price can trade above or below any implied treasury value.
- Future governance can change protocol policy.
- 2x SUI exposure, if activated, can lose money quickly and may be liquidated.

Avoid language:

- Guaranteed returns.
- Principal protection.
- Fixed APY.
- "Redeem anytime" unless actually implemented.
- "Backed 1:1" unless the accounting and redemption model enforce it.

## Data Model

Frontend read model:

- `ReserveConfig`
- `TreasuryVault`
- `$SUITEGY` supply
- Connected wallet `$SUITEGY` balance
- Connected wallet Outage SFT ownership
- Recent `StrategyEvent` entries
- Current governance proposal states

Server-side or indexer model:

- Strategy events table.
- Treasury snapshots.
- Proposal table.
- Vote table.
- Holder signal weight.

Phase-one can render a minimal state from chain reads plus the existing vote backend pattern. A production version should index events.

## Testing

Move tests:

- Initializes config, treasury, and coin type.
- Mints `$SUITEGY` when mint is enabled.
- Rejects mint when mint is paused.
- Deposits SUI into treasury.
- Enforces max supply if configured.
- Prevents redemption when `redeem_enabled = false`.
- Allows admin to pause/unpause mint.
- Emits expected events where testable.

Frontend tests:

- Renders Micro SUItegy dashboard.
- Explains that the asset is not staking.
- Shows redeem disabled state.
- Shows risk sleeve disabled state.
- Calculates estimated `$SUITEGY` from SUI input.
- Disables mint when wallet is disconnected.
- Disables mint when config is missing or mint is paused.
- Shows governance proposal state without implying automatic execution.

Manual checks:

- Desktop strategy room.
- Mobile strategy room.
- Wallet connect and mint transaction flow.
- Copy clarity around non-redemption and risk.

## Acceptance Criteria

- A user can understand that they are buying a tradable SUI strategy asset, not staking SUI.
- The product preserves the "on-chain MicroStrategy for SUI" narrative.
- Treasury accumulation is transparent.
- Phase-one redemption is clearly disabled.
- `$SUITEGY` is designed as a transferable fungible asset.
- Governance scope covers issuance, accumulation, burn, buyback, redemption, and optional 2x risk sleeve.
- 2x SUI exposure is framed as a future capped module, not the default treasury strategy.
- The design fits the existing Outage Chronicles chapter/control-room architecture.

## Open Decisions

These should be resolved before implementation planning:

1. Final asset name and symbol: `$SUITEGY`, `$OSUI`, or another name.
2. Initial mint rate.
3. Whether phase one has a hard max supply.
4. Whether Outage SFT holders receive a mint boost, governance boost, or early access.
5. Whether phase-one governance is signal-only or has any on-chain execution.
6. Whether the first implementation includes a new Move package immediately or starts as a frontend/UX prototype with mocked treasury state.
