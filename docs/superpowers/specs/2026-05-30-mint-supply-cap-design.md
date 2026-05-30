# Mint Supply Cap Design

Date: 2026-05-30

## Summary

Add a global maximum mint count to the Outage Chronicles Sui contract. The max lives on the shared `MintConfig`, public minting aborts once `mint_count` reaches that value, and the admin can update the max with `AdminCap`.

## Selected Approach

Use a mutable global supply cap on `MintConfig`.

Alternative options considered:

- Hard-code a fixed cap in the Move module. This is simple but cannot satisfy admin updates.
- Enforce `new_max >= mint_count` when admin changes the cap. This avoids a "sold out below current count" state but removes the useful ability to close supply by lowering the cap.
- Store `max_mint_count` on `MintConfig` and allow any `u64`. This is the selected option because it is minimal, explicit, and lets the admin close or reopen supply without new objects.

## Contract Changes

`MintConfig` adds:

- `max_mint_count: u64`

Initialization sets `max_mint_count` to `10000`, matching the existing frontend supply copy.

New admin function:

- `set_max_mint_count(admin_cap, mint_config, max_mint_count)`

Mint behavior:

- `mint` still requires `mint_enabled`.
- `mint` still requires a non-empty `image_url`.
- `mint` aborts with `EMaxMintReached` when `mint_count >= max_mint_count`.
- Successful minting keeps the existing serial behavior: next serial is `mint_count + 1`.

Read helper:

- `max_mint_count(config): u64`

## Frontend Changes

The Sui object parser reads `max_mint_count` into `MintConfigView.maxMintCount`.

The mint panel displays actual supply as `mintCount / maxMintCount` and disables minting when the cap is reached.

The admin panel exposes a numeric max supply field and calls a new transaction builder for `set_max_mint_count`.

## Testing

Move tests cover:

- Initial max supply defaults to `10000`.
- Admin can update max supply.
- A second mint aborts when max supply is set to `1`.

Frontend tests cover:

- Parsing `max_mint_count`.
- Transaction target construction for `set_max_mint_count`.
- Mint panel display and sold-out disabling.
- Admin panel rendering and invoking max supply updates.
