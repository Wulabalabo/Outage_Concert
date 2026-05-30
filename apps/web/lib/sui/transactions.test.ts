import { describe, expect, it } from "vitest";
import {
  adminSetMetadataTarget,
  adminSetMaxMintCountTarget,
  adminSetMintEnabledTarget,
  adminAuthorizeBurnTarget,
  burnPermitType,
  burnWithPermitTarget,
  burnTarget,
  mintTarget,
  outageSftType,
} from "./transactions";

describe("transaction targets", () => {
  it("builds the public mint target", () => {
    expect(mintTarget("0x123")).toBe("0x123::outage_chronicles::mint");
  });

  it("builds the burn target", () => {
    expect(burnTarget("0x123")).toBe("0x123::outage_chronicles::burn");
  });

  it("builds the burn-with-permit target", () => {
    expect(burnWithPermitTarget("0x123")).toBe("0x123::outage_chronicles::burn_with_permit");
  });

  it("builds the owned SFT type tag", () => {
    expect(outageSftType("0x123")).toBe("0x123::outage_chronicles::OutageSft");
  });

  it("builds the owned burn permit type tag", () => {
    expect(burnPermitType("0x123")).toBe("0x123::outage_chronicles::BurnPermit");
  });

  it("builds the admin metadata target", () => {
    expect(adminSetMetadataTarget("0x123")).toBe("0x123::outage_chronicles::set_metadata");
  });

  it("builds the admin mint switch target", () => {
    expect(adminSetMintEnabledTarget("0x123")).toBe("0x123::outage_chronicles::set_mint_enabled");
  });

  it("builds the admin max mint count target", () => {
    expect(adminSetMaxMintCountTarget("0x123")).toBe("0x123::outage_chronicles::set_max_mint_count");
  });

  it("builds the admin burn authorization target", () => {
    expect(adminAuthorizeBurnTarget("0x123")).toBe("0x123::outage_chronicles::authorize_burn");
  });
});
