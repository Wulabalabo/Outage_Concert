import { describe, expect, it, vi } from "vitest";
import { walletHasMsui, walletHasOutageSft, walletOwnsAdminCap } from "./holder";

describe("walletHasOutageSft", () => {
  it("returns true when Sui RPC returns at least one owned SFT", async () => {
    const client = {
      getOwnedObjects: vi.fn().mockResolvedValue({ data: [{ data: { objectId: "0xsft" } }] }),
    };

    await expect(walletHasOutageSft(client, "0xowner", "0xpackage")).resolves.toBe(true);
    expect(client.getOwnedObjects).toHaveBeenCalledWith({
      owner: "0xowner",
      filter: { StructType: "0xpackage::outage_chronicles::OutageSft" },
      limit: 1,
    });
  });

  it("returns false when the wallet has no SFT", async () => {
    const client = {
      getOwnedObjects: vi.fn().mockResolvedValue({ data: [] }),
    };

    await expect(walletHasOutageSft(client, "0xowner", "0xpackage")).resolves.toBe(false);
  });
});

describe("walletHasMsui", () => {
  it("returns true when Sui RPC returns at least one owned MSUI coin", async () => {
    const client = {
      getOwnedObjects: vi.fn().mockResolvedValue({ data: [{ data: { objectId: "0xcoin" } }] }),
    };

    await expect(walletHasMsui(client, "0xowner", "0xmsui::msui::MSUI")).resolves.toBe(true);
    expect(client.getOwnedObjects).toHaveBeenCalledWith({
      owner: "0xowner",
      filter: { StructType: "0x2::coin::Coin<0xmsui::msui::MSUI>" },
      limit: 1,
    });
  });

  it("returns false when the wallet has no MSUI coin", async () => {
    const client = {
      getOwnedObjects: vi.fn().mockResolvedValue({ data: [] }),
    };

    await expect(walletHasMsui(client, "0xowner", "0xmsui::msui::MSUI")).resolves.toBe(false);
  });
});

describe("walletOwnsAdminCap", () => {
  it("returns true when the AdminCap object is owned by the wallet", async () => {
    const client = {
      getObject: vi.fn().mockResolvedValue({
        data: {
          owner: {
            $kind: "AddressOwner",
            AddressOwner: "0xAdmin",
          },
        },
      }),
    };

    await expect(walletOwnsAdminCap(client, "0xadmin", "0xcap")).resolves.toBe(true);
    expect(client.getObject).toHaveBeenCalledWith({ id: "0xcap", options: { showOwner: true } });
  });

  it("returns false when the AdminCap object is owned by another wallet", async () => {
    const client = {
      getObject: vi.fn().mockResolvedValue({
        data: {
          owner: {
            $kind: "AddressOwner",
            AddressOwner: "0xother",
          },
        },
      }),
    };

    await expect(walletOwnsAdminCap(client, "0xadmin", "0xcap")).resolves.toBe(false);
  });
});
