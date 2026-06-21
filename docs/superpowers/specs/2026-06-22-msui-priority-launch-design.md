# MSUI Priority Launch Design

Date: 2026-06-22

## Summary

This spec extends the base Micro SUItegy design with the launch mechanics required before mainnet deployment:

- SFT holders do not receive priority purchase rights. They may burn an Outage SFT for a small sponsored MSUI reward.
- Chapter 2 voters receive early mint rights through non-transferable voter mint passes.
- Public minting must be window-capped. The existing ungated public `mint` path must not be the mainnet launch surface.
- The first launch remains deposit-only: no redemption, no treasury withdrawal, no buyback execution, no oracle pricing, and no risk sleeve execution.

The goal is to reward existing project participation without weakening the core story: MSUI is a market-priced SUI treasury strategy asset, not a staking receipt or guaranteed redemption claim.

## Existing State

The current `contracts/micro_suitegy` package creates:

- `Coin<MSUI>` with 9 decimals.
- `ReserveState` with a stored `TreasuryCap<MSUI>`.
- `TreasuryVault` that holds SUI deposits.
- A public `mint(state, treasury, payment, ctx)` entry path controlled only by `mint_enabled`, `min_mint_mist`, `mint_rate_msui_per_sui`, and `max_supply_base_units`.

That is sufficient for a testnet MVP, but it is not sufficient for mainnet launch because it cannot enforce:

- SFT burn-to-claim rewards.
- Chapter 2 voter-only mint rights.
- Per-window mint caps.
- Founder seed minting while public mint remains closed.

## Launch Principles

1. Rewards must be funded before they are claimable.
2. Early mint rights must be enforced on-chain, not only in the frontend.
3. Reward math must be tied to a locked reward epoch rate, not to a live mutable mint rate.
4. Public mint windows must have explicit SUI caps.
5. Mainnet deployment must not ship any route that lets wallets bypass the intended launch windows.

## Token And Rate Policy

Launch display rate:

```text
1 SUI = 1,000 MSUI
```

This remains the launch mint rate, not NAV.

The protocol should distinguish three rates:

- `mint_rate_msui_per_sui`: current rate for active paid mint windows.
- `sft_reward_rate_msui_per_sui`: locked rate for the current SFT reward epoch.
- future rates for later windows, if governance/admin opens them.

SFT rewards must not automatically change when `mint_rate_msui_per_sui` changes later.

## SFT Burn Reward

SFT holders can burn an Outage SFT to receive MSUI.

This is a migration reward, not an early purchase right.

Initial reward policy:

```text
sft_reward_sui_equivalent_mist = 100_000_000   // 0.1 SUI
sft_reward_rate_msui_per_sui = 1_000
reward_per_sft = 100 MSUI
max_sft_reward_claims = 500
required_sponsor_budget = 50 SUI
```

The reward is defined as:

```text
reward_per_sft_base_units =
  sft_reward_sui_equivalent_mist
  * sft_reward_rate_msui_per_sui
  * MSUI_BASE_UNITS_PER_MSUI
  / MIST_PER_SUI
```

At the launch rate, that produces `100 MSUI` per burned SFT.

### Sponsored Reward Pool

The reward must be funded by sponsor SUI before claims open.

Admin funds the SFT reward pool by calling a function that:

- accepts `Coin<SUI>` payment,
- deposits the payment into `TreasuryVault.balance`,
- increases `sft_reward_sponsored_mist`,
- increases the reward claim capacity by `payment_mist / sft_reward_sui_equivalent_mist`,
- does not mint MSUI to the sponsor.

When a user claims:

- the user burns one eligible Outage SFT,
- the protocol decrements remaining reward capacity,
- the protocol mints `reward_per_sft` MSUI to the user,
- the MSUI reward counts toward `total_minted_base_units`,
- the SUI backing remains in the treasury.

This keeps the reward from becoming unbacked dilution.

### Outage SFT Burn Path

The existing Outage SFT module has `burn_with_permit(sft, permit, ctx)`, which consumes an SFT and matching `BurnPermit` without returning a non-droppable receipt.

The MSUI reward claim should use that path:

```text
burn_sft_for_msui(state, treasury, sft, burn_permit, ctx)
```

It should:

- require SFT reward claims to be enabled,
- require reward capacity to remain,
- call `outage_chronicles::burn_with_permit(sft, burn_permit, ctx)`,
- mint the locked reward amount to `ctx.sender()`,
- emit `SftRewardClaimEvent`.

Eligibility is based on holding a burnable Outage SFT and a matching burn permit at claim time. Historical minters who no longer hold an SFT are not covered by this burn path unless a separate historical-minter pass is designed later.

### Burn Permit Operations

Because the existing Outage SFT burn-with-permit path requires permits, launch operations must include:

- snapshot current SFT holders,
- issue matching `BurnPermit` objects in batches using the Outage SFT admin cap,
- publish clear UI copy that SFT reward claim requires both the SFT and its permit.

If SFT ownership changes after permit issuance, the old permit may no longer be usable. The launch process can either freeze the snapshot rule or run a permit refresh before claims open.

## Chapter 2 Voter Early Mint

Chapter 2 voters receive early mint rights because they participated in the project direction.

Eligibility source:

- production D1 `votes` table for the Chapter 2 poll,
- normalized wallet addresses,
- one pass per wallet,
- no manual additions unless explicitly recorded in the launch checklist.

Initial voter pass policy:

```text
voter_pass_cap_mist = 100_000_000_000   // 100 SUI
voter_pass_rate = active voter window mint rate
expected voter count = about 10-20 wallets
```

Each voter receives one non-transferable `VoterMintPass`.

The pass records:

- `owner: address`
- `cap_mist: u64`
- `used_mist: u64`
- `created_at_ms: u64` or epoch marker if available

The pass should have `key` but not `store`, so it cannot be publicly transferred by users.

### Voter Mint Function

Paid early mint should use:

```text
mint_with_voter_pass(state, treasury, voter_pass, payment, ctx)
```

It should:

- require `ctx.sender() == voter_pass.owner`,
- require the active mint phase to be `VOTER_PRIORITY`,
- require `voter_pass.used_mist + payment_mist <= voter_pass.cap_mist`,
- require active window remaining capacity,
- deposit SUI into the treasury,
- mint MSUI at the active voter window rate,
- update pass usage,
- update active window usage,
- update total mint accounting,
- emit `VoterMintEvent`.

Voters may mint in multiple transactions until their pass cap is reached.

## Founder Seed Mint

The founder needs MSUI for initial SUI/MSUI liquidity without briefly opening public mint.

Add an admin-only seed function:

```text
admin_seed_mint(admin_cap, state, treasury, payment, recipient, ctx)
```

It should:

- require `AdminCap`,
- deposit SUI into the treasury,
- mint MSUI at the configured launch rate,
- send MSUI to `recipient`,
- not require public mint to be open,
- emit `FounderSeedMintEvent`.

Recommended initial operation:

```text
Founder seed mint: 10 SUI -> 10,000 MSUI
Founder LP contribution: separate 10 SUI + 10,000 MSUI
```

The seed SUI remains in treasury. The LP SUI is founder-provided separately and is not withdrawn from treasury.

## Mint Windows

The contract should keep `mint_enabled` as an emergency switch and add an explicit mint phase:

```text
PHASE_CLOSED = 0
PHASE_VOTER_PRIORITY = 1
PHASE_PUBLIC = 2
```

SFT reward claims are controlled separately by `sft_reward_enabled`; they are not a paid mint phase.

Active paid mint window fields:

- `mint_phase: u8`
- `active_window_rate_msui_per_sui: u64`
- `active_window_cap_mist: u64`
- `active_window_minted_mist: u64`

Admin can open a paid window by setting phase, rate, and cap. Admin can close the window by setting phase to closed or by disabling `mint_enabled`.

The old public `mint` function must become a gated public-window mint:

- allowed only when `mint_enabled == true`,
- allowed only when `mint_phase == PHASE_PUBLIC`,
- enforced by active window cap,
- still deposits all SUI into treasury,
- still enforces minimum mint and total supply cap.

No function may allow arbitrary public wallets to mint during closed or voter-only phases.

## Public Mint

Public mint opens only after:

- SFT reward claim is ready or intentionally deferred,
- voter passes have been issued,
- voter priority window has either closed or reached its cap,
- initial liquidity has been seeded.

Recommended first public window:

```text
public_window_cap_mist = 50-100 SUI
public_window_rate = 1,000 MSUI / SUI
minimum mint = 0.1 SUI
```

The public window cap is a launch control, not the global max supply.

## Frontend Requirements

The Chapter 3 panel should show:

- treasury SUI,
- total MSUI minted,
- current mint phase,
- active window cap and used amount,
- active window rate,
- wallet MSUI balance,
- voter pass status when connected,
- SFT reward claim status when connected,
- warnings that MSUI has no redemption claim and no fixed yield.

User actions:

- founder/admin seed mint is admin-only and can be omitted from public UI if handled by script.
- SFT holder can burn SFT and claim reward when they also hold a valid burn permit.
- voter can mint with pass during voter priority phase.
- public user can mint only during public phase.

The UI must not show an enabled generic mint button during closed or voter-only phases for users without the matching right.

## Backend And Operations Requirements

Production D1 is the source of truth for voter pass eligibility.

Add an operations script or documented command to export:

```sql
SELECT DISTINCT lower(wallet_address) AS wallet_address
FROM votes
WHERE poll_id = 'chapter-2-next-signal'
ORDER BY wallet_address;
```

The export must be stored as a launch artifact before pass issuance.

Pass issuance should be scriptable:

- read voter snapshot JSON/CSV,
- build transactions to call `create_voter_mint_pass`,
- record transaction digests,
- fail if duplicate addresses are present.

SFT permit issuance should be scriptable or documented:

- snapshot current SFT owners,
- call `authorize_burn` for each SFT owner/object pair,
- record transaction digests.

## Mainnet Deployment Gate

Do not deploy the current testnet MVP directly to mainnet.

Mainnet deployment requires:

- Move tests for all new launch invariants.
- Frontend transaction helper tests.
- D1 voter snapshot export verified against production D1.
- SFT burn permit strategy chosen and rehearsed on testnet.
- Testnet dry run of:
  - admin seed mint,
  - sponsor reward funding,
  - SFT burn reward claim,
  - voter pass mint,
  - public mint window cap.
- A deployment checklist containing object IDs, package ID, admin caps, treasury ID, reserve state ID, and all launch transaction digests.

## Non-Goals

This launch extension does not add:

- redemption,
- buyback execution,
- treasury withdrawals,
- SUI staking,
- oracle pricing,
- 2x SUI execution,
- historical SFT minter rewards for wallets that no longer hold SFT,
- automatic DEX LP creation from treasury funds.

Those remain future modules requiring separate specs.

## Acceptance Criteria

- SFT burn reward is claimable only by burning an eligible SFT with a valid permit.
- SFT burn reward cannot exceed the sponsored reward pool.
- SFT burn reward amount is locked by epoch rate and does not change when paid mint rate changes later.
- Voter early mint is only available to wallets with non-transferable passes.
- Voter pass cap is enforced per wallet.
- Public mint is unavailable during closed and voter-priority phases.
- Public mint enforces active window cap.
- Founder seed mint can happen without opening public mint.
- Treasury SUI accounting includes paid mints and sponsored reward funding.
- No function can withdraw SUI from treasury in this launch.
- No function can redeem MSUI for SUI in this launch.
