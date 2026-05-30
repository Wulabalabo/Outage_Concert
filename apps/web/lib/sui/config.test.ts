import { describe, expect, it } from "vitest";
import { parseDappConfig } from "./config";

const validEnv = {
  NEXT_PUBLIC_SUI_NETWORK: "testnet",
  NEXT_PUBLIC_PACKAGE_ID: "0x123",
  NEXT_PUBLIC_MINT_CONFIG_ID: "0x456",
  NEXT_PUBLIC_ADMIN_CAP_ID: "0x789",
  NEXT_PUBLIC_DEFAULT_MINT_IMAGE_PATH: "nft.png",
};

describe("parseDappConfig", () => {
  it("reports missing deployment ids", () => {
    const config = parseDappConfig({});

    expect(config.isConfigured).toBe(false);
    expect(config.missing).toEqual([
      "NEXT_PUBLIC_PACKAGE_ID",
      "NEXT_PUBLIC_MINT_CONFIG_ID",
      "NEXT_PUBLIC_ADMIN_CAP_ID",
    ]);
  });

  it("defaults to testnet when the network is omitted", () => {
    const config = parseDappConfig({
      NEXT_PUBLIC_PACKAGE_ID: "0x123",
      NEXT_PUBLIC_MINT_CONFIG_ID: "0x456",
      NEXT_PUBLIC_ADMIN_CAP_ID: "0x789",
    });

    expect(config.isConfigured).toBe(true);
    if (config.isConfigured) {
      expect(config.network).toBe("testnet");
    }
  });

  it("returns configured ids for a valid env", () => {
    const config = parseDappConfig(validEnv);

    expect(config.isConfigured).toBe(true);
    if (config.isConfigured) {
      expect(config.network).toBe("testnet");
      expect(config.packageId).toBe("0x123");
      expect(config.mintConfigId).toBe("0x456");
      expect(config.adminCapId).toBe("0x789");
      expect(config.defaultMintImagePath).toBe("nft.png");
    }
  });

  it("uses nft.png as the internal default mint image path when omitted", () => {
    const config = parseDappConfig({
      NEXT_PUBLIC_PACKAGE_ID: "0x123",
      NEXT_PUBLIC_MINT_CONFIG_ID: "0x456",
      NEXT_PUBLIC_ADMIN_CAP_ID: "0x789",
    });

    expect(config.defaultMintImagePath).toBe("nft.png");
  });
});
