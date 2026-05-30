import { Transaction } from "@mysten/sui/transactions";

export function mintTarget(packageId: string) {
  return `${packageId}::outage_chronicles::mint`;
}

export function burnTarget(packageId: string) {
  return `${packageId}::outage_chronicles::burn`;
}

export function burnWithPermitTarget(packageId: string) {
  return `${packageId}::outage_chronicles::burn_with_permit`;
}

export function outageSftType(packageId: string) {
  return `${packageId}::outage_chronicles::OutageSft`;
}

export function burnPermitType(packageId: string) {
  return `${packageId}::outage_chronicles::BurnPermit`;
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

export function adminAuthorizeBurnTarget(packageId: string) {
  return `${packageId}::outage_chronicles::authorize_burn`;
}

export function buildMintTransaction(options: {
  packageId: string;
  mintConfigId: string;
  imagePath: string;
}) {
  const tx = new Transaction();
  tx.moveCall({
    target: mintTarget(options.packageId),
    arguments: [tx.object(options.mintConfigId), tx.pure.string(options.imagePath)],
  });
  return tx;
}

export function buildBurnTransaction(options: {
  packageId: string;
  sftId: string;
}) {
  const tx = new Transaction();
  tx.moveCall({
    target: burnTarget(options.packageId),
    arguments: [tx.object(options.sftId)],
  });
  return tx;
}

export function buildBurnWithPermitTransaction(options: {
  packageId: string;
  sftId: string;
  permitId: string;
}) {
  const tx = new Transaction();
  tx.moveCall({
    target: burnWithPermitTarget(options.packageId),
    arguments: [tx.object(options.sftId), tx.object(options.permitId)],
  });
  return tx;
}

export function buildAuthorizeBurnTransaction(options: {
  packageId: string;
  adminCapId: string;
  sftId: string;
  owner: string;
}) {
  const tx = new Transaction();
  tx.moveCall({
    target: adminAuthorizeBurnTarget(options.packageId),
    arguments: [
      tx.object(options.adminCapId),
      tx.pure.id(options.sftId),
      tx.pure.address(options.owner),
    ],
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
