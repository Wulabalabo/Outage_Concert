#[test_only]
module micro_suitegy::msui_tests;

use micro_suitegy::msui::{Self, AdminCap, MSUI, ReserveState, TreasuryVault, VoterMintPass};
use outage_chronicles::outage_chronicles::{
    Self as outage,
    AdminCap as OutageAdminCap,
    BurnPermit,
    MintConfig,
    OutageSft,
};
use sui::coin::{Self, Coin};
use sui::event;
use sui::sui::SUI;
use sui::test_scenario as ts;

const ADMIN: address = @0xA11CE;
const USER: address = @0xB0B;
const VOTER: address = @0xC0DE;
const OTHER_USER: address = @0xD00D;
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
const TWENTY_SUI_MIST: u64 = 20_000_000_000;
const SIXTY_SUI_MIST: u64 = 60_000_000_000;
const FIFTY_SUI_MIST: u64 = 50_000_000_000;
const VOTER_PASS_CAP_MIST: u64 = 100_000_000_000;
const VOTER_WINDOW_CAP_MIST: u64 = 150_000_000_000;
const ONE_SUI_MSUI_BASE_UNITS: u64 = 1_000_000_000_000;
const TWENTY_SUI_MSUI_BASE_UNITS: u64 = 20_000_000_000_000;
const SFT_REWARD_SUI_EQUIVALENT_MIST: u64 = 100_000_000;
const SFT_REWARD_MAX_CLAIMS_FOR_50_SUI: u64 = 500;
const ONE_SFT_REWARD_MSUI_BASE_UNITS: u64 = 100_000_000_000;
const MAX_SUPPLY_FILL_RATE_MSUI_PER_SUI: u64 = 1_000_000_000;
const EXPECTED_WINDOW_CAP_EXCEEDED_ERROR: u64 = 5;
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

fun open_voter_window(
    cap: &AdminCap,
    reserve: &mut ReserveState,
    rate_msui_per_sui: u64,
    cap_mist: u64,
) {
    msui::set_mint_enabled(cap, reserve, true);
    msui::set_mint_window(
        cap,
        reserve,
        msui::phase_voter_priority(),
        rate_msui_per_sui,
        cap_mist,
    )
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
    assert!(!msui::sft_reward_enabled(&reserve), 18);
    assert!(msui::sft_reward_sui_equivalent_mist(&reserve) == SFT_REWARD_SUI_EQUIVALENT_MIST, 19);
    assert!(
        msui::sft_reward_rate_msui_per_sui(&reserve) == DEFAULT_MINT_RATE_MSUI_PER_SUI,
        20,
    );
    assert!(msui::sft_reward_sponsored_mist(&reserve) == 0, 21);
    assert!(msui::sft_reward_claimed_count(&reserve) == 0, 22);
    assert!(msui::sft_reward_max_claim_count(&reserve) == 0, 23);
    assert!(msui::sft_reward_remaining_claim_count(&reserve) == 0, 24);
    assert!(msui::sft_reward_minted_base_units(&reserve) == 0, 25);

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

    msui::admin_seed_mint(
        &cap,
        &mut reserve,
        &mut treasury,
        payment,
        DEFAULT_MINT_RATE_MSUI_PER_SUI,
        USER,
        scenario.ctx(),
    );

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
    assert!(
        msui::founder_seed_mint_event_rate_msui_per_sui(&seed_event) ==
            DEFAULT_MINT_RATE_MSUI_PER_SUI,
        10,
    );

    ts::return_shared(reserve);
    ts::return_shared(treasury);
    scenario.return_to_sender(cap);

    scenario.next_tx(USER);
    let minted: Coin<MSUI> = scenario.take_from_sender();
    assert!(coin::value(&minted) == ONE_SUI_MSUI_BASE_UNITS, 11);
    scenario.return_to_sender(minted);

    scenario.end();
}

#[test]
fun admin_seed_mint_uses_explicit_seed_rate_after_window_rate_changes() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    msui::set_mint_window(
        &cap,
        &mut reserve,
        msui::phase_public(),
        UPDATED_MINT_RATE_MSUI_PER_SUI,
        TWO_SUI_MIST,
    );
    let payment = coin::mint_for_testing<SUI>(ONE_SUI_MIST, scenario.ctx());

    msui::admin_seed_mint(
        &cap,
        &mut reserve,
        &mut treasury,
        payment,
        DEFAULT_MINT_RATE_MSUI_PER_SUI,
        USER,
        scenario.ctx(),
    );

    assert!(msui::active_window_rate_msui_per_sui(&reserve) == UPDATED_MINT_RATE_MSUI_PER_SUI, 0);
    assert!(msui::active_window_minted_mist(&reserve) == 0, 1);
    assert!(msui::total_minted_base_units(&reserve) == ONE_SUI_MSUI_BASE_UNITS, 2);
    let seed_event = event::events_by_type<msui::FounderSeedMintEvent>()[0];
    assert!(
        msui::founder_seed_mint_event_rate_msui_per_sui(&seed_event) ==
            DEFAULT_MINT_RATE_MSUI_PER_SUI,
        3,
    );
    assert!(
        msui::founder_seed_mint_event_msui_minted_base_units(&seed_event) ==
            ONE_SUI_MSUI_BASE_UNITS,
        4,
    );

    ts::return_shared(reserve);
    ts::return_shared(treasury);
    scenario.return_to_sender(cap);

    scenario.next_tx(USER);
    let minted: Coin<MSUI> = scenario.take_from_sender();
    assert!(coin::value(&minted) == ONE_SUI_MSUI_BASE_UNITS, 5);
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

    msui::admin_seed_mint(
        &cap,
        &mut reserve,
        &mut treasury,
        payment,
        DEFAULT_MINT_RATE_MSUI_PER_SUI,
        USER,
        scenario.ctx(),
    );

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
        MAX_SUPPLY_FILL_RATE_MSUI_PER_SUI,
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
        MAX_SUPPLY_FILL_RATE_MSUI_PER_SUI,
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

    msui::admin_seed_mint(
        &cap,
        &mut reserve,
        &mut treasury,
        payment,
        DEFAULT_MINT_RATE_MSUI_PER_SUI,
        USER,
        scenario.ctx(),
    );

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
fun admin_funds_sft_reward_pool_without_minting_sponsor_msui() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    let payment = coin::mint_for_testing<SUI>(FIFTY_SUI_MIST, scenario.ctx());

    msui::fund_sft_reward_pool(&cap, &mut reserve, &mut treasury, payment);

    assert!(msui::treasury_balance_mist(&treasury) == FIFTY_SUI_MIST, 0);
    assert!(msui::treasury_total_sui_received_mist(&treasury) == FIFTY_SUI_MIST, 1);
    assert!(msui::sft_reward_sponsored_mist(&reserve) == FIFTY_SUI_MIST, 2);
    assert!(
        msui::sft_reward_max_claim_count(&reserve) == SFT_REWARD_MAX_CLAIMS_FOR_50_SUI,
        3,
    );
    assert!(
        msui::sft_reward_remaining_claim_count(&reserve) == SFT_REWARD_MAX_CLAIMS_FOR_50_SUI,
        4,
    );
    assert!(msui::sft_reward_claimed_count(&reserve) == 0, 5);
    assert!(msui::sft_reward_minted_base_units(&reserve) == 0, 6);
    assert!(msui::total_minted_base_units(&reserve) == 0, 7);
    assert!(!scenario.has_most_recent_for_sender<Coin<MSUI>>(), 8);

    ts::return_shared(reserve);
    ts::return_shared(treasury);
    scenario.return_to_sender(cap);
    scenario.end();
}

#[test]
#[expected_failure(abort_code = msui::E_SFT_REWARD_INVALID_FUNDING_AMOUNT)]
fun fund_sft_reward_pool_rejects_non_multiple_sponsor_deposit() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    let payment = coin::mint_for_testing<SUI>(FIFTY_SUI_MIST + 1, scenario.ctx());

    msui::fund_sft_reward_pool(&cap, &mut reserve, &mut treasury, payment);

    abort E_TEST_UNEXPECTED_SUCCESS
}

#[test]
fun burn_sft_for_msui_mints_locked_reward_and_updates_capacity() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());
    outage::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let msui_cap: AdminCap = scenario.take_from_sender();
    let outage_cap: OutageAdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    let mut config: MintConfig = scenario.take_shared();
    outage::set_mint_enabled(&outage_cap, &mut config, true);
    let payment = coin::mint_for_testing<SUI>(FIFTY_SUI_MIST, scenario.ctx());
    msui::fund_sft_reward_pool(&msui_cap, &mut reserve, &mut treasury, payment);
    msui::set_sft_reward_enabled(&msui_cap, &mut reserve, true);
    scenario.return_to_sender(msui_cap);
    scenario.return_to_sender(outage_cap);
    ts::return_shared(reserve);
    ts::return_shared(treasury);
    ts::return_shared(config);

    scenario.next_tx(USER);
    let mut config: MintConfig = scenario.take_shared();
    outage::mint(&mut config, b"reward.png".to_string(), scenario.ctx());
    ts::return_shared(config);

    scenario.next_tx(USER);
    let sft: OutageSft = scenario.take_from_sender();
    let sft_id = object::id(&sft);
    scenario.return_to_sender(sft);

    scenario.next_tx(ADMIN);
    let outage_cap: OutageAdminCap = scenario.take_from_sender();
    outage::authorize_burn(&outage_cap, sft_id, USER, scenario.ctx());
    scenario.return_to_sender(outage_cap);

    scenario.next_tx(USER);
    let mut reserve: ReserveState = scenario.take_shared();
    let sft: OutageSft = scenario.take_from_sender();
    let permit: BurnPermit = scenario.take_from_sender();

    msui::burn_sft_for_msui(&mut reserve, sft, permit, scenario.ctx());

    assert!(msui::sft_reward_claimed_count(&reserve) == 1, 0);
    assert!(
        msui::sft_reward_max_claim_count(&reserve) == SFT_REWARD_MAX_CLAIMS_FOR_50_SUI,
        1,
    );
    assert!(msui::sft_reward_remaining_claim_count(&reserve) == 499, 2);
    assert!(msui::sft_reward_minted_base_units(&reserve) == ONE_SFT_REWARD_MSUI_BASE_UNITS, 3);
    assert!(msui::total_minted_base_units(&reserve) == ONE_SFT_REWARD_MSUI_BASE_UNITS, 4);
    assert!(!scenario.has_most_recent_for_sender<OutageSft>(), 5);
    assert!(!scenario.has_most_recent_for_sender<BurnPermit>(), 6);
    assert!(event::num_events() == 1, 7);
    let claim_event = event::events_by_type<msui::SftRewardClaimEvent>()[0];
    assert!(msui::sft_reward_claim_event_claimant(&claim_event) == USER, 8);
    assert!(
        msui::sft_reward_claim_event_reward_base_units(&claim_event) ==
            ONE_SFT_REWARD_MSUI_BASE_UNITS,
        9,
    );
    assert!(msui::sft_reward_claim_event_claimed_count(&claim_event) == 1, 10);
    assert!(
        msui::sft_reward_claim_event_max_claim_count(&claim_event) ==
            SFT_REWARD_MAX_CLAIMS_FOR_50_SUI,
        11,
    );
    assert!(msui::sft_reward_claim_event_burned_sft_id(&claim_event) == sft_id, 12);
    ts::return_shared(reserve);

    scenario.next_tx(USER);
    let reward: Coin<MSUI> = scenario.take_from_sender();
    assert!(coin::value(&reward) == ONE_SFT_REWARD_MSUI_BASE_UNITS, 13);
    scenario.return_to_sender(reward);

    scenario.end();
}

#[test]
#[expected_failure(abort_code = outage::EWrongBurnPermitSft)]
fun burn_sft_for_msui_rejects_permit_for_different_sft() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());
    outage::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let msui_cap: AdminCap = scenario.take_from_sender();
    let outage_cap: OutageAdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    let mut config: MintConfig = scenario.take_shared();
    outage::set_mint_enabled(&outage_cap, &mut config, true);
    let payment = coin::mint_for_testing<SUI>(FIFTY_SUI_MIST, scenario.ctx());
    msui::fund_sft_reward_pool(&msui_cap, &mut reserve, &mut treasury, payment);
    msui::set_sft_reward_enabled(&msui_cap, &mut reserve, true);
    scenario.return_to_sender(msui_cap);
    scenario.return_to_sender(outage_cap);
    ts::return_shared(reserve);
    ts::return_shared(treasury);
    ts::return_shared(config);

    scenario.next_tx(USER);
    let mut config: MintConfig = scenario.take_shared();
    outage::mint(&mut config, b"first.png".to_string(), scenario.ctx());
    outage::mint(&mut config, b"second.png".to_string(), scenario.ctx());
    ts::return_shared(config);

    scenario.next_tx(USER);
    let second_sft: OutageSft = scenario.take_from_sender();
    let first_sft: OutageSft = scenario.take_from_sender();
    let first_sft_id = object::id(&first_sft);
    scenario.return_to_sender(first_sft);
    scenario.return_to_sender(second_sft);

    scenario.next_tx(ADMIN);
    let outage_cap: OutageAdminCap = scenario.take_from_sender();
    outage::authorize_burn(&outage_cap, first_sft_id, USER, scenario.ctx());
    scenario.return_to_sender(outage_cap);

    scenario.next_tx(USER);
    let mut reserve: ReserveState = scenario.take_shared();
    let second_sft: OutageSft = scenario.take_from_sender();
    let permit: BurnPermit = scenario.take_from_sender();

    msui::burn_sft_for_msui(&mut reserve, second_sft, permit, scenario.ctx());

    abort E_TEST_UNEXPECTED_SUCCESS
}

#[test]
#[expected_failure(abort_code = outage::EWrongBurnPermitOwner)]
fun burn_sft_for_msui_rejects_sender_that_is_not_permit_owner() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());
    outage::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let msui_cap: AdminCap = scenario.take_from_sender();
    let outage_cap: OutageAdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    let mut config: MintConfig = scenario.take_shared();
    outage::set_mint_enabled(&outage_cap, &mut config, true);
    let payment = coin::mint_for_testing<SUI>(FIFTY_SUI_MIST, scenario.ctx());
    msui::fund_sft_reward_pool(&msui_cap, &mut reserve, &mut treasury, payment);
    msui::set_sft_reward_enabled(&msui_cap, &mut reserve, true);
    scenario.return_to_sender(msui_cap);
    scenario.return_to_sender(outage_cap);
    ts::return_shared(reserve);
    ts::return_shared(treasury);
    ts::return_shared(config);

    scenario.next_tx(USER);
    let mut config: MintConfig = scenario.take_shared();
    outage::mint(&mut config, b"wrong-owner.png".to_string(), scenario.ctx());
    ts::return_shared(config);

    scenario.next_tx(USER);
    let sft: OutageSft = scenario.take_from_sender();
    let sft_id = object::id(&sft);
    scenario.return_to_sender(sft);

    scenario.next_tx(ADMIN);
    let outage_cap: OutageAdminCap = scenario.take_from_sender();
    outage::authorize_burn(&outage_cap, sft_id, USER, scenario.ctx());
    scenario.return_to_sender(outage_cap);

    scenario.next_tx(OTHER_USER);
    let mut reserve: ReserveState = scenario.take_shared();
    let sft: OutageSft = ts::take_from_address(&scenario, USER);
    let permit: BurnPermit = ts::take_from_address(&scenario, USER);

    msui::burn_sft_for_msui(&mut reserve, sft, permit, scenario.ctx());

    abort E_TEST_UNEXPECTED_SUCCESS
}

#[test]
#[expected_failure(abort_code = msui::E_SFT_REWARD_DISABLED)]
fun burn_sft_for_msui_aborts_when_reward_disabled() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());
    outage::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let msui_cap: AdminCap = scenario.take_from_sender();
    let outage_cap: OutageAdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    let mut config: MintConfig = scenario.take_shared();
    outage::set_mint_enabled(&outage_cap, &mut config, true);
    let payment = coin::mint_for_testing<SUI>(FIFTY_SUI_MIST, scenario.ctx());
    msui::fund_sft_reward_pool(&msui_cap, &mut reserve, &mut treasury, payment);
    scenario.return_to_sender(msui_cap);
    scenario.return_to_sender(outage_cap);
    ts::return_shared(reserve);
    ts::return_shared(treasury);
    ts::return_shared(config);

    scenario.next_tx(USER);
    let mut config: MintConfig = scenario.take_shared();
    outage::mint(&mut config, b"disabled.png".to_string(), scenario.ctx());
    ts::return_shared(config);

    scenario.next_tx(USER);
    let sft: OutageSft = scenario.take_from_sender();
    let sft_id = object::id(&sft);
    scenario.return_to_sender(sft);

    scenario.next_tx(ADMIN);
    let outage_cap: OutageAdminCap = scenario.take_from_sender();
    outage::authorize_burn(&outage_cap, sft_id, USER, scenario.ctx());
    scenario.return_to_sender(outage_cap);

    scenario.next_tx(USER);
    let mut reserve: ReserveState = scenario.take_shared();
    let sft: OutageSft = scenario.take_from_sender();
    let permit: BurnPermit = scenario.take_from_sender();

    msui::burn_sft_for_msui(&mut reserve, sft, permit, scenario.ctx());

    abort E_TEST_UNEXPECTED_SUCCESS
}

#[test]
#[expected_failure(abort_code = msui::E_SFT_REWARD_POOL_EXHAUSTED)]
fun burn_sft_for_msui_aborts_when_pool_exhausted() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());
    outage::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let msui_cap: AdminCap = scenario.take_from_sender();
    let outage_cap: OutageAdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let mut config: MintConfig = scenario.take_shared();
    outage::set_mint_enabled(&outage_cap, &mut config, true);
    msui::set_sft_reward_enabled(&msui_cap, &mut reserve, true);
    scenario.return_to_sender(msui_cap);
    scenario.return_to_sender(outage_cap);
    ts::return_shared(reserve);
    ts::return_shared(config);
    let treasury: TreasuryVault = scenario.take_shared();
    ts::return_shared(treasury);

    scenario.next_tx(USER);
    let mut config: MintConfig = scenario.take_shared();
    outage::mint(&mut config, b"exhausted.png".to_string(), scenario.ctx());
    ts::return_shared(config);

    scenario.next_tx(USER);
    let sft: OutageSft = scenario.take_from_sender();
    let sft_id = object::id(&sft);
    scenario.return_to_sender(sft);

    scenario.next_tx(ADMIN);
    let outage_cap: OutageAdminCap = scenario.take_from_sender();
    outage::authorize_burn(&outage_cap, sft_id, USER, scenario.ctx());
    scenario.return_to_sender(outage_cap);

    scenario.next_tx(USER);
    let mut reserve: ReserveState = scenario.take_shared();
    let sft: OutageSft = scenario.take_from_sender();
    let permit: BurnPermit = scenario.take_from_sender();

    msui::burn_sft_for_msui(&mut reserve, sft, permit, scenario.ctx());

    abort E_TEST_UNEXPECTED_SUCCESS
}

#[test]
fun burn_sft_reward_amount_ignores_paid_mint_rate_changes() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());
    outage::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let msui_cap: AdminCap = scenario.take_from_sender();
    let outage_cap: OutageAdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    let mut config: MintConfig = scenario.take_shared();
    outage::set_mint_enabled(&outage_cap, &mut config, true);
    let payment = coin::mint_for_testing<SUI>(FIFTY_SUI_MIST, scenario.ctx());
    msui::fund_sft_reward_pool(&msui_cap, &mut reserve, &mut treasury, payment);
    msui::set_sft_reward_enabled(&msui_cap, &mut reserve, true);
    msui::set_mint_rate(&msui_cap, &mut reserve, UPDATED_MINT_RATE_MSUI_PER_SUI);
    msui::set_mint_window(
        &msui_cap,
        &mut reserve,
        msui::phase_public(),
        UPDATED_MINT_RATE_MSUI_PER_SUI,
        FIFTY_SUI_MIST,
    );
    scenario.return_to_sender(msui_cap);
    scenario.return_to_sender(outage_cap);
    ts::return_shared(reserve);
    ts::return_shared(treasury);
    ts::return_shared(config);

    scenario.next_tx(USER);
    let mut config: MintConfig = scenario.take_shared();
    outage::mint(&mut config, b"locked-rate.png".to_string(), scenario.ctx());
    ts::return_shared(config);

    scenario.next_tx(USER);
    let sft: OutageSft = scenario.take_from_sender();
    let sft_id = object::id(&sft);
    scenario.return_to_sender(sft);

    scenario.next_tx(ADMIN);
    let outage_cap: OutageAdminCap = scenario.take_from_sender();
    outage::authorize_burn(&outage_cap, sft_id, USER, scenario.ctx());
    scenario.return_to_sender(outage_cap);

    scenario.next_tx(USER);
    let mut reserve: ReserveState = scenario.take_shared();
    let sft: OutageSft = scenario.take_from_sender();
    let permit: BurnPermit = scenario.take_from_sender();

    msui::burn_sft_for_msui(&mut reserve, sft, permit, scenario.ctx());

    assert!(msui::mint_rate_msui_per_sui(&reserve) == UPDATED_MINT_RATE_MSUI_PER_SUI, 0);
    assert!(msui::active_window_rate_msui_per_sui(&reserve) == UPDATED_MINT_RATE_MSUI_PER_SUI, 1);
    assert!(msui::sft_reward_rate_msui_per_sui(&reserve) == DEFAULT_MINT_RATE_MSUI_PER_SUI, 2);
    assert!(msui::sft_reward_minted_base_units(&reserve) == ONE_SFT_REWARD_MSUI_BASE_UNITS, 3);
    ts::return_shared(reserve);

    scenario.next_tx(USER);
    let reward: Coin<MSUI> = scenario.take_from_sender();
    assert!(coin::value(&reward) == ONE_SFT_REWARD_MSUI_BASE_UNITS, 4);
    scenario.return_to_sender(reward);

    scenario.end();
}

#[test]
fun admin_creates_voter_pass_with_owner_and_cap() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();

    assert!(msui::default_voter_pass_cap_mist() == VOTER_PASS_CAP_MIST, 0);
    msui::create_voter_mint_pass(
        &cap,
        VOTER,
        msui::default_voter_pass_cap_mist(),
        scenario.ctx(),
    );

    scenario.return_to_sender(cap);

    scenario.next_tx(VOTER);
    let pass: VoterMintPass = scenario.take_from_sender();
    assert!(msui::voter_mint_pass_owner(&pass) == VOTER, 1);
    assert!(msui::voter_mint_pass_cap_mist(&pass) == VOTER_PASS_CAP_MIST, 2);
    assert!(msui::voter_mint_pass_used_mist(&pass) == 0, 3);
    scenario.return_to_sender(pass);

    let reserve: ReserveState = scenario.take_shared();
    let treasury: TreasuryVault = scenario.take_shared();
    ts::return_shared(reserve);
    ts::return_shared(treasury);
    scenario.end();
}

#[test]
fun pass_owner_can_mint_in_voter_priority_phase_and_updates_accounting() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let treasury: TreasuryVault = scenario.take_shared();
    msui::create_voter_mint_pass(&cap, VOTER, VOTER_PASS_CAP_MIST, scenario.ctx());
    open_voter_window(
        &cap,
        &mut reserve,
        DEFAULT_MINT_RATE_MSUI_PER_SUI,
        VOTER_WINDOW_CAP_MIST,
    );
    scenario.return_to_sender(cap);
    ts::return_shared(reserve);
    ts::return_shared(treasury);

    scenario.next_tx(VOTER);
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    let mut pass: VoterMintPass = scenario.take_from_sender();
    let payment = coin::mint_for_testing<SUI>(TWENTY_SUI_MIST, scenario.ctx());

    msui::mint_with_voter_pass(
        &mut reserve,
        &mut treasury,
        &mut pass,
        payment,
        scenario.ctx(),
    );

    assert!(msui::voter_mint_pass_used_mist(&pass) == TWENTY_SUI_MIST, 0);
    assert!(msui::active_window_minted_mist(&reserve) == TWENTY_SUI_MIST, 1);
    assert!(msui::treasury_balance_mist(&treasury) == TWENTY_SUI_MIST, 2);
    assert!(msui::treasury_total_sui_received_mist(&treasury) == TWENTY_SUI_MIST, 3);
    assert!(msui::total_minted_base_units(&reserve) == TWENTY_SUI_MSUI_BASE_UNITS, 4);
    assert!(event::num_events() == 1, 5);
    let voter_event = event::events_by_type<msui::VoterMintEvent>()[0];
    assert!(msui::voter_mint_event_voter(&voter_event) == VOTER, 6);
    assert!(msui::voter_mint_event_sui_received_mist(&voter_event) == TWENTY_SUI_MIST, 7);
    assert!(
        msui::voter_mint_event_msui_minted_base_units(&voter_event) ==
            TWENTY_SUI_MSUI_BASE_UNITS,
        8,
    );
    assert!(msui::voter_mint_event_pass_used_mist(&voter_event) == TWENTY_SUI_MIST, 9);
    assert!(msui::voter_mint_event_pass_cap_mist(&voter_event) == VOTER_PASS_CAP_MIST, 10);
    assert!(
        msui::voter_mint_event_rate_msui_per_sui(&voter_event) ==
            DEFAULT_MINT_RATE_MSUI_PER_SUI,
        11,
    );

    ts::return_shared(reserve);
    ts::return_shared(treasury);
    scenario.return_to_sender(pass);

    scenario.next_tx(VOTER);
    let minted: Coin<MSUI> = scenario.take_from_sender();
    assert!(coin::value(&minted) == TWENTY_SUI_MSUI_BASE_UNITS, 12);
    scenario.return_to_sender(minted);

    scenario.end();
}

#[test]
#[expected_failure(abort_code = msui::E_VOTER_PASS_WRONG_OWNER)]
fun non_owner_cannot_use_voter_pass() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let treasury: TreasuryVault = scenario.take_shared();
    msui::create_voter_mint_pass(&cap, VOTER, VOTER_PASS_CAP_MIST, scenario.ctx());
    open_voter_window(
        &cap,
        &mut reserve,
        DEFAULT_MINT_RATE_MSUI_PER_SUI,
        VOTER_WINDOW_CAP_MIST,
    );
    scenario.return_to_sender(cap);
    ts::return_shared(reserve);
    ts::return_shared(treasury);

    scenario.next_tx(OTHER_USER);
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    let mut pass: VoterMintPass = ts::take_from_address(&scenario, VOTER);
    let payment = coin::mint_for_testing<SUI>(ONE_SUI_MIST, scenario.ctx());

    msui::mint_with_voter_pass(
        &mut reserve,
        &mut treasury,
        &mut pass,
        payment,
        scenario.ctx(),
    );

    abort E_TEST_UNEXPECTED_SUCCESS
}

#[test]
#[expected_failure(abort_code = msui::E_VOTER_PASS_CAP_EXCEEDED)]
fun pass_cannot_exceed_cap_across_multiple_mints() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let treasury: TreasuryVault = scenario.take_shared();
    msui::create_voter_mint_pass(&cap, VOTER, VOTER_PASS_CAP_MIST, scenario.ctx());
    open_voter_window(
        &cap,
        &mut reserve,
        DEFAULT_MINT_RATE_MSUI_PER_SUI,
        VOTER_WINDOW_CAP_MIST,
    );
    scenario.return_to_sender(cap);
    ts::return_shared(reserve);
    ts::return_shared(treasury);

    scenario.next_tx(VOTER);
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    let mut pass: VoterMintPass = scenario.take_from_sender();
    let first_payment = coin::mint_for_testing<SUI>(SIXTY_SUI_MIST, scenario.ctx());
    msui::mint_with_voter_pass(
        &mut reserve,
        &mut treasury,
        &mut pass,
        first_payment,
        scenario.ctx(),
    );
    assert!(msui::voter_mint_pass_used_mist(&pass) == SIXTY_SUI_MIST, 0);
    ts::return_shared(reserve);
    ts::return_shared(treasury);
    scenario.return_to_sender(pass);

    scenario.next_tx(VOTER);
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    let mut pass: VoterMintPass = scenario.take_from_sender();
    let second_payment = coin::mint_for_testing<SUI>(SIXTY_SUI_MIST, scenario.ctx());

    msui::mint_with_voter_pass(
        &mut reserve,
        &mut treasury,
        &mut pass,
        second_payment,
        scenario.ctx(),
    );

    abort E_TEST_UNEXPECTED_SUCCESS
}

#[test]
#[expected_failure(abort_code = msui::E_WINDOW_CAP_EXCEEDED)]
fun pass_mint_aborts_when_active_window_cap_exceeded() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let treasury: TreasuryVault = scenario.take_shared();
    msui::create_voter_mint_pass(&cap, VOTER, VOTER_PASS_CAP_MIST, scenario.ctx());
    open_voter_window(&cap, &mut reserve, DEFAULT_MINT_RATE_MSUI_PER_SUI, ONE_SUI_MIST);
    scenario.return_to_sender(cap);
    ts::return_shared(reserve);
    ts::return_shared(treasury);

    scenario.next_tx(VOTER);
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    let mut pass: VoterMintPass = scenario.take_from_sender();
    let payment = coin::mint_for_testing<SUI>(TWO_SUI_MIST, scenario.ctx());

    assert!(msui::error_window_cap_exceeded() == EXPECTED_WINDOW_CAP_EXCEEDED_ERROR, 0);
    msui::mint_with_voter_pass(
        &mut reserve,
        &mut treasury,
        &mut pass,
        payment,
        scenario.ctx(),
    );

    abort E_TEST_UNEXPECTED_SUCCESS
}

#[test]
#[expected_failure(abort_code = msui::E_WRONG_MINT_PHASE)]
fun pass_cannot_mint_during_closed_phase() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let treasury: TreasuryVault = scenario.take_shared();
    msui::create_voter_mint_pass(&cap, VOTER, VOTER_PASS_CAP_MIST, scenario.ctx());
    msui::set_mint_enabled(&cap, &mut reserve, true);
    scenario.return_to_sender(cap);
    ts::return_shared(reserve);
    ts::return_shared(treasury);

    scenario.next_tx(VOTER);
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    let mut pass: VoterMintPass = scenario.take_from_sender();
    let payment = coin::mint_for_testing<SUI>(ONE_SUI_MIST, scenario.ctx());

    msui::mint_with_voter_pass(
        &mut reserve,
        &mut treasury,
        &mut pass,
        payment,
        scenario.ctx(),
    );

    abort E_TEST_UNEXPECTED_SUCCESS
}

#[test]
#[expected_failure(abort_code = msui::E_WRONG_MINT_PHASE)]
fun pass_cannot_mint_during_public_phase() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut reserve: ReserveState = scenario.take_shared();
    let treasury: TreasuryVault = scenario.take_shared();
    msui::create_voter_mint_pass(&cap, VOTER, VOTER_PASS_CAP_MIST, scenario.ctx());
    open_public_window(
        &cap,
        &mut reserve,
        DEFAULT_MINT_RATE_MSUI_PER_SUI,
        VOTER_WINDOW_CAP_MIST,
    );
    scenario.return_to_sender(cap);
    ts::return_shared(reserve);
    ts::return_shared(treasury);

    scenario.next_tx(VOTER);
    let mut reserve: ReserveState = scenario.take_shared();
    let mut treasury: TreasuryVault = scenario.take_shared();
    let mut pass: VoterMintPass = scenario.take_from_sender();
    let payment = coin::mint_for_testing<SUI>(ONE_SUI_MIST, scenario.ctx());

    msui::mint_with_voter_pass(
        &mut reserve,
        &mut treasury,
        &mut pass,
        payment,
        scenario.ctx(),
    );

    abort E_TEST_UNEXPECTED_SUCCESS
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
