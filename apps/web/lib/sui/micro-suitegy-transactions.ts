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

export function msuiMintTarget(packageId: string) {
  return `${packageId}::msui::mint`;
}

export function msuiSetMintEnabledTarget(packageId: string) {
  return `${packageId}::msui::set_mint_enabled`;
}

export function msuiSetMintRateTarget(packageId: string) {
  return `${packageId}::msui::set_mint_rate`;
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
