import { Transaction } from "@mysten/sui/transactions";

type U64Value = bigint | number | string;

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
  const [payment] = tx.splitCoins(tx.gas, [tx.pure.u64(options.amountMist)]);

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
      tx.pure.u64(options.mintRateMsuiPerSui),
    ],
  });

  return tx;
}
