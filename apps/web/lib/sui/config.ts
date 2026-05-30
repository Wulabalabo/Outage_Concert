export type SuiNetwork = "devnet" | "testnet" | "mainnet";

const REQUIRED_KEYS = [
  "NEXT_PUBLIC_PACKAGE_ID",
  "NEXT_PUBLIC_MINT_CONFIG_ID",
  "NEXT_PUBLIC_ADMIN_CAP_ID",
] as const;

export type DappConfig =
  | {
      isConfigured: true;
      network: SuiNetwork;
      packageId: string;
      mintConfigId: string;
      adminCapId: string;
      defaultMintImagePath: string;
      missing: [];
    }
  | {
      isConfigured: false;
      network: SuiNetwork;
      defaultMintImagePath: string;
      missing: Array<(typeof REQUIRED_KEYS)[number]>;
    };

export type DappEnv = Partial<
  Record<(typeof REQUIRED_KEYS)[number] | "NEXT_PUBLIC_SUI_NETWORK" | "NEXT_PUBLIC_DEFAULT_MINT_IMAGE_PATH", string>
>;

function normalizeNetwork(value: string | undefined): SuiNetwork {
  if (value === "devnet" || value === "mainnet" || value === "testnet") {
    return value;
  }

  return "testnet";
}

export function parseDappConfig(env: DappEnv): DappConfig {
  const missing = REQUIRED_KEYS.filter((key) => !env[key]);
  const network = normalizeNetwork(env.NEXT_PUBLIC_SUI_NETWORK);
  const defaultMintImagePath = env.NEXT_PUBLIC_DEFAULT_MINT_IMAGE_PATH?.trim() || "nft.png";

  if (missing.length > 0) {
    return {
      isConfigured: false,
      network,
      defaultMintImagePath,
      missing,
    };
  }

  return {
    isConfigured: true,
    network,
    packageId: env.NEXT_PUBLIC_PACKAGE_ID!,
    mintConfigId: env.NEXT_PUBLIC_MINT_CONFIG_ID!,
    adminCapId: env.NEXT_PUBLIC_ADMIN_CAP_ID!,
    defaultMintImagePath,
    missing: [],
  };
}

export const dappConfig = parseDappConfig({
  NEXT_PUBLIC_SUI_NETWORK: process.env.NEXT_PUBLIC_SUI_NETWORK,
  NEXT_PUBLIC_PACKAGE_ID: process.env.NEXT_PUBLIC_PACKAGE_ID,
  NEXT_PUBLIC_MINT_CONFIG_ID: process.env.NEXT_PUBLIC_MINT_CONFIG_ID,
  NEXT_PUBLIC_ADMIN_CAP_ID: process.env.NEXT_PUBLIC_ADMIN_CAP_ID,
  NEXT_PUBLIC_DEFAULT_MINT_IMAGE_PATH: process.env.NEXT_PUBLIC_DEFAULT_MINT_IMAGE_PATH,
});
