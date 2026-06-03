import { describe, expect, it, vi } from "vitest";
import { walletHasOutageSft } from "./holder";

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
