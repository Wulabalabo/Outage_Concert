#[test_only]
module micro_suitegy::msui_tests;

use micro_suitegy::msui::{Self, ReserveState, TreasuryVault};
use sui::test_scenario as ts;

const ADMIN: address = @0xA11CE;
const DISABLED: u8 = 0;

#[test]
fun init_creates_paused_reserve_and_empty_treasury() {
    let mut scenario = ts::begin(ADMIN);

    msui::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let reserve: ReserveState = scenario.take_shared();
    let treasury: TreasuryVault = scenario.take_shared();

    assert!(!msui::mint_enabled(&reserve), 0);
    assert!(msui::treasury_total_sui_received_mist(&treasury) == 0, 1);
    assert!(msui::treasury_total_sui_withdrawn_mist(&treasury) == 0, 2);
    assert!(msui::redeem_status(&reserve) == DISABLED, 3);
    assert!(msui::risk_sleeve_status(&reserve) == DISABLED, 4);

    ts::return_shared(reserve);
    ts::return_shared(treasury);
    scenario.end();
}
