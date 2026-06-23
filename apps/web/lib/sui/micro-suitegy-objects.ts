const MSUI_DECIMALS = 9n;
const MSUI_BASE_UNIT = 10n ** MSUI_DECIMALS;

export type ReserveStateView = {
  objectId: string;
  mintEnabled: boolean;
  mintPhase: number;
  mintRateMsuiPerSui: number;
  minMintMist: bigint;
  activeWindowRateMsuiPerSui: number;
  activeWindowCapMist: bigint;
  activeWindowMintedMist: bigint;
  maxSupplyBaseUnits: bigint;
  totalMintedBaseUnits: bigint;
  totalBurnedForSignalBaseUnits: bigint;
  redeemStatus: number;
  riskSleeveStatus: number;
  governanceMode: number;
  sftRewardEnabled: boolean;
  sftRewardSuiEquivalentMist: bigint;
  sftRewardRateMsuiPerSui: number;
  sftRewardSponsoredMist: bigint;
  sftRewardClaimedCount: bigint;
  sftRewardMaxClaimCount: bigint;
};

export type TreasuryVaultView = {
  objectId: string;
  balanceMist: bigint;
  totalSuiReceivedMist: bigint;
  totalSuiWithdrawnMist: bigint;
  reservedSuiMist: bigint;
  deployedSuiMist: bigint;
};

export type VoterMintPassView = {
  objectId: string;
  owner: string;
  capMist: bigint;
  usedMist: bigint;
};

type MoveObjectContent = {
  dataType?: string;
  type?: string;
  fields?: Record<string, unknown>;
};

type SuiObjectResponseLike = {
  data?: {
    objectId?: string;
    content?: MoveObjectContent;
  } | null;
  object?: {
    objectId?: string;
    type?: string;
    json?: Record<string, unknown> | null;
  } | null;
  objectId?: string;
  type?: string;
  json?: Record<string, unknown> | null;
};

type MoveObjectLike = {
  objectId: string | null;
  type: string | null;
  fields: Record<string, unknown> | null;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function asBoolean(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

function asSmallNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) {
    return value;
  }

  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number(value.trim());
    return Number.isSafeInteger(parsed) ? parsed : null;
  }

  return null;
}

function asU8(value: unknown): number | null {
  const parsed = asSmallNumber(value);
  return parsed !== null && parsed <= 255 ? parsed : null;
}

function asBigInt(value: unknown): bigint | null {
  if (typeof value === "bigint") {
    return value >= 0n ? value : null;
  }

  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) {
    return BigInt(value);
  }

  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    return BigInt(value.trim());
  }

  const record = asRecord(value);

  if (!record) {
    return null;
  }

  return asBigInt(record.value) ?? asBigInt(asRecord(record.fields)?.value);
}

function getMoveObject(response: SuiObjectResponseLike): MoveObjectLike {
  const content = response.data?.content;

  if (content) {
    return {
      objectId: asString(response.data?.objectId) ?? asString(response.objectId),
      type: asString(content.type),
      fields: content.dataType === "moveObject" ? (content.fields ?? null) : null,
    };
  }

  const json = asRecord(response.object?.json) ?? asRecord(response.json);

  return {
    objectId: asString(response.object?.objectId) ?? asString(response.objectId),
    type: asString(response.object?.type) ?? asString(response.type) ?? asString(json?.type),
    fields: asRecord(json?.fields) ?? json,
  };
}

function requiredType(packageId: string, structName: "ReserveState" | "TreasuryVault" | "VoterMintPass"): string {
  return `${packageId}::msui::${structName}`;
}

export function msuiCoinType(packageId: string): string {
  return `${packageId}::msui::MSUI`;
}

export function parseReserveStateObject(response: SuiObjectResponseLike, packageId: string): ReserveStateView | null {
  const object = getMoveObject(response);

  if (!object.objectId || object.type !== requiredType(packageId, "ReserveState") || !object.fields) {
    return null;
  }

  const mintEnabled = asBoolean(object.fields.mint_enabled);
  const mintPhase = asU8(object.fields.mint_phase);
  const mintRateMsuiPerSui = asSmallNumber(object.fields.mint_rate_msui_per_sui);
  const minMintMist = asBigInt(object.fields.min_mint_mist);
  const activeWindowRateMsuiPerSui = asSmallNumber(object.fields.active_window_rate_msui_per_sui);
  const activeWindowCapMist = asBigInt(object.fields.active_window_cap_mist);
  const activeWindowMintedMist = asBigInt(object.fields.active_window_minted_mist);
  const maxSupplyBaseUnits = asBigInt(object.fields.max_supply_base_units);
  const totalMintedBaseUnits = asBigInt(object.fields.total_minted_base_units);
  const totalBurnedForSignalBaseUnits = asBigInt(object.fields.total_burned_for_signal_base_units);
  const redeemStatus = asU8(object.fields.redeem_status);
  const riskSleeveStatus = asU8(object.fields.risk_sleeve_status);
  const governanceMode = asU8(object.fields.governance_mode);
  const sftRewardEnabled = asBoolean(object.fields.sft_reward_enabled);
  const sftRewardSuiEquivalentMist = asBigInt(object.fields.sft_reward_sui_equivalent_mist);
  const sftRewardRateMsuiPerSui = asSmallNumber(object.fields.sft_reward_rate_msui_per_sui);
  const sftRewardSponsoredMist = asBigInt(object.fields.sft_reward_sponsored_mist);
  const sftRewardClaimedCount = asBigInt(object.fields.sft_reward_claimed_count);
  const sftRewardMaxClaimCount = asBigInt(object.fields.sft_reward_max_claim_count);

  if (
    mintEnabled === null ||
    mintPhase === null ||
    mintRateMsuiPerSui === null ||
    minMintMist === null ||
    activeWindowRateMsuiPerSui === null ||
    activeWindowCapMist === null ||
    activeWindowMintedMist === null ||
    maxSupplyBaseUnits === null ||
    totalMintedBaseUnits === null ||
    totalBurnedForSignalBaseUnits === null ||
    redeemStatus === null ||
    riskSleeveStatus === null ||
    governanceMode === null ||
    sftRewardEnabled === null ||
    sftRewardSuiEquivalentMist === null ||
    sftRewardRateMsuiPerSui === null ||
    sftRewardSponsoredMist === null ||
    sftRewardClaimedCount === null ||
    sftRewardMaxClaimCount === null
  ) {
    return null;
  }

  return {
    objectId: object.objectId,
    mintEnabled,
    mintPhase,
    mintRateMsuiPerSui,
    minMintMist,
    activeWindowRateMsuiPerSui,
    activeWindowCapMist,
    activeWindowMintedMist,
    maxSupplyBaseUnits,
    totalMintedBaseUnits,
    totalBurnedForSignalBaseUnits,
    redeemStatus,
    riskSleeveStatus,
    governanceMode,
    sftRewardEnabled,
    sftRewardSuiEquivalentMist,
    sftRewardRateMsuiPerSui,
    sftRewardSponsoredMist,
    sftRewardClaimedCount,
    sftRewardMaxClaimCount,
  };
}

export function parseTreasuryVaultObject(response: SuiObjectResponseLike, packageId: string): TreasuryVaultView | null {
  const object = getMoveObject(response);

  if (!object.objectId || object.type !== requiredType(packageId, "TreasuryVault") || !object.fields) {
    return null;
  }

  const balanceMist = asBigInt(object.fields.balance);
  const totalSuiReceivedMist = asBigInt(object.fields.total_sui_received_mist);
  const totalSuiWithdrawnMist = asBigInt(object.fields.total_sui_withdrawn_mist);
  const reservedSuiMist = asBigInt(object.fields.reserved_sui_mist);
  const deployedSuiMist = asBigInt(object.fields.deployed_sui_mist);

  if (
    balanceMist === null ||
    totalSuiReceivedMist === null ||
    totalSuiWithdrawnMist === null ||
    reservedSuiMist === null ||
    deployedSuiMist === null
  ) {
    return null;
  }

  return {
    objectId: object.objectId,
    balanceMist,
    totalSuiReceivedMist,
    totalSuiWithdrawnMist,
    reservedSuiMist,
    deployedSuiMist,
  };
}

export function parseVoterMintPassObject(
  response: SuiObjectResponseLike,
  packageId: string,
): VoterMintPassView | null {
  const object = getMoveObject(response);

  if (!object.objectId || object.type !== requiredType(packageId, "VoterMintPass") || !object.fields) {
    return null;
  }

  const owner = asString(object.fields.owner);
  const capMist = asBigInt(object.fields.cap_mist);
  const usedMist = asBigInt(object.fields.used_mist);

  if (owner === null || capMist === null || usedMist === null) {
    return null;
  }

  return {
    objectId: object.objectId,
    owner,
    capMist,
    usedMist,
  };
}

export function findOwnedMsuiCoinBalance(objects: SuiObjectResponseLike[], coinType: string): bigint | null {
  const expectedType = `0x2::coin::Coin<${coinType}>`;

  return objects.reduce((total, response) => {
    if (total === null) {
      return null;
    }

    const object = getMoveObject(response);

    if (object.type !== expectedType || !object.fields) {
      return total;
    }

    const balance = asBigInt(object.fields.balance);

    if (balance === null) {
      return null;
    }

    return total + balance;
  }, 0n as bigint | null);
}

export function formatMsuiBaseUnits(value: bigint): string {
  if (value < 0n) {
    throw new RangeError("MSUI base units cannot be negative");
  }

  const whole = value / MSUI_BASE_UNIT;
  const fraction = value % MSUI_BASE_UNIT;

  if (fraction === 0n) {
    return whole.toString();
  }

  return `${whole}.${fraction.toString().padStart(Number(MSUI_DECIMALS), "0").replace(/0+$/, "")}`;
}
