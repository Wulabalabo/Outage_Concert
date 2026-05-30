import { describe, expect, it } from "vitest";
import {
  adminSetMetadataTarget,
  adminSetMintEnabledTarget,
  mintTarget,
} from "./transactions";

describe("transaction targets", () => {
  it("builds the public mint target", () => {
    expect(mintTarget("0x123")).toBe("0x123::outage_chronicles::mint");
  });

  it("builds the admin metadata target", () => {
    expect(adminSetMetadataTarget("0x123")).toBe("0x123::outage_chronicles::set_metadata");
  });

  it("builds the admin mint switch target", () => {
    expect(adminSetMintEnabledTarget("0x123")).toBe("0x123::outage_chronicles::set_mint_enabled");
  });
});
