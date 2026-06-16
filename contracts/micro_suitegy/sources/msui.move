module micro_suitegy::msui;

use sui::balance::{Self, Balance};
use sui::coin::{Self, Coin, TreasuryCap};
use sui::event;
use sui::sui::SUI;
use sui::url;

const E_MINT_PAUSED: u64 = 0;
const E_MINT_TOO_SMALL: u64 = 1;
const E_MAX_SUPPLY_EXCEEDED: u64 = 2;
const E_MINT_OVERFLOW: u64 = 3;

const U64_MAX: u128 = 18_446_744_073_709_551_615;
const U128_MAX: u128 = 340_282_366_920_938_463_463_374_607_431_768_211_455;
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

public struct MintEvent has copy, drop {
    minter: address,
    sui_received_mist: u64,
    msui_minted_base_units: u64,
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

public fun set_mint_enabled(_: &AdminCap, state: &mut ReserveState, enabled: bool) {
    state.mint_enabled = enabled
}

public fun set_mint_rate(_: &AdminCap, state: &mut ReserveState, mint_rate_msui_per_sui: u64) {
    state.mint_rate_msui_per_sui = mint_rate_msui_per_sui
}

#[allow(lint(self_transfer))]
public fun mint(
    state: &mut ReserveState,
    treasury: &mut TreasuryVault,
    payment: Coin<SUI>,
    ctx: &mut TxContext,
) {
    assert!(state.mint_enabled, E_MINT_PAUSED);

    let payment_mist = coin::value(&payment);
    assert!(payment_mist >= state.min_mint_mist, E_MINT_TOO_SMALL);
    assert!(state.mint_rate_msui_per_sui > 0, E_MINT_TOO_SMALL);

    let minted_base_units = calculate_mint_base_units(payment_mist, state.mint_rate_msui_per_sui);
    assert!(minted_base_units > 0, E_MINT_TOO_SMALL);

    let next_total_minted =
        (state.total_minted_base_units as u128) + (minted_base_units as u128);
    assert!(next_total_minted <= (state.max_supply_base_units as u128), E_MAX_SUPPLY_EXCEEDED);

    let next_total_received =
        (treasury.total_sui_received_mist as u128) + (payment_mist as u128);
    assert!(next_total_received <= U64_MAX, E_MINT_OVERFLOW);

    balance::join(&mut treasury.balance, coin::into_balance(payment));
    treasury.total_sui_received_mist = (next_total_received as u64);
    state.total_minted_base_units = (next_total_minted as u64);

    let minted = coin::mint(&mut state.treasury_cap, minted_base_units, ctx);
    event::emit(MintEvent {
        minter: ctx.sender(),
        sui_received_mist: payment_mist,
        msui_minted_base_units: minted_base_units,
    });
    transfer::public_transfer(minted, ctx.sender())
}

fun calculate_mint_base_units(payment_mist: u64, mint_rate_msui_per_sui: u64): u64 {
    let payment = (payment_mist as u128);
    let rate = (mint_rate_msui_per_sui as u128);
    assert!(payment <= U128_MAX / rate, E_MINT_OVERFLOW);
    let payment_times_rate = payment * rate;
    assert!(payment_times_rate <= U128_MAX / MSUI_BASE_UNITS_PER_MSUI, E_MINT_OVERFLOW);
    let numerator = payment_times_rate * MSUI_BASE_UNITS_PER_MSUI;
    let minted_base_units = numerator / MIST_PER_SUI;
    assert!(minted_base_units <= U64_MAX, E_MINT_OVERFLOW);
    (minted_base_units as u64)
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
