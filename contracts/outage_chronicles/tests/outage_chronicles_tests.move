#[test_only]
module outage_chronicles::outage_chronicles_tests;

use outage_chronicles::outage_chronicles::{Self, AdminCap, MintConfig, OutageNft};
use sui::test_scenario as ts;

const ADMIN: address = @0xA11CE;
const USER: address = @0xB0B;

#[test]
fun init_starts_paused() {
    let mut scenario = ts::begin(ADMIN);

    outage_chronicles::init_for_testing(scenario.ctx());

    scenario.next_tx(ADMIN);
    let config: MintConfig = scenario.take_shared();
    assert!(!outage_chronicles::mint_enabled(&config), 0);
    assert!(outage_chronicles::max_mint_count(&config) == 10000, 1);
    ts::return_shared(config);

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
#[expected_failure(abort_code = outage_chronicles::EEmptyImageUrl)]
fun mint_requires_image_url() {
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
    outage_chronicles::mint(&mut config, b"https://example.com/one.png".to_string(), scenario.ctx());
    assert!(outage_chronicles::mint_count(&config) == 1, 0);
    ts::return_shared(config);

    scenario.next_tx(USER);
    let mut config: MintConfig = scenario.take_shared();
    outage_chronicles::mint(&mut config, b"https://example.com/two.png".to_string(), scenario.ctx());

    abort
}

#[test]
fun mint_creates_nft_with_current_metadata() {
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
    outage_chronicles::mint(&mut config, b"https://example.com/outage.png".to_string(), scenario.ctx());
    assert!(outage_chronicles::mint_count(&config) == 1, 0);
    ts::return_shared(config);

    scenario.next_tx(USER);
    let nft: OutageNft = scenario.take_from_sender();
    assert!(outage_chronicles::nft_name(&nft) == b"Outage Genesis".to_string(), 1);
    assert!(
        outage_chronicles::nft_description(&nft) == b"An admin-defined outage chronicle.".to_string(),
        2,
    );
    assert!(outage_chronicles::nft_image_url(&nft) == b"https://example.com/outage.png".to_string(), 3);
    assert!(outage_chronicles::nft_serial(&nft) == 1, 4);
    scenario.return_to_sender(nft);

    scenario.end();
}
