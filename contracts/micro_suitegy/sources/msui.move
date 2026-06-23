module micro_suitegy::msui;

use outage_chronicles::outage_chronicles::{Self as outage, BurnPermit, OutageSft};
use sui::balance::{Self, Balance};
use sui::coin::{Self, Coin, TreasuryCap};
use sui::event;
use sui::sui::SUI;
use sui::url;

const E_MINT_PAUSED: u64 = 0;
const E_MINT_TOO_SMALL: u64 = 1;
const E_MAX_SUPPLY_EXCEEDED: u64 = 2;
const E_MINT_OVERFLOW: u64 = 3;
const E_WRONG_MINT_PHASE: u64 = 4;
const E_WINDOW_CAP_EXCEEDED: u64 = 5;
const E_SFT_REWARD_DISABLED: u64 = 6;
const E_SFT_REWARD_POOL_EXHAUSTED: u64 = 7;
const E_SFT_REWARD_OVERFLOW: u64 = 8;
const E_VOTER_PASS_WRONG_OWNER: u64 = 9;
const E_VOTER_PASS_CAP_EXCEEDED: u64 = 10;
const E_SFT_REWARD_INVALID_FUNDING_AMOUNT: u64 = 11;

const U64_MAX: u128 = 18_446_744_073_709_551_615;
const U128_MAX: u128 = 340_282_366_920_938_463_463_374_607_431_768_211_455;
const MIST_PER_SUI: u128 = 1_000_000_000;
const MSUI_BASE_UNITS_PER_MSUI: u128 = 1_000_000_000;
const DEFAULT_MINT_RATE_MSUI_PER_SUI: u64 = 1_000;
const DEFAULT_MIN_MINT_MIST: u64 = 100_000_000;
const DEFAULT_MAX_SUPPLY_BASE_UNITS: u64 = 1_000_000_000_000_000_000;
const DEFAULT_SFT_REWARD_SUI_EQUIVALENT_MIST: u64 = 100_000_000;
const DEFAULT_VOTER_PASS_CAP_MIST: u64 = 100_000_000_000;
const STATUS_DISABLED: u8 = 0;
const GOVERNANCE_MODE_SIGNAL_ONLY: u8 = 0;
const PHASE_CLOSED: u8 = 0;
const PHASE_VOTER_PRIORITY: u8 = 1;
const PHASE_PUBLIC: u8 = 2;

public struct MSUI has drop {}

public struct AdminCap has key, store {
    id: UID,
}

public struct VoterMintPass has key {
    id: UID,
    owner: address,
    cap_mist: u64,
    used_mist: u64,
}

public struct ReserveState has key {
    id: UID,
    treasury_cap: TreasuryCap<MSUI>,
    mint_enabled: bool,
    mint_rate_msui_per_sui: u64,
    mint_phase: u8,
    active_window_rate_msui_per_sui: u64,
    active_window_cap_mist: u64,
    active_window_minted_mist: u64,
    sft_reward_enabled: bool,
    sft_reward_sui_equivalent_mist: u64,
    sft_reward_rate_msui_per_sui: u64,
    sft_reward_sponsored_mist: u64,
    sft_reward_claimed_count: u64,
    sft_reward_max_claim_count: u64,
    sft_reward_minted_base_units: u64,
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

public struct VoterMintEvent has copy, drop {
    voter: address,
    sui_received_mist: u64,
    msui_minted_base_units: u64,
    rate_msui_per_sui: u64,
    pass_used_mist: u64,
    pass_cap_mist: u64,
}

public struct FounderSeedMintEvent has copy, drop {
    admin: address,
    recipient: address,
    sui_received_mist: u64,
    msui_minted_base_units: u64,
    rate_msui_per_sui: u64,
}

public struct SftRewardClaimEvent has copy, drop {
    claimant: address,
    burned_sft_id: ID,
    reward_base_units: u64,
    claimed_count: u64,
    max_claim_count: u64,
}

#[test_only]
public fun founder_seed_mint_event_admin(event: &FounderSeedMintEvent): address {
    event.admin
}

#[test_only]
public fun founder_seed_mint_event_recipient(event: &FounderSeedMintEvent): address {
    event.recipient
}

#[test_only]
public fun founder_seed_mint_event_sui_received_mist(event: &FounderSeedMintEvent): u64 {
    event.sui_received_mist
}

#[test_only]
public fun founder_seed_mint_event_msui_minted_base_units(event: &FounderSeedMintEvent): u64 {
    event.msui_minted_base_units
}

#[test_only]
public fun founder_seed_mint_event_rate_msui_per_sui(event: &FounderSeedMintEvent): u64 {
    event.rate_msui_per_sui
}

#[test_only]
public fun voter_mint_event_voter(event: &VoterMintEvent): address {
    event.voter
}

#[test_only]
public fun voter_mint_event_sui_received_mist(event: &VoterMintEvent): u64 {
    event.sui_received_mist
}

#[test_only]
public fun voter_mint_event_msui_minted_base_units(event: &VoterMintEvent): u64 {
    event.msui_minted_base_units
}

#[test_only]
public fun voter_mint_event_rate_msui_per_sui(event: &VoterMintEvent): u64 {
    event.rate_msui_per_sui
}

#[test_only]
public fun voter_mint_event_pass_used_mist(event: &VoterMintEvent): u64 {
    event.pass_used_mist
}

#[test_only]
public fun voter_mint_event_pass_cap_mist(event: &VoterMintEvent): u64 {
    event.pass_cap_mist
}

#[test_only]
public fun sft_reward_claim_event_claimant(event: &SftRewardClaimEvent): address {
    event.claimant
}

#[test_only]
public fun sft_reward_claim_event_burned_sft_id(event: &SftRewardClaimEvent): ID {
    event.burned_sft_id
}

#[test_only]
public fun sft_reward_claim_event_reward_base_units(event: &SftRewardClaimEvent): u64 {
    event.reward_base_units
}

#[test_only]
public fun sft_reward_claim_event_claimed_count(event: &SftRewardClaimEvent): u64 {
    event.claimed_count
}

#[test_only]
public fun sft_reward_claim_event_max_claim_count(event: &SftRewardClaimEvent): u64 {
    event.max_claim_count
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
        option::some(url::new_unsafe_from_bytes(b"https://soc.mindfrog.xyz/msui.png")),
        ctx,
    );

    transfer::public_freeze_object(metadata);
    transfer::transfer(AdminCap { id: object::new(ctx) }, ctx.sender());
    transfer::share_object(ReserveState {
        id: object::new(ctx),
        treasury_cap,
        mint_enabled: false,
        mint_rate_msui_per_sui: DEFAULT_MINT_RATE_MSUI_PER_SUI,
        mint_phase: PHASE_CLOSED,
        active_window_rate_msui_per_sui: DEFAULT_MINT_RATE_MSUI_PER_SUI,
        active_window_cap_mist: 0,
        active_window_minted_mist: 0,
        sft_reward_enabled: false,
        sft_reward_sui_equivalent_mist: DEFAULT_SFT_REWARD_SUI_EQUIVALENT_MIST,
        sft_reward_rate_msui_per_sui: DEFAULT_MINT_RATE_MSUI_PER_SUI,
        sft_reward_sponsored_mist: 0,
        sft_reward_claimed_count: 0,
        sft_reward_max_claim_count: 0,
        sft_reward_minted_base_units: 0,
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

public fun set_sft_reward_enabled(_: &AdminCap, state: &mut ReserveState, enabled: bool) {
    state.sft_reward_enabled = enabled
}

public fun set_mint_rate(_: &AdminCap, state: &mut ReserveState, mint_rate_msui_per_sui: u64) {
    state.mint_rate_msui_per_sui = mint_rate_msui_per_sui
}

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

#[allow(lint(self_transfer))]
public fun mint(
    state: &mut ReserveState,
    treasury: &mut TreasuryVault,
    payment: Coin<SUI>,
    ctx: &mut TxContext,
) {
    assert!(state.mint_enabled, E_MINT_PAUSED);
    assert!(state.mint_phase == PHASE_PUBLIC, E_WRONG_MINT_PHASE);

    let payment_mist = coin::value(&payment);
    assert!(payment_mist >= state.min_mint_mist, E_MINT_TOO_SMALL);
    assert!(state.active_window_rate_msui_per_sui > 0, E_MINT_TOO_SMALL);
    let next_window_minted =
        (state.active_window_minted_mist as u128) + (payment_mist as u128);
    assert!(
        next_window_minted <= (state.active_window_cap_mist as u128),
        E_WINDOW_CAP_EXCEEDED,
    );

    let rate_msui_per_sui = state.active_window_rate_msui_per_sui;
    let (minted, minted_base_units) = deposit_and_mint(
        state,
        treasury,
        payment,
        rate_msui_per_sui,
        ctx,
    );
    state.active_window_minted_mist = (next_window_minted as u64);

    event::emit(MintEvent {
        minter: ctx.sender(),
        sui_received_mist: payment_mist,
        msui_minted_base_units: minted_base_units,
    });
    transfer::public_transfer(minted, ctx.sender())
}

#[allow(lint(self_transfer))]
public fun mint_with_voter_pass(
    state: &mut ReserveState,
    treasury: &mut TreasuryVault,
    pass: &mut VoterMintPass,
    payment: Coin<SUI>,
    ctx: &mut TxContext,
) {
    assert!(ctx.sender() == pass.owner, E_VOTER_PASS_WRONG_OWNER);
    assert!(state.mint_enabled, E_MINT_PAUSED);
    assert!(state.mint_phase == PHASE_VOTER_PRIORITY, E_WRONG_MINT_PHASE);

    let payment_mist = coin::value(&payment);
    let next_pass_used = (pass.used_mist as u128) + (payment_mist as u128);
    assert!(next_pass_used <= (pass.cap_mist as u128), E_VOTER_PASS_CAP_EXCEEDED);
    let next_window_minted =
        (state.active_window_minted_mist as u128) + (payment_mist as u128);
    assert!(
        next_window_minted <= (state.active_window_cap_mist as u128),
        E_WINDOW_CAP_EXCEEDED,
    );

    let rate_msui_per_sui = state.active_window_rate_msui_per_sui;
    let (minted, minted_base_units) = deposit_and_mint(
        state,
        treasury,
        payment,
        rate_msui_per_sui,
        ctx,
    );
    pass.used_mist = (next_pass_used as u64);
    state.active_window_minted_mist = (next_window_minted as u64);

    event::emit(VoterMintEvent {
        voter: ctx.sender(),
        sui_received_mist: payment_mist,
        msui_minted_base_units: minted_base_units,
        rate_msui_per_sui,
        pass_used_mist: pass.used_mist,
        pass_cap_mist: pass.cap_mist,
    });
    transfer::public_transfer(minted, ctx.sender())
}

public fun admin_seed_mint(
    _: &AdminCap,
    state: &mut ReserveState,
    treasury: &mut TreasuryVault,
    payment: Coin<SUI>,
    seed_rate_msui_per_sui: u64,
    recipient: address,
    ctx: &mut TxContext,
) {
    let payment_mist = coin::value(&payment);
    let (minted, minted_base_units) =
        deposit_and_mint(state, treasury, payment, seed_rate_msui_per_sui, ctx);
    event::emit(FounderSeedMintEvent {
        admin: ctx.sender(),
        recipient,
        sui_received_mist: payment_mist,
        msui_minted_base_units: minted_base_units,
        rate_msui_per_sui: seed_rate_msui_per_sui,
    });
    transfer::public_transfer(minted, recipient)
}

public fun fund_sft_reward_pool(
    _: &AdminCap,
    state: &mut ReserveState,
    treasury: &mut TreasuryVault,
    payment: Coin<SUI>,
) {
    let payment_mist = coin::value(&payment);
    assert!(state.sft_reward_sui_equivalent_mist > 0, E_SFT_REWARD_OVERFLOW);
    assert!(
        payment_mist % state.sft_reward_sui_equivalent_mist == 0,
        E_SFT_REWARD_INVALID_FUNDING_AMOUNT,
    );

    let added_claim_count = payment_mist / state.sft_reward_sui_equivalent_mist;
    let next_sponsored_mist =
        (state.sft_reward_sponsored_mist as u128) + (payment_mist as u128);
    assert!(next_sponsored_mist <= U64_MAX, E_SFT_REWARD_OVERFLOW);
    let next_max_claim_count =
        (state.sft_reward_max_claim_count as u128) + (added_claim_count as u128);
    assert!(next_max_claim_count <= U64_MAX, E_SFT_REWARD_OVERFLOW);
    let next_total_received =
        (treasury.total_sui_received_mist as u128) + (payment_mist as u128);
    assert!(next_total_received <= U64_MAX, E_SFT_REWARD_OVERFLOW);

    balance::join(&mut treasury.balance, coin::into_balance(payment));
    treasury.total_sui_received_mist = (next_total_received as u64);
    state.sft_reward_sponsored_mist = (next_sponsored_mist as u64);
    state.sft_reward_max_claim_count = (next_max_claim_count as u64);
}

#[allow(lint(self_transfer))]
public fun burn_sft_for_msui(
    state: &mut ReserveState,
    sft: OutageSft,
    permit: BurnPermit,
    ctx: &mut TxContext,
) {
    assert!(state.sft_reward_enabled, E_SFT_REWARD_DISABLED);
    assert!(
        state.sft_reward_claimed_count < state.sft_reward_max_claim_count,
        E_SFT_REWARD_POOL_EXHAUSTED,
    );

    let reward_base_units = calculate_sft_reward_base_units(state);
    assert!(reward_base_units > 0, E_MINT_TOO_SMALL);
    let next_total_minted =
        (state.total_minted_base_units as u128) + (reward_base_units as u128);
    assert!(next_total_minted <= (state.max_supply_base_units as u128), E_MAX_SUPPLY_EXCEEDED);
    let next_reward_minted =
        (state.sft_reward_minted_base_units as u128) + (reward_base_units as u128);
    assert!(next_reward_minted <= U64_MAX, E_SFT_REWARD_OVERFLOW);
    let next_claimed_count = state.sft_reward_claimed_count + 1;
    let burned_sft_id = object::id(&sft);

    outage::burn_with_permit(sft, permit, ctx);

    state.sft_reward_claimed_count = next_claimed_count;
    state.sft_reward_minted_base_units = (next_reward_minted as u64);
    state.total_minted_base_units = (next_total_minted as u64);

    let minted = coin::mint(&mut state.treasury_cap, reward_base_units, ctx);
    event::emit(SftRewardClaimEvent {
        claimant: ctx.sender(),
        burned_sft_id,
        reward_base_units,
        claimed_count: next_claimed_count,
        max_claim_count: state.sft_reward_max_claim_count,
    });
    transfer::public_transfer(minted, ctx.sender())
}

fun deposit_and_mint(
    state: &mut ReserveState,
    treasury: &mut TreasuryVault,
    payment: Coin<SUI>,
    rate_msui_per_sui: u64,
    ctx: &mut TxContext,
): (Coin<MSUI>, u64) {
    let payment_mist = coin::value(&payment);
    assert!(payment_mist >= state.min_mint_mist, E_MINT_TOO_SMALL);
    assert!(rate_msui_per_sui > 0, E_MINT_TOO_SMALL);

    let minted_base_units = calculate_mint_base_units(payment_mist, rate_msui_per_sui);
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

    (coin::mint(&mut state.treasury_cap, minted_base_units, ctx), minted_base_units)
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

fun calculate_sft_reward_base_units(state: &ReserveState): u64 {
    let reward_equivalent = (state.sft_reward_sui_equivalent_mist as u128);
    let rate = (state.sft_reward_rate_msui_per_sui as u128);
    assert!(reward_equivalent <= U128_MAX / rate, E_SFT_REWARD_OVERFLOW);
    let reward_times_rate = reward_equivalent * rate;
    assert!(
        reward_times_rate <= U128_MAX / MSUI_BASE_UNITS_PER_MSUI,
        E_SFT_REWARD_OVERFLOW,
    );
    let numerator = reward_times_rate * MSUI_BASE_UNITS_PER_MSUI;
    let reward_base_units = numerator / MIST_PER_SUI;
    assert!(reward_base_units <= U64_MAX, E_SFT_REWARD_OVERFLOW);
    (reward_base_units as u64)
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

public fun error_wrong_mint_phase(): u64 {
    E_WRONG_MINT_PHASE
}

public fun error_window_cap_exceeded(): u64 {
    E_WINDOW_CAP_EXCEEDED
}

public fun error_sft_reward_disabled(): u64 {
    E_SFT_REWARD_DISABLED
}

public fun error_sft_reward_pool_exhausted(): u64 {
    E_SFT_REWARD_POOL_EXHAUSTED
}

public fun error_sft_reward_overflow(): u64 {
    E_SFT_REWARD_OVERFLOW
}

public fun error_sft_reward_invalid_funding_amount(): u64 {
    E_SFT_REWARD_INVALID_FUNDING_AMOUNT
}

public fun error_voter_pass_wrong_owner(): u64 {
    E_VOTER_PASS_WRONG_OWNER
}

public fun error_voter_pass_cap_exceeded(): u64 {
    E_VOTER_PASS_CAP_EXCEEDED
}

public fun phase_closed(): u8 {
    PHASE_CLOSED
}

public fun phase_voter_priority(): u8 {
    PHASE_VOTER_PRIORITY
}

public fun phase_public(): u8 {
    PHASE_PUBLIC
}

public fun mist_per_sui(): u128 {
    MIST_PER_SUI
}

public fun msui_base_units_per_msui(): u128 {
    MSUI_BASE_UNITS_PER_MSUI
}

public fun default_voter_pass_cap_mist(): u64 {
    DEFAULT_VOTER_PASS_CAP_MIST
}

public fun voter_mint_pass_owner(pass: &VoterMintPass): address {
    pass.owner
}

public fun voter_mint_pass_cap_mist(pass: &VoterMintPass): u64 {
    pass.cap_mist
}

public fun voter_mint_pass_used_mist(pass: &VoterMintPass): u64 {
    pass.used_mist
}

public fun mint_rate_msui_per_sui(state: &ReserveState): u64 {
    state.mint_rate_msui_per_sui
}

public fun mint_phase(state: &ReserveState): u8 {
    state.mint_phase
}

public fun active_window_rate_msui_per_sui(state: &ReserveState): u64 {
    state.active_window_rate_msui_per_sui
}

public fun active_window_cap_mist(state: &ReserveState): u64 {
    state.active_window_cap_mist
}

public fun active_window_minted_mist(state: &ReserveState): u64 {
    state.active_window_minted_mist
}

public fun sft_reward_enabled(state: &ReserveState): bool {
    state.sft_reward_enabled
}

public fun sft_reward_sui_equivalent_mist(state: &ReserveState): u64 {
    state.sft_reward_sui_equivalent_mist
}

public fun sft_reward_rate_msui_per_sui(state: &ReserveState): u64 {
    state.sft_reward_rate_msui_per_sui
}

public fun sft_reward_sponsored_mist(state: &ReserveState): u64 {
    state.sft_reward_sponsored_mist
}

public fun sft_reward_claimed_count(state: &ReserveState): u64 {
    state.sft_reward_claimed_count
}

public fun sft_reward_max_claim_count(state: &ReserveState): u64 {
    state.sft_reward_max_claim_count
}

public fun sft_reward_remaining_claim_count(state: &ReserveState): u64 {
    if (state.sft_reward_claimed_count >= state.sft_reward_max_claim_count) {
        0
    } else {
        state.sft_reward_max_claim_count - state.sft_reward_claimed_count
    }
}

public fun sft_reward_minted_base_units(state: &ReserveState): u64 {
    state.sft_reward_minted_base_units
}

public fun sft_reward_base_units(state: &ReserveState): u64 {
    calculate_sft_reward_base_units(state)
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
