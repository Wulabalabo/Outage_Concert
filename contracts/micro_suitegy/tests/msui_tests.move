#[test_only]
module micro_suitegy::msui_tests;

use micro_suitegy::msui::{Self, ReserveState, TreasuryVault};
use sui::test_scenario as ts;

const ADMIN: address = @0xA11CE;
const DISABLED: u8 = 0;
const GOVERNANCE_MODE_SIGNAL_ONLY: u8 = 0;
const DEFAULT_MINT_RATE_MSUI_PER_SUI: u64 = 1_000;
const DEFAULT_MIN_MINT_MIST: u64 = 100_000_000;
const DEFAULT_MAX_SUPPLY_BASE_UNITS: u64 = 1_000_000_000_000_000_000;

#[test]
fun init_creates_reserve_and_treasury_with_default_values() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let reserve: ReserveState = scenario.take_shared();
    let treasury: TreasuryVault = scenario.take_shared();

    assert!(!msui::mint_enabled(&reserve), 0);
    assert!(msui::mint_rate_msui_per_sui(&reserve) == DEFAULT_MINT_RATE_MSUI_PER_SUI, 1);
    assert!(msui::min_mint_mist(&reserve) == DEFAULT_MIN_MINT_MIST, 2);
    assert!(msui::max_supply_base_units(&reserve) == DEFAULT_MAX_SUPPLY_BASE_UNITS, 3);
    assert!(msui::total_minted_base_units(&reserve) == 0, 4);
    assert!(msui::total_burned_for_signal_base_units(&reserve) == 0, 5);
    assert!(msui::redeem_status(&reserve) == DISABLED, 6);
    assert!(msui::risk_sleeve_status(&reserve) == DISABLED, 7);
    assert!(msui::governance_mode(&reserve) == GOVERNANCE_MODE_SIGNAL_ONLY, 8);
    assert!(msui::treasury_balance_mist(&treasury) == 0, 9);
    assert!(msui::treasury_total_sui_received_mist(&treasury) == 0, 10);
    assert!(msui::treasury_total_sui_withdrawn_mist(&treasury) == 0, 11);
    assert!(msui::treasury_reserved_sui_mist(&treasury) == 0, 12);
    assert!(msui::treasury_deployed_sui_mist(&treasury) == 0, 13);

    ts::return_shared(reserve);
    ts::return_shared(treasury);
    scenario.end();
}
