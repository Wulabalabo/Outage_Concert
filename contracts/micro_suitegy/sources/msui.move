module micro_suitegy::msui;

use sui::balance::{Self, Balance};
use sui::coin::{Self, TreasuryCap};
use sui::sui::SUI;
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
const STATUS_DISABLED: u8 = 0;
const GOVERNANCE_MODE_SIGNAL_ONLY: u8 = 0;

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

fun init(witness: MSUI, ctx: &mut TxContext) {
    create_initial_state(witness, ctx)
}

#[test_only]
public fun init_for_testing(ctx: &mut TxContext) {
    create_initial_state(MSUI {}, ctx)
}

#[allow(deprecated_usage, lint(self_transfer))]
fun create_initial_state(witness: MSUI, ctx: &mut TxContext) {
    let (treasury_cap, metadata) = coin::create_currency<MSUI>(
        witness,
        9,
        b"MSUI",
        b"Micro SUItegy",
        b"Deposit-only Micro SUItegy reserve token.",
        option::some(url::new_unsafe_from_bytes(b"https://mindfrog.xyz/msui.png")),
        ctx,
    );

    transfer::public_freeze_object(metadata);
    transfer::transfer(AdminCap { id: object::new(ctx) }, ctx.sender());
    transfer::share_object(ReserveState {
        id: object::new(ctx),
        treasury_cap,
        mint_enabled: false,
        mint_rate_msui_per_sui: DEFAULT_MINT_RATE_MSUI_PER_SUI,
        min_mint_mist: DEFAULT_MIN_MINT_MIST,
        max_supply_base_units: DEFAULT_MAX_SUPPLY_BASE_UNITS,
        total_minted_base_units: 0,
        total_burned_for_signal_base_units: 0,
        redeem_status: STATUS_DISABLED,
        risk_sleeve_status: STATUS_DISABLED,
        governance_mode: GOVERNANCE_MODE_SIGNAL_ONLY,
    });
    transfer::share_object(TreasuryVault {
        id: object::new(ctx),
        balance: balance::zero<SUI>(),
        total_sui_received_mist: 0,
        total_sui_withdrawn_mist: 0,
        reserved_sui_mist: 0,
        deployed_sui_mist: 0,
    })
}

public fun mint_enabled(state: &ReserveState): bool {
    state.mint_enabled
}

public fun error_mint_paused(): u64 {
    E_MINT_PAUSED
}

public fun error_mint_too_small(): u64 {
    E_MINT_TOO_SMALL
}

public fun error_max_supply_exceeded(): u64 {
    E_MAX_SUPPLY_EXCEEDED
}

public fun error_mint_overflow(): u64 {
    E_MINT_OVERFLOW
}

public fun mist_per_sui(): u128 {
    MIST_PER_SUI
}

public fun msui_base_units_per_msui(): u128 {
    MSUI_BASE_UNITS_PER_MSUI
}

public fun mint_rate_msui_per_sui(state: &ReserveState): u64 {
    state.mint_rate_msui_per_sui
}

public fun min_mint_mist(state: &ReserveState): u64 {
    state.min_mint_mist
}

public fun max_supply_base_units(state: &ReserveState): u64 {
    state.max_supply_base_units
}

public fun total_minted_base_units(state: &ReserveState): u64 {
    state.total_minted_base_units
}

public fun total_burned_for_signal_base_units(state: &ReserveState): u64 {
    state.total_burned_for_signal_base_units
}

public fun redeem_status(state: &ReserveState): u8 {
    state.redeem_status
}

public fun risk_sleeve_status(state: &ReserveState): u8 {
    state.risk_sleeve_status
}

public fun governance_mode(state: &ReserveState): u8 {
    state.governance_mode
}

public fun treasury_balance_mist(treasury: &TreasuryVault): u64 {
    balance::value(&treasury.balance)
}

public fun treasury_total_sui_received_mist(treasury: &TreasuryVault): u64 {
    treasury.total_sui_received_mist
}

public fun treasury_total_sui_withdrawn_mist(treasury: &TreasuryVault): u64 {
    treasury.total_sui_withdrawn_mist
}

public fun treasury_reserved_sui_mist(treasury: &TreasuryVault): u64 {
    treasury.reserved_sui_mist
}

public fun treasury_deployed_sui_mist(treasury: &TreasuryVault): u64 {
    treasury.deployed_sui_mist
}
