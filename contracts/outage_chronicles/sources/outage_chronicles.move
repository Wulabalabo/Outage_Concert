module outage_chronicles::outage_chronicles;

use std::string::{Self, String};

const EMintPaused: u64 = 0;
const EEmptyImagePath: u64 = 1;
const EMaxMintReached: u64 = 2;
const EWrongBurnPermitSft: u64 = 3;
const EWrongBurnPermitOwner: u64 = 4;

public struct AdminCap has key, store {
    id: UID,
}

public struct ReceiptConsumerCap has key, store {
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

public struct OutageSft has key {
    id: UID,
    name: String,
    description: String,
    image_url: String,
    serial: u64,
}

public struct BurnReceipt {
    burned_id: ID,
    burner: address,
    serial: u64,
    image_url: String,
}

public struct BurnReceiptData has copy, drop, store {
    burned_id: ID,
    burner: address,
    serial: u64,
    image_url: String,
}

public struct BurnPermit has key {
    id: UID,
    sft_id: ID,
    owner: address,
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
    transfer::transfer(ReceiptConsumerCap { id: object::new(ctx) }, ctx.sender());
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
public fun authorize_burn(_: &AdminCap, sft_id: ID, owner: address, ctx: &mut TxContext) {
    transfer::transfer(BurnPermit {
        id: object::new(ctx),
        sft_id,
        owner,
    }, owner)
}

#[allow(lint(self_transfer))]
public fun mint(config: &mut MintConfig, image_path: String, ctx: &mut TxContext) {
    assert!(config.mint_enabled, EMintPaused);
    assert!(!string::is_empty(&image_path), EEmptyImagePath);
    assert!(config.mint_count < config.max_mint_count, EMaxMintReached);
    let sft = OutageSft {
        id: object::new(ctx),
        name: config.name,
        description: config.description,
        image_url: image_url_from_path(image_path),
        serial: config.mint_count + 1,
    };
    config.mint_count = config.mint_count + 1;
    transfer::transfer(sft, ctx.sender())
}

public fun burn(sft: OutageSft, ctx: &TxContext): BurnReceipt {
    burn_for_receipt(sft, ctx.sender())
}

public fun burn_with_permit(sft: OutageSft, permit: BurnPermit, ctx: &TxContext) {
    let sft_id = object::id(&sft);
    let BurnPermit {
        id,
        sft_id: permitted_sft_id,
        owner,
    } = permit;
    assert!(ctx.sender() == owner, EWrongBurnPermitOwner);
    assert!(sft_id == permitted_sft_id, EWrongBurnPermitSft);
    object::delete(id);
    delete_sft(sft);
}

public fun consume_burn_receipt(_: &ReceiptConsumerCap, receipt: BurnReceipt): BurnReceiptData {
    let BurnReceipt {
        burned_id,
        burner,
        serial,
        image_url,
    } = receipt;
    BurnReceiptData {
        burned_id,
        burner,
        serial,
        image_url,
    }
}

fun burn_for_receipt(sft: OutageSft, burner: address): BurnReceipt {
    let OutageSft {
        id,
        name: _,
        description: _,
        image_url,
        serial,
    } = sft;
    let burned_id = object::uid_to_inner(&id);
    object::delete(id);
    BurnReceipt {
        burned_id,
        burner,
        serial,
        image_url,
    }
}

fun delete_sft(sft: OutageSft) {
    let OutageSft {
        id,
        name: _,
        description: _,
        image_url: _,
        serial: _,
    } = sft;
    object::delete(id);
}

fun image_url_from_path(image_path: String): String {
    let mut image_url = b"https://sui-outage-images.mindfrog.xyz/".to_string();
    string::append(&mut image_url, image_path);
    image_url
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

public fun sft_name(sft: &OutageSft): String {
    sft.name
}

public fun sft_description(sft: &OutageSft): String {
    sft.description
}

public fun sft_image_url(sft: &OutageSft): String {
    sft.image_url
}

public fun sft_serial(sft: &OutageSft): u64 {
    sft.serial
}

public fun burn_receipt_burned_id(receipt: &BurnReceipt): ID {
    receipt.burned_id
}

public fun burn_receipt_burner(receipt: &BurnReceipt): address {
    receipt.burner
}

public fun burn_receipt_serial(receipt: &BurnReceipt): u64 {
    receipt.serial
}

public fun burn_receipt_image_url(receipt: &BurnReceipt): String {
    receipt.image_url
}

public fun burn_receipt_data_burned_id(data: &BurnReceiptData): ID {
    data.burned_id
}

public fun burn_receipt_data_burner(data: &BurnReceiptData): address {
    data.burner
}

public fun burn_receipt_data_serial(data: &BurnReceiptData): u64 {
    data.serial
}

public fun burn_receipt_data_image_url(data: &BurnReceiptData): String {
    data.image_url
}

#[test_only]
public fun destroy_burn_receipt(receipt: BurnReceipt) {
    let BurnReceipt {
        burned_id: _,
        burner: _,
        serial: _,
        image_url: _,
    } = receipt;
}
