module outage_chronicles::outage_chronicles;

use std::string::{Self, String};

const EMintPaused: u64 = 0;
const EEmptyImageUrl: u64 = 1;
const EMaxMintReached: u64 = 2;

public struct AdminCap has key, store {
    id: UID,
}

public struct MintConfig has key {
    id: UID,
    name: String,
    description: String,
    mint_enabled: bool,
    mint_count: u64,
    max_mint_count: u64,
}

public struct OutageNft has key, store {
    id: UID,
    name: String,
    description: String,
    image_url: String,
    serial: u64,
}

fun init(ctx: &mut TxContext) {
    create_initial_state(ctx)
}

#[test_only]
public fun init_for_testing(ctx: &mut TxContext) {
    create_initial_state(ctx)
}

#[allow(lint(self_transfer))]
fun create_initial_state(ctx: &mut TxContext) {
    transfer::transfer(AdminCap { id: object::new(ctx) }, ctx.sender());
    transfer::share_object(MintConfig {
        id: object::new(ctx),
        name: b"Sui Outage #3".to_string(),
        description: b"Mint your personalized rescue edition.".to_string(),
        mint_enabled: false,
        mint_count: 0,
        max_mint_count: 10000,
    })
}

public fun set_metadata(_: &AdminCap, config: &mut MintConfig, name: String, description: String) {
    config.name = name;
    config.description = description;
}

public fun set_mint_enabled(_: &AdminCap, config: &mut MintConfig, enabled: bool) {
    config.mint_enabled = enabled;
}

public fun set_max_mint_count(_: &AdminCap, config: &mut MintConfig, max_mint_count: u64) {
    config.max_mint_count = max_mint_count;
}

#[allow(lint(self_transfer))]
public fun mint(config: &mut MintConfig, image_url: String, ctx: &mut TxContext) {
    assert!(config.mint_enabled, EMintPaused);
    assert!(!string::is_empty(&image_url), EEmptyImageUrl);
    assert!(config.mint_count < config.max_mint_count, EMaxMintReached);
    let nft = OutageNft {
        id: object::new(ctx),
        name: config.name,
        description: config.description,
        image_url,
        serial: config.mint_count + 1,
    };
    config.mint_count = config.mint_count + 1;
    transfer::transfer(nft, ctx.sender())
}

public fun config_name(config: &MintConfig): String {
    config.name
}

public fun config_description(config: &MintConfig): String {
    config.description
}

public fun mint_enabled(config: &MintConfig): bool {
    config.mint_enabled
}

public fun mint_count(config: &MintConfig): u64 {
    config.mint_count
}

public fun max_mint_count(config: &MintConfig): u64 {
    config.max_mint_count
}

public fun nft_name(nft: &OutageNft): String {
    nft.name
}

public fun nft_description(nft: &OutageNft): String {
    nft.description
}

public fun nft_image_url(nft: &OutageNft): String {
    nft.image_url
}

public fun nft_serial(nft: &OutageNft): u64 {
    nft.serial
}
