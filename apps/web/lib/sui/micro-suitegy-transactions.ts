import { Transaction } from "@mysten/sui/transactions";

type U64Value = bigint | number | string;

const MAX_U64 = 18_446_744_073_709_551_615n;

function normalizePositiveU64(value: U64Value, fieldName: string) {
  let normalized: bigint;

  if (typeof value === "bigint") {
    normalized = value;
  } else if (typeof value === "number") {
    if (!Number.isSafeInteger(value)) {
      throw new RangeError(`${fieldName} must be a positive safe integer u64 value`);
    }

    normalized = BigInt(value);
  } else {
    if (!/^\d+$/.test(value)) {
      throw new RangeError(`${fieldName} must be a positive decimal u64 value`);
    }

    normalized = BigInt(value);
  }

  if (normalized <= 0n || normalized > MAX_U64) {
    throw new RangeError(`${fieldName} must be between 1 and ${MAX_U64}`);
  }

  return normalized;
}

function normalizeU8(value: number, fieldName: string) {
  if (!Number.isSafeInteger(value) || value < 0 || value > 255) {
    throw new RangeError(`${fieldName} must be an integer between 0 and 255`);
  }

  return value;
}

export function msuiMintTarget(packageId: string) {
  return `${packageId}::msui::mint`;
}

export function msuiSetMintEnabledTarget(packageId: string) {
  return `${packageId}::msui::set_mint_enabled`;
}

export function msuiSetMintRateTarget(packageId: string) {
  return `${packageId}::msui::set_mint_rate`;
}

export function msuiSetSftRewardEnabledTarget(packageId: string) {
  return `${packageId}::msui::set_sft_reward_enabled`;
}

export function msuiSetMintWindowTarget(packageId: string) {
  return `${packageId}::msui::set_mint_window`;
}

export function msuiAdminSeedMintTarget(packageId: string) {
  return `${packageId}::msui::admin_seed_mint`;
}

export function msuiFundSftRewardPoolTarget(packageId: string) {
  return `${packageId}::msui::fund_sft_reward_pool`;
}

export function msuiBurnSftForMsuiTarget(packageId: string) {
  return `${packageId}::msui::burn_sft_for_msui`;
}

export function msuiCreateVoterMintPassTarget(packageId: string) {
  return `${packageId}::msui::create_voter_mint_pass`;
}

export function msuiMintWithVoterPassTarget(packageId: string) {
  return `${packageId}::msui::mint_with_voter_pass`;
}

export function buildMsuiMintTransaction(options: {
  packageId: string;
  reserveStateId: string;
  treasuryVaultId: string;
  amountMist: U64Value;
}) {
  const tx = new Transaction();
  const [payment] = tx.splitCoins(tx.gas, [
    tx.pure.u64(normalizePositiveU64(options.amountMist, "amountMist")),
  ]);

  tx.moveCall({
    target: msuiMintTarget(options.packageId),
    arguments: [tx.object(options.reserveStateId), tx.object(options.treasuryVaultId), payment],
  });

  return tx;
}

export function buildSetMsuiMintEnabledTransaction(options: {
  packageId: string;
  adminCapId: string;
  reserveStateId: string;
  enabled: boolean;
}) {
  const tx = new Transaction();

  tx.moveCall({
    target: msuiSetMintEnabledTarget(options.packageId),
    arguments: [
      tx.object(options.adminCapId),
      tx.object(options.reserveStateId),
      tx.pure.bool(options.enabled),
    ],
  });

  return tx;
}

export function buildSetMsuiMintWindowTransaction(options: {
  packageId: string;
  adminCapId: string;
  reserveStateId: string;
  phase: number;
  rateMsuiPerSui: U64Value;
  capMist: U64Value;
}) {
  const tx = new Transaction();

  tx.moveCall({
    target: msuiSetMintWindowTarget(options.packageId),
    arguments: [
      tx.object(options.adminCapId),
      tx.object(options.reserveStateId),
      tx.pure.u8(normalizeU8(options.phase, "phase")),
      tx.pure.u64(normalizePositiveU64(options.rateMsuiPerSui, "rateMsuiPerSui")),
      tx.pure.u64(normalizePositiveU64(options.capMist, "capMist")),
    ],
  });

  return tx;
}

export function buildSetMsuiSftRewardEnabledTransaction(options: {
  packageId: string;
  adminCapId: string;
  reserveStateId: string;
  enabled: boolean;
}) {
  const tx = new Transaction();

  tx.moveCall({
    target: msuiSetSftRewardEnabledTarget(options.packageId),
    arguments: [
      tx.object(options.adminCapId),
      tx.object(options.reserveStateId),
      tx.pure.bool(options.enabled),
    ],
  });

  return tx;
}

export function buildMsuiAdminSeedMintTransaction(options: {
  packageId: string;
  adminCapId: string;
  reserveStateId: string;
  treasuryVaultId: string;
  amountMist: U64Value;
  seedRateMsuiPerSui: U64Value;
  recipient: string;
}) {
  const tx = new Transaction();
  const [payment] = tx.splitCoins(tx.gas, [
    tx.pure.u64(normalizePositiveU64(options.amountMist, "amountMist")),
  ]);

  tx.moveCall({
    target: msuiAdminSeedMintTarget(options.packageId),
    arguments: [
      tx.object(options.adminCapId),
      tx.object(options.reserveStateId),
      tx.object(options.treasuryVaultId),
      payment,
      tx.pure.u64(normalizePositiveU64(options.seedRateMsuiPerSui, "seedRateMsuiPerSui")),
      tx.pure.address(options.recipient),
    ],
  });

  return tx;
}

export function buildFundSftRewardPoolTransaction(options: {
  packageId: string;
  adminCapId: string;
  reserveStateId: string;
  treasuryVaultId: string;
  amountMist: U64Value;
}) {
  const tx = new Transaction();
  const [payment] = tx.splitCoins(tx.gas, [
    tx.pure.u64(normalizePositiveU64(options.amountMist, "amountMist")),
  ]);

  tx.moveCall({
    target: msuiFundSftRewardPoolTarget(options.packageId),
    arguments: [
      tx.object(options.adminCapId),
      tx.object(options.reserveStateId),
      tx.object(options.treasuryVaultId),
      payment,
    ],
  });

  return tx;
}

export function buildBurnSftForMsuiTransaction(options: {
  packageId: string;
  reserveStateId: string;
  sftId: string;
  burnPermitId: string;
}) {
  const tx = new Transaction();

  tx.moveCall({
    target: msuiBurnSftForMsuiTarget(options.packageId),
    arguments: [
      tx.object(options.reserveStateId),
      tx.object(options.sftId),
      tx.object(options.burnPermitId),
    ],
  });

  return tx;
}

export function buildCreateVoterMintPassTransaction(options: {
  packageId: string;
  adminCapId: string;
  owner: string;
  capMist: U64Value;
}) {
  const tx = new Transaction();

  tx.moveCall({
    target: msuiCreateVoterMintPassTarget(options.packageId),
    arguments: [
      tx.object(options.adminCapId),
      tx.pure.address(options.owner),
      tx.pure.u64(normalizePositiveU64(options.capMist, "capMist")),
    ],
  });

  return tx;
}

export function buildMintWithVoterPassTransaction(options: {
  packageId: string;
  reserveStateId: string;
  treasuryVaultId: string;
  voterMintPassId: string;
  amountMist: U64Value;
}) {
  const tx = new Transaction();
  const [payment] = tx.splitCoins(tx.gas, [
    tx.pure.u64(normalizePositiveU64(options.amountMist, "amountMist")),
  ]);

  tx.moveCall({
    target: msuiMintWithVoterPassTarget(options.packageId),
    arguments: [
      tx.object(options.reserveStateId),
      tx.object(options.treasuryVaultId),
      tx.object(options.voterMintPassId),
      payment,
    ],
  });

  return tx;
}

export function buildSetMsuiMintRateTransaction(options: {
  packageId: string;
  adminCapId: string;
  reserveStateId: string;
  mintRateMsuiPerSui: U64Value;
}) {
  const tx = new Transaction();

  tx.moveCall({
    target: msuiSetMintRateTarget(options.packageId),
    arguments: [
      tx.object(options.adminCapId),
      tx.object(options.reserveStateId),
      tx.pure.u64(normalizePositiveU64(options.mintRateMsuiPerSui, "mintRateMsuiPerSui")),
    ],
  });

  return tx;
}
