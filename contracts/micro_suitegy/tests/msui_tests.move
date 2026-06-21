#[test_only]
module micro_suitegy::msui_tests;

use micro_suitegy::msui::{Self, AdminCap, MSUI, ReserveState, TreasuryVault};
use sui::coin::{Self, Coin};
use sui::event;
use sui::sui::SUI;
use sui::test_scenario as ts;

const ADMIN: address = @0xA11CE;
const USER: address = @0xB0B;
const DISABLED: u8 = 0;
const GOVERNANCE_MODE_SIGNAL_ONLY: u8 = 0;
const DEFAULT_MINT_RATE_MSUI_PER_SUI: u64 = 1_000;
const UPDATED_MINT_RATE_MSUI_PER_SUI: u64 = 2_000;
const DEFAULT_MIN_MINT_MIST: u64 = 100_000_000;
const DEFAULT_MAX_SUPPLY_BASE_UNITS: u64 = 1_000_000_000_000_000_000;
const ONE_SUI_MIST: u64 = 1_000_000_000;
const SIX_TENTHS_SUI_MIST: u64 = 600_000_000;
const HALF_SUI_MIST: u64 = 500_000_000;
const TWO_SUI_MIST: u64 = 2_000_000_000;
const ONE_SUI_MSUI_BASE_UNITS: u64 = 1_000_000_000_000;
const MAX_SUPPLY_FILL_RATE_MSUI_PER_SUI: u64 = 1_000_000_000;
const E_TEST_UNEXPECTED_SUCCESS: u64 = 99;

fun open_public_window(
    cap: &AdminCap,
    reserve: &mut ReserveState,
    rate_msui_per_sui: u64,
    cap_mist: u64,
) {
    msui::set_mint_enabled(cap, reserve, true);
    msui::set_mint_window(cap, reserve, msui::phase_public(), rate_msui_per_sui, cap_mist)
}

#[test]
fun init_creates_reserve_and_treasury_with_default_values() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let reserve: ReserveState = scenario.take_shared();
    let treasury: TreasuryVault = scenario.take_shared();

    assert!(!msui::mint_enabled(&reserve), 0);
    assert!(msui::mint_rate_msui_per_sui(&reserve) == DEFAULT_MINT_RATE_MSUI_PER_SUI, 1);
    assert!(msui::mint_phase(&reserve) == msui::phase_closed(), 2);
    assert!(
        msui::active_window_rate_msui_per_sui(&reserve) == DEFAULT_MINT_RATE_MSUI_PER_SUI,
        3,
    );
    assert!(msui::active_window_cap_mist(&reserve) == 0, 4);
    assert!(msui::active_window_minted_mist(&reserve) == 0, 5);
    assert!(msui::min_mint_mist(&reserve) == DEFAULT_MIN_MINT_MIST, 6);
    assert!(msui::max_supply_base_units(&reserve) == DEFAULT_MAX_SUPPLY_BASE_UNITS, 7);
    assert!(msui::total_minted_base_units(&reserve) == 0, 8);
    assert!(msui::total_burned_for_signal_base_units(&reserve) == 0, 9);
    assert!(msui::redeem_status(&reserve) == DISABLED, 10);
    assert!(msui::risk_sleeve_status(&reserve) == DISABLED, 11);
    assert!(msui::governance_mode(&reserve) == GOVERNANCE_MODE_SIGNAL_ONLY, 12);
    assert!(msui::treasury_balance_mist(&treasury) == 0, 13);
    assert!(msui::treasury_total_sui_received_mist(&treasury) == 0, 14);
    assert!(msui::treasury_total_sui_withdrawn_mist(&treasury) == 0, 15);
    assert!(msui::treasury_reserved_sui_mist(&treasury) == 0, 16);
    assert!(msui::treasury_deployed_sui_mist(&treasury) == 0, 17);

    ts::return_shared(reserve);
    ts::return_shared(treasury);
    scenario.end();
}

#[test]
fun admin_can_enable_mint() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();

    msui::set_mint_enabled(&cap, &mut reserve, true);
    assert!(msui::mint_enabled(&reserve), 0);

    scenario.return_to_sender(cap);
    ts::return_shared(reserve);
    let treasury: TreasuryVault = scenario.take_shared();
    ts::return_shared(treasury);
    scenario.end();
}

#[test]
#[expected_failure(abort_code = msui::E_MINT_PAUSED)]
fun mint_fails_when_mint_is_disabled() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    let payment = coin::mint_for_testing<SUI>(ONE_SUI_MIST, scenario.ctx());

    msui::mint(&mut reserve, &mut treasury, payment, scenario.ctx());

    abort E_TEST_UNEXPECTED_SUCCESS
}

#[test]
#[expected_failure(abort_code = msui::E_WRONG_MINT_PHASE)]
fun public_mint_aborts_when_phase_closed() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    msui::set_mint_enabled(&cap, &mut reserve, true);
    let payment = coin::mint_for_testing<SUI>(ONE_SUI_MIST, scenario.ctx());

    msui::mint(&mut reserve, &mut treasury, payment, scenario.ctx());

    abort E_TEST_UNEXPECTED_SUCCESS
}

#[test]
#[expected_failure(abort_code = msui::E_WINDOW_CAP_EXCEEDED)]
fun public_mint_aborts_when_active_window_cap_exceeded() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    open_public_window(&cap, &mut reserve, DEFAULT_MINT_RATE_MSUI_PER_SUI, ONE_SUI_MIST);
    let first_payment = coin::mint_for_testing<SUI>(SIX_TENTHS_SUI_MIST, scenario.ctx());
    msui::mint(&mut reserve, &mut treasury, first_payment, scenario.ctx());
    assert!(msui::active_window_minted_mist(&reserve) == SIX_TENTHS_SUI_MIST, 0);
    ts::return_shared(reserve);
    ts::return_shared(treasury);
    scenario.return_to_sender(cap);

    scenario.next_tx(ADMIN);
    let minted: Coin<MSUI> = scenario.take_from_sender();
    scenario.return_to_sender(minted);
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    let second_payment = coin::mint_for_testing<SUI>(HALF_SUI_MIST, scenario.ctx());

    msui::mint(&mut reserve, &mut treasury, second_payment, scenario.ctx());

    abort E_TEST_UNEXPECTED_SUCCESS
}

#[test]
fun admin_seed_mint_works_while_phase_closed_and_sends_msui_to_recipient() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    let payment = coin::mint_for_testing<SUI>(ONE_SUI_MIST, scenario.ctx());

    msui::admin_seed_mint(&cap, &mut reserve, &mut treasury, payment, USER, scenario.ctx());

    assert!(msui::mint_phase(&reserve) == msui::phase_closed(), 0);
    assert!(msui::treasury_balance_mist(&treasury) == ONE_SUI_MIST, 1);
    assert!(msui::treasury_total_sui_received_mist(&treasury) == ONE_SUI_MIST, 2);
    assert!(msui::total_minted_base_units(&reserve) == ONE_SUI_MSUI_BASE_UNITS, 3);
    assert!(msui::active_window_minted_mist(&reserve) == 0, 4);
    assert!(event::num_events() == 1, 5);
    let seed_event = event::events_by_type<msui::FounderSeedMintEvent>()[0];
    assert!(msui::founder_seed_mint_event_admin(&seed_event) == ADMIN, 6);
    assert!(msui::founder_seed_mint_event_recipient(&seed_event) == USER, 7);
    assert!(msui::founder_seed_mint_event_sui_received_mist(&seed_event) == ONE_SUI_MIST, 8);
    assert!(
        msui::founder_seed_mint_event_msui_minted_base_units(&seed_event) ==
            ONE_SUI_MSUI_BASE_UNITS,
        9,
    );

    ts::return_shared(reserve);
    ts::return_shared(treasury);
    scenario.return_to_sender(cap);

    scenario.next_tx(USER);
    let minted: Coin<MSUI> = scenario.take_from_sender();
    assert!(coin::value(&minted) == ONE_SUI_MSUI_BASE_UNITS, 10);
    scenario.return_to_sender(minted);

    scenario.end();
}

#[test]
#[expected_failure(abort_code = msui::E_MINT_TOO_SMALL)]
fun admin_seed_mint_below_minimum_aborts() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    let payment = coin::mint_for_testing<SUI>(DEFAULT_MIN_MINT_MIST - 1, scenario.ctx());

    msui::admin_seed_mint(&cap, &mut reserve, &mut treasury, payment, USER, scenario.ctx());

    abort E_TEST_UNEXPECTED_SUCCESS
}

#[test]
#[expected_failure(abort_code = msui::E_MAX_SUPPLY_EXCEEDED)]
fun admin_seed_mint_beyond_max_supply_aborts() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    msui::set_mint_window(
        &cap,
        &mut reserve,
        msui::phase_closed(),
        MAX_SUPPLY_FILL_RATE_MSUI_PER_SUI,
        0,
    );
    let first_payment = coin::mint_for_testing<SUI>(ONE_SUI_MIST, scenario.ctx());
    msui::admin_seed_mint(
        &cap,
        &mut reserve,
        &mut treasury,
        first_payment,
        ADMIN,
        scenario.ctx(),
    );
    ts::return_shared(reserve);
    ts::return_shared(treasury);
    scenario.return_to_sender(cap);

    scenario.next_tx(ADMIN);
    let minted: Coin<MSUI> = scenario.take_from_sender();
    scenario.return_to_sender(minted);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    let second_payment = coin::mint_for_testing<SUI>(ONE_SUI_MIST, scenario.ctx());

    msui::admin_seed_mint(
        &cap,
        &mut reserve,
        &mut treasury,
        second_payment,
        USER,
        scenario.ctx(),
    );

    abort E_TEST_UNEXPECTED_SUCCESS
}

#[test]
#[expected_failure]
fun user_wallet_cannot_take_admin_cap_for_seed_mint() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(USER);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    let payment = coin::mint_for_testing<SUI>(ONE_SUI_MIST, scenario.ctx());

    msui::admin_seed_mint(&cap, &mut reserve, &mut treasury, payment, USER, scenario.ctx());

    abort E_TEST_UNEXPECTED_SUCCESS
}

#[test]
#[expected_failure(abort_code = msui::E_WRONG_MINT_PHASE)]
fun set_mint_window_rejects_invalid_phase() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let invalid_phase = msui::phase_public() + 1;

    msui::set_mint_window(
        &cap,
        &mut reserve,
        invalid_phase,
        DEFAULT_MINT_RATE_MSUI_PER_SUI,
        ONE_SUI_MIST,
    );

    abort E_TEST_UNEXPECTED_SUCCESS
}

#[test]
#[expected_failure(abort_code = msui::E_MINT_TOO_SMALL)]
fun set_mint_window_rejects_zero_rate() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();

    msui::set_mint_window(&cap, &mut reserve, msui::phase_public(), 0, ONE_SUI_MIST);

    abort E_TEST_UNEXPECTED_SUCCESS
}

#[test]
fun set_mint_window_resets_active_window_minted_mist() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    open_public_window(&cap, &mut reserve, DEFAULT_MINT_RATE_MSUI_PER_SUI, TWO_SUI_MIST);
    let payment = coin::mint_for_testing<SUI>(HALF_SUI_MIST, scenario.ctx());
    msui::mint(&mut reserve, &mut treasury, payment, scenario.ctx());
    assert!(msui::active_window_minted_mist(&reserve) == HALF_SUI_MIST, 0);

    msui::set_mint_window(
        &cap,
        &mut reserve,
        msui::phase_public(),
        UPDATED_MINT_RATE_MSUI_PER_SUI,
        ONE_SUI_MIST,
    );

    assert!(msui::active_window_minted_mist(&reserve) == 0, 1);
    assert!(msui::active_window_rate_msui_per_sui(&reserve) == UPDATED_MINT_RATE_MSUI_PER_SUI, 2);
    assert!(msui::active_window_cap_mist(&reserve) == ONE_SUI_MIST, 3);
    assert!(msui::mint_rate_msui_per_sui(&reserve) == DEFAULT_MINT_RATE_MSUI_PER_SUI, 4);

    ts::return_shared(reserve);
    ts::return_shared(treasury);
    scenario.return_to_sender(cap);

    scenario.next_tx(ADMIN);
    let minted: Coin<MSUI> = scenario.take_from_sender();
    scenario.return_to_sender(minted);

    scenario.end();
}

#[test]
fun set_mint_rate_does_not_change_active_window_terms() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let treasury: TreasuryVault = scenario.take_shared();
    open_public_window(&cap, &mut reserve, DEFAULT_MINT_RATE_MSUI_PER_SUI, ONE_SUI_MIST);

    msui::set_mint_rate(&cap, &mut reserve, UPDATED_MINT_RATE_MSUI_PER_SUI);

    assert!(msui::mint_rate_msui_per_sui(&reserve) == UPDATED_MINT_RATE_MSUI_PER_SUI, 0);
    assert!(msui::active_window_rate_msui_per_sui(&reserve) == DEFAULT_MINT_RATE_MSUI_PER_SUI, 1);
    assert!(msui::active_window_cap_mist(&reserve) == ONE_SUI_MIST, 2);
    assert!(msui::active_window_minted_mist(&reserve) == 0, 3);

    scenario.return_to_sender(cap);
    ts::return_shared(reserve);
    ts::return_shared(treasury);
    scenario.end();
}

#[test]
#[expected_failure(abort_code = msui::E_MINT_TOO_SMALL)]
fun mint_below_minimum_aborts() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    open_public_window(&cap, &mut reserve, DEFAULT_MINT_RATE_MSUI_PER_SUI, ONE_SUI_MIST);
    let payment = coin::mint_for_testing<SUI>(DEFAULT_MIN_MINT_MIST - 1, scenario.ctx());

    msui::mint(&mut reserve, &mut treasury, payment, scenario.ctx());

    abort
}

#[test]
fun minting_one_sui_mints_msui_and_updates_reserve_accounting() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    open_public_window(&cap, &mut reserve, DEFAULT_MINT_RATE_MSUI_PER_SUI, ONE_SUI_MIST);
    let payment = coin::mint_for_testing<SUI>(ONE_SUI_MIST, scenario.ctx());

    msui::mint(&mut reserve, &mut treasury, payment, scenario.ctx());

    assert!(msui::treasury_balance_mist(&treasury) == ONE_SUI_MIST, 0);
    assert!(msui::total_minted_base_units(&reserve) == ONE_SUI_MSUI_BASE_UNITS, 1);
    assert!(msui::treasury_total_sui_received_mist(&treasury) == ONE_SUI_MIST, 2);
    assert!(msui::treasury_total_sui_withdrawn_mist(&treasury) == 0, 3);

    ts::return_shared(reserve);
    ts::return_shared(treasury);
    scenario.return_to_sender(cap);

    scenario.next_tx(ADMIN);
    let minted: Coin<MSUI> = scenario.take_from_sender();
    assert!(coin::value(&minted) == ONE_SUI_MSUI_BASE_UNITS, 4);
    scenario.return_to_sender(minted);

    scenario.end();
}

#[test]
fun non_admin_minter_receives_minted_msui() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let treasury: TreasuryVault = scenario.take_shared();
    open_public_window(&cap, &mut reserve, DEFAULT_MINT_RATE_MSUI_PER_SUI, ONE_SUI_MIST);
    scenario.return_to_sender(cap);
    ts::return_shared(reserve);
    ts::return_shared(treasury);

    scenario.next_tx(USER);
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    let payment = coin::mint_for_testing<SUI>(ONE_SUI_MIST, scenario.ctx());
    msui::mint(&mut reserve, &mut treasury, payment, scenario.ctx());
    ts::return_shared(reserve);
    ts::return_shared(treasury);

    scenario.next_tx(USER);
    let minted: Coin<MSUI> = scenario.take_from_sender();
    assert!(coin::value(&minted) == ONE_SUI_MSUI_BASE_UNITS, 0);
    scenario.return_to_sender(minted);

    scenario.end();
}

#[test]
#[expected_failure(abort_code = msui::E_MAX_SUPPLY_EXCEEDED)]
fun mint_beyond_max_supply_aborts() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    open_public_window(&cap, &mut reserve, MAX_SUPPLY_FILL_RATE_MSUI_PER_SUI, TWO_SUI_MIST);
    let first_payment = coin::mint_for_testing<SUI>(ONE_SUI_MIST, scenario.ctx());
    msui::mint(&mut reserve, &mut treasury, first_payment, scenario.ctx());
    ts::return_shared(reserve);
    ts::return_shared(treasury);
    scenario.return_to_sender(cap);

    scenario.next_tx(ADMIN);
    let minted: Coin<MSUI> = scenario.take_from_sender();
    scenario.return_to_sender(minted);
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    let second_payment = coin::mint_for_testing<SUI>(ONE_SUI_MIST, scenario.ctx());

    msui::mint(&mut reserve, &mut treasury, second_payment, scenario.ctx());

    abort
}
