import { Transaction } from "@mysten/sui/transactions";

export function mintTarget(packageId: string) {
  return `${packageId}::outage_chronicles::mint`;
}

export function adminSetMetadataTarget(packageId: string) {
  return `${packageId}::outage_chronicles::set_metadata`;
}

export function adminSetMintEnabledTarget(packageId: string) {
  return `${packageId}::outage_chronicles::set_mint_enabled`;
}

export function adminSetMaxMintCountTarget(packageId: string) {
  return `${packageId}::outage_chronicles::set_max_mint_count`;
}

export function buildMintTransaction(options: {
  packageId: string;
  mintConfigId: string;
  imageUrl: string;
}) {
  const tx = new Transaction();
  tx.moveCall({
    target: mintTarget(options.packageId),
    arguments: [tx.object(options.mintConfigId), tx.pure.string(options.imageUrl)],
  });
  return tx;
}

export function buildSetMetadataTransaction(options: {
  packageId: string;
  adminCapId: string;
  mintConfigId: string;
  name: string;
  description: string;
}) {
  const tx = new Transaction();
  tx.moveCall({
    target: adminSetMetadataTarget(options.packageId),
    arguments: [
      tx.object(options.adminCapId),
      tx.object(options.mintConfigId),
      tx.pure.string(options.name),
      tx.pure.string(options.description),
    ],
  });
  return tx;
}

export function buildSetMintEnabledTransaction(options: {
  packageId: string;
  adminCapId: string;
  mintConfigId: string;
  enabled: boolean;
}) {
  const tx = new Transaction();
  tx.moveCall({
    target: adminSetMintEnabledTarget(options.packageId),
    arguments: [
      tx.object(options.adminCapId),
      tx.object(options.mintConfigId),
      tx.pure.bool(options.enabled),
    ],
  });
  return tx;
}

export function buildSetMaxMintCountTransaction(options: {
  packageId: string;
  adminCapId: string;
  mintConfigId: string;
  maxMintCount: number;
}) {
  const tx = new Transaction();
  tx.moveCall({
    target: adminSetMaxMintCountTarget(options.packageId),
    arguments: [
      tx.object(options.adminCapId),
      tx.object(options.mintConfigId),
      tx.pure.u64(options.maxMintCount),
    ],
  });
  return tx;
}
