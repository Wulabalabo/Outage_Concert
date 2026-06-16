export type SuiNetwork = "devnet" | "testnet" | "mainnet";

const REQUIRED_KEYS = [
  "NEXT_PUBLIC_MICRO_SUITEGY_PACKAGE_ID",
  "NEXT_PUBLIC_MICRO_SUITEGY_RESERVE_STATE_ID",
  "NEXT_PUBLIC_MICRO_SUITEGY_TREASURY_VAULT_ID",
  "NEXT_PUBLIC_MICRO_SUITEGY_ADMIN_CAP_ID",
  "NEXT_PUBLIC_MSUI_COIN_TYPE",
] as const;

export type MicroSuitegyEnv = Partial<Record<(typeof REQUIRED_KEYS)[number] | "NEXT_PUBLIC_SUI_NETWORK", string>>;

export type MicroSuitegyConfig =
  | {
      isConfigured: true;
      network: SuiNetwork;
      packageId: string;
      reserveStateId: string;
      treasuryVaultId: string;
      adminCapId: string;
      msuiCoinType: string;
      missing: [];
    }
  | {
      isConfigured: false;
      network: SuiNetwork;
      missing: Array<(typeof REQUIRED_KEYS)[number]>;
    };

function normalizeNetwork(value: string | undefined): SuiNetwork {
  if (value === "devnet" || value === "mainnet" || value === "testnet") {
    return value;
  }

  return "testnet";
}

function cleanRequiredValue(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function parseMicroSuitegyConfig(env: MicroSuitegyEnv = process.env): MicroSuitegyConfig {
  const missing = REQUIRED_KEYS.filter((key) => cleanRequiredValue(env[key]) === null);
  const network = normalizeNetwork(env.NEXT_PUBLIC_SUI_NETWORK);

  if (missing.length > 0) {
    return {
      isConfigured: false,
      network,
      missing,
    };
  }

  return {
    isConfigured: true,
    network,
    packageId: cleanRequiredValue(env.NEXT_PUBLIC_MICRO_SUITEGY_PACKAGE_ID)!,
    reserveStateId: cleanRequiredValue(env.NEXT_PUBLIC_MICRO_SUITEGY_RESERVE_STATE_ID)!,
    treasuryVaultId: cleanRequiredValue(env.NEXT_PUBLIC_MICRO_SUITEGY_TREASURY_VAULT_ID)!,
    adminCapId: cleanRequiredValue(env.NEXT_PUBLIC_MICRO_SUITEGY_ADMIN_CAP_ID)!,
    msuiCoinType: cleanRequiredValue(env.NEXT_PUBLIC_MSUI_COIN_TYPE)!,
    missing: [],
  };
}

export const microSuitegyConfig = parseMicroSuitegyConfig({
  NEXT_PUBLIC_SUI_NETWORK: process.env.NEXT_PUBLIC_SUI_NETWORK,
  NEXT_PUBLIC_MICRO_SUITEGY_PACKAGE_ID: process.env.NEXT_PUBLIC_MICRO_SUITEGY_PACKAGE_ID,
  NEXT_PUBLIC_MICRO_SUITEGY_RESERVE_STATE_ID: process.env.NEXT_PUBLIC_MICRO_SUITEGY_RESERVE_STATE_ID,
  NEXT_PUBLIC_MICRO_SUITEGY_TREASURY_VAULT_ID: process.env.NEXT_PUBLIC_MICRO_SUITEGY_TREASURY_VAULT_ID,
  NEXT_PUBLIC_MICRO_SUITEGY_ADMIN_CAP_ID: process.env.NEXT_PUBLIC_MICRO_SUITEGY_ADMIN_CAP_ID,
  NEXT_PUBLIC_MSUI_COIN_TYPE: process.env.NEXT_PUBLIC_MSUI_COIN_TYPE,
});
