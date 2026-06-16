import { describe, expect, it } from "vitest";
import { parseMicroSuitegyConfig } from "./micro-suitegy-config";

const validEnv = {
  NEXT_PUBLIC_SUI_NETWORK: "testnet",
  NEXT_PUBLIC_MICRO_SUITEGY_PACKAGE_ID: "0xpackage",
  NEXT_PUBLIC_MICRO_SUITEGY_RESERVE_STATE_ID: "0xreserve",
  NEXT_PUBLIC_MICRO_SUITEGY_TREASURY_VAULT_ID: "0xvault",
  NEXT_PUBLIC_MICRO_SUITEGY_ADMIN_CAP_ID: "0xadmin",
  NEXT_PUBLIC_MSUI_COIN_TYPE: "0xpackage::msui::MSUI",
};

describe("parseMicroSuitegyConfig", () => {
  it("returns configured ids for a valid env", () => {
    const config = parseMicroSuitegyConfig(validEnv);

    expect(config).toEqual({
      isConfigured: true,
      network: "testnet",
      packageId: "0xpackage",
      reserveStateId: "0xreserve",
      treasuryVaultId: "0xvault",
      adminCapId: "0xadmin",
      msuiCoinType: "0xpackage::msui::MSUI",
      missing: [],
    });
  });

  it("reports missing required values", () => {
    const config = parseMicroSuitegyConfig({
      NEXT_PUBLIC_MICRO_SUITEGY_PACKAGE_ID: "0xpackage",
      NEXT_PUBLIC_MICRO_SUITEGY_TREASURY_VAULT_ID: "0xvault",
    });

    expect(config.isConfigured).toBe(false);
    expect(config.network).toBeNull();
    expect(config.missing).toEqual([
      "NEXT_PUBLIC_SUI_NETWORK",
      "NEXT_PUBLIC_MICRO_SUITEGY_RESERVE_STATE_ID",
      "NEXT_PUBLIC_MICRO_SUITEGY_ADMIN_CAP_ID",
      "NEXT_PUBLIC_MSUI_COIN_TYPE",
    ]);
  });

  it("requires a supported Sui network", () => {
    expect(parseMicroSuitegyConfig(validEnv).network).toBe("testnet");

    const missingNetwork = parseMicroSuitegyConfig({
      ...validEnv,
      NEXT_PUBLIC_SUI_NETWORK: undefined,
    });
    const invalidNetwork = parseMicroSuitegyConfig({ ...validEnv, NEXT_PUBLIC_SUI_NETWORK: "localnet" });

    expect(missingNetwork.isConfigured).toBe(false);
    expect(missingNetwork.network).toBeNull();
    expect(missingNetwork.missing).toEqual(["NEXT_PUBLIC_SUI_NETWORK"]);
    expect(invalidNetwork.isConfigured).toBe(false);
    expect(invalidNetwork.network).toBeNull();
    expect(invalidNetwork.missing).toEqual(["NEXT_PUBLIC_SUI_NETWORK"]);
  });

  it("treats blank required values as missing", () => {
    const config = parseMicroSuitegyConfig({
      ...validEnv,
      NEXT_PUBLIC_SUI_NETWORK: "  ",
      NEXT_PUBLIC_MICRO_SUITEGY_RESERVE_STATE_ID: "  ",
      NEXT_PUBLIC_MSUI_COIN_TYPE: "",
    });

    expect(config.isConfigured).toBe(false);
    expect(config.network).toBeNull();
    expect(config.missing).toEqual([
      "NEXT_PUBLIC_SUI_NETWORK",
      "NEXT_PUBLIC_MICRO_SUITEGY_RESERVE_STATE_ID",
      "NEXT_PUBLIC_MSUI_COIN_TYPE",
    ]);
  });
});
