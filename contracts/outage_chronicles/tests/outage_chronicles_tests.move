#[test_only]
module outage_chronicles::outage_chronicles_tests;

use outage_chronicles::outage_chronicles::{
    Self,
    AdminCap,
    BurnPermit,
    BurnReceipt,
    MintConfig,
    OutageSft,
    ReceiptConsumerCap,
};
use sui::test_scenario as ts;

const ADMIN: address = @0xA11CE;
const USER: address = @0xB0B;
const OTHER_USER: address = @0xCAFE;

#[test]
fun init_starts_paused() {
    let mut scenario = ts::begin(ADMIN);

    outage_chronicles::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let config: MintConfig = scenario.take_shared();
    assert!(!outage_chronicles::mint_enabled(&config), 0);
    assert!(outage_chronicles::max_mint_count(&config) == 10000, 1);
    ts::return_shared(config);

    let consumer_cap: ReceiptConsumerCap = scenario.take_from_sender();
    scenario.return_to_sender(consumer_cap);

    scenario.end();
}

#[test]
fun admin_updates_metadata_and_toggle() {
    let mut scenario = ts::begin(ADMIN);

    outage_chronicles::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut config: MintConfig = scenario.take_shared();

    outage_chronicles::set_metadata(
        &cap,
        &mut config,
        b"Outage Genesis".to_string(),
        b"An admin-defined outage chronicle.".to_string(),
    );
    outage_chronicles::set_mint_enabled(&cap, &mut config, true);
    outage_chronicles::set_max_mint_count(&cap, &mut config, 42);

    assert!(outage_chronicles::config_name(&config) == b"Outage Genesis".to_string(), 0);
    assert!(
        outage_chronicles::config_description(&config) == b"An admin-defined outage chronicle.".to_string(),
        1,
    );
    assert!(outage_chronicles::mint_enabled(&config), 2);
    assert!(outage_chronicles::max_mint_count(&config) == 42, 3);

    scenario.return_to_sender(cap);
    ts::return_shared(config);
    scenario.end();
}

#[test]
#[expected_failure(abort_code = outage_chronicles::EMintPaused)]
fun mint_aborts_when_paused() {
    let mut scenario = ts::begin(ADMIN);

    outage_chronicles::init_for_testing(scenario.ctx());

    scenario.next_tx(USER);
    let mut config: MintConfig = scenario.take_shared();
    outage_chronicles::mint(&mut config, b"https://example.com/outage.png".to_string(), scenario.ctx());

    abort
}

#[test]
#[expected_failure(abort_code = outage_chronicles::EEmptyImagePath)]
fun mint_requires_image_path() {
    let mut scenario = ts::begin(ADMIN);

    outage_chronicles::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut config: MintConfig = scenario.take_shared();
    outage_chronicles::set_mint_enabled(&cap, &mut config, true);
    scenario.return_to_sender(cap);
    ts::return_shared(config);

    scenario.next_tx(USER);
    let mut config: MintConfig = scenario.take_shared();
    outage_chronicles::mint(&mut config, b"".to_string(), scenario.ctx());

    abort
}

#[test]
#[expected_failure(abort_code = outage_chronicles::EMaxMintReached)]
fun mint_aborts_when_max_supply_reached() {
    let mut scenario = ts::begin(ADMIN);

    outage_chronicles::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut config: MintConfig = scenario.take_shared();
    outage_chronicles::set_mint_enabled(&cap, &mut config, true);
    outage_chronicles::set_max_mint_count(&cap, &mut config, 1);
    scenario.return_to_sender(cap);
    ts::return_shared(config);

    scenario.next_tx(USER);
    let mut config: MintConfig = scenario.take_shared();
    outage_chronicles::mint(&mut config, b"one.png".to_string(), scenario.ctx());
    assert!(outage_chronicles::mint_count(&config) == 1, 0);
    ts::return_shared(config);

    scenario.next_tx(USER);
    let mut config: MintConfig = scenario.take_shared();
    outage_chronicles::mint(&mut config, b"two.png".to_string(), scenario.ctx());

    abort
}

#[test]
fun mint_creates_soulbound_sft_with_current_metadata_and_image_base() {
    let mut scenario = ts::begin(ADMIN);

    outage_chronicles::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut config: MintConfig = scenario.take_shared();
    outage_chronicles::set_metadata(
        &cap,
        &mut config,
        b"Outage Genesis".to_string(),
        b"An admin-defined outage chronicle.".to_string(),
    );
    outage_chronicles::set_mint_enabled(&cap, &mut config, true);
    scenario.return_to_sender(cap);
    ts::return_shared(config);

    scenario.next_tx(USER);
    let mut config: MintConfig = scenario.take_shared();
    outage_chronicles::mint(&mut config, b"nft.png".to_string(), scenario.ctx());
    assert!(outage_chronicles::mint_count(&config) == 1, 0);
    ts::return_shared(config);

    scenario.next_tx(USER);
    let sft: OutageSft = scenario.take_from_sender();
    assert!(outage_chronicles::sft_name(&sft) == b"Outage Genesis".to_string(), 1);
    assert!(
        outage_chronicles::sft_description(&sft) == b"An admin-defined outage chronicle.".to_string(),
        2,
    );
    assert!(
        outage_chronicles::sft_image_url(&sft) == b"https://sui-outage-images.mindfrog.xyz/nft.png".to_string(),
        3,
    );
    assert!(outage_chronicles::sft_serial(&sft) == 1, 4);
    scenario.return_to_sender(sft);

    scenario.end();
}

#[test]
fun burn_returns_hot_potato_receipt_consumable_by_cap() {
    let mut scenario = ts::begin(ADMIN);

    outage_chronicles::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut config: MintConfig = scenario.take_shared();
    outage_chronicles::set_mint_enabled(&cap, &mut config, true);
    scenario.return_to_sender(cap);
    ts::return_shared(config);

    scenario.next_tx(USER);
    let mut config: MintConfig = scenario.take_shared();
    outage_chronicles::mint(&mut config, b"burned.png".to_string(), scenario.ctx());
    ts::return_shared(config);

    scenario.next_tx(USER);
    let sft: OutageSft = scenario.take_from_sender();
    let receipt: BurnReceipt = outage_chronicles::burn(sft, scenario.ctx());
    assert!(outage_chronicles::burn_receipt_burner(&receipt) == USER, 0);
    assert!(outage_chronicles::burn_receipt_serial(&receipt) == 1, 1);
    assert!(
        outage_chronicles::burn_receipt_image_url(&receipt) ==
            b"https://sui-outage-images.mindfrog.xyz/burned.png".to_string(),
        2,
    );

    scenario.next_tx(ADMIN);
    let consumer_cap: ReceiptConsumerCap = scenario.take_from_sender();
    let receipt_data = outage_chronicles::consume_burn_receipt(&consumer_cap, receipt);
    assert!(outage_chronicles::burn_receipt_data_burner(&receipt_data) == USER, 3);
    assert!(outage_chronicles::burn_receipt_data_serial(&receipt_data) == 1, 4);
    assert!(
        outage_chronicles::burn_receipt_data_image_url(&receipt_data) ==
            b"https://sui-outage-images.mindfrog.xyz/burned.png".to_string(),
        5,
    );
    scenario.return_to_sender(consumer_cap);

    scenario.end();
}

#[test]
fun admin_authorizes_user_to_burn_with_permit_without_receipt() {
    let mut scenario = ts::begin(ADMIN);

    outage_chronicles::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut config: MintConfig = scenario.take_shared();
    outage_chronicles::set_mint_enabled(&cap, &mut config, true);
    scenario.return_to_sender(cap);
    ts::return_shared(config);

    scenario.next_tx(USER);
    let mut config: MintConfig = scenario.take_shared();
    outage_chronicles::mint(&mut config, b"permit.png".to_string(), scenario.ctx());
    ts::return_shared(config);

    scenario.next_tx(USER);
    let sft: OutageSft = scenario.take_from_sender();
    let sft_id = object::id(&sft);
    scenario.return_to_sender(sft);

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    outage_chronicles::authorize_burn(&cap, sft_id, USER, scenario.ctx());
    scenario.return_to_sender(cap);

    scenario.next_tx(USER);
    let sft: OutageSft = scenario.take_from_sender();
    let permit: BurnPermit = scenario.take_from_sender();
    outage_chronicles::burn_with_permit(sft, permit, scenario.ctx());
    assert!(!scenario.has_most_recent_for_sender<OutageSft>(), 0);
    assert!(!scenario.has_most_recent_for_sender<BurnPermit>(), 1);

    scenario.end();
}

#[test]
#[expected_failure(abort_code = outage_chronicles::EWrongBurnPermitSft)]
fun burn_with_permit_rejects_a_different_sft() {
    let mut scenario = ts::begin(ADMIN);

    outage_chronicles::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut config: MintConfig = scenario.take_shared();
    outage_chronicles::set_mint_enabled(&cap, &mut config, true);
    scenario.return_to_sender(cap);
    ts::return_shared(config);

    scenario.next_tx(USER);
    let mut config: MintConfig = scenario.take_shared();
    outage_chronicles::mint(&mut config, b"first.png".to_string(), scenario.ctx());
    outage_chronicles::mint(&mut config, b"second.png".to_string(), scenario.ctx());
    ts::return_shared(config);

    scenario.next_tx(USER);
    let second_sft: OutageSft = scenario.take_from_sender();
    let first_sft: OutageSft = scenario.take_from_sender();
    let first_sft_id = object::id(&first_sft);
    scenario.return_to_sender(first_sft);
    scenario.return_to_sender(second_sft);

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    outage_chronicles::authorize_burn(&cap, first_sft_id, USER, scenario.ctx());
    scenario.return_to_sender(cap);

    scenario.next_tx(USER);
    let second_sft: OutageSft = scenario.take_from_sender();
    let permit: BurnPermit = scenario.take_from_sender();
    outage_chronicles::burn_with_permit(second_sft, permit, scenario.ctx());

    abort
}

#[test]
#[expected_failure(abort_code = outage_chronicles::EWrongBurnPermitOwner)]
fun burn_with_permit_rejects_a_sender_that_is_not_permit_owner() {
    let mut scenario = ts::begin(ADMIN);

    outage_chronicles::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    let mut config: MintConfig = scenario.take_shared();
    outage_chronicles::set_mint_enabled(&cap, &mut config, true);
    scenario.return_to_sender(cap);
    ts::return_shared(config);

    scenario.next_tx(USER);
    let mut config: MintConfig = scenario.take_shared();
    outage_chronicles::mint(&mut config, b"owner.png".to_string(), scenario.ctx());
    ts::return_shared(config);

    scenario.next_tx(USER);
    let sft: OutageSft = scenario.take_from_sender();
    let sft_id = object::id(&sft);
    scenario.return_to_sender(sft);

    scenario.next_tx(ADMIN);
    let cap: AdminCap = scenario.take_from_sender();
    outage_chronicles::authorize_burn(&cap, sft_id, USER, scenario.ctx());
    scenario.return_to_sender(cap);

    scenario.next_tx(OTHER_USER);
    let permit: BurnPermit = ts::take_from_address(&scenario, USER);
    let sft: OutageSft = ts::take_from_address(&scenario, USER);
    outage_chronicles::burn_with_permit(sft, permit, scenario.ctx());

    scenario.end();
}
