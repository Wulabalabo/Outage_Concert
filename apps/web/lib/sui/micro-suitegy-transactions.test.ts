import { describe, expect, it } from "vitest";
import {
  buildBurnSftForMsuiTransaction,
  buildCreateVoterMintPassTransaction,
  buildFundSftRewardPoolTransaction,
  buildMintWithVoterPassTransaction,
  buildMsuiAdminSeedMintTransaction,
  buildMsuiMintTransaction,
  buildSetMsuiSftRewardEnabledTransaction,
  buildSetMsuiMintWindowTransaction,
  buildSetMsuiMintEnabledTransaction,
  buildSetMsuiMintRateTransaction,
  msuiAdminSeedMintTarget,
  msuiBurnSftForMsuiTarget,
  msuiCreateVoterMintPassTarget,
  msuiFundSftRewardPoolTarget,
  msuiMintWithVoterPassTarget,
  msuiMintTarget,
  msuiSetSftRewardEnabledTarget,
  msuiSetMintWindowTarget,
  msuiSetMintEnabledTarget,
  msuiSetMintRateTarget,
} from "./micro-suitegy-transactions";

const packageId = "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const reserveStateId = "0x1111111111111111111111111111111111111111111111111111111111111111";
const treasuryVaultId = "0x2222222222222222222222222222222222222222222222222222222222222222";
const adminCapId = "0x3333333333333333333333333333333333333333333333333333333333333333";
const sftId = "0x4444444444444444444444444444444444444444444444444444444444444444";
const burnPermitId = "0x5555555555555555555555555555555555555555555555555555555555555555";
const voterMintPassId = "0x6666666666666666666666666666666666666666666666666666666666666666";
const recipient = "0x7777777777777777777777777777777777777777777777777777777777777777";
const owner = "0x8888888888888888888888888888888888888888888888888888888888888888";
const invalidPositiveU64Values = [
  0,
  0n,
  "0",
  -1,
  -1n,
  "-1",
  1.5,
  "1.5",
  "1e3",
  "0x10",
  Number.MAX_SAFE_INTEGER + 1,
  "18446744073709551616",
];
const invalidMintPhases = [-1, 1.5, 256, Number.MAX_SAFE_INTEGER + 1, "1"];

function transactionData(tx: { getData: () => unknown }) {
  return tx.getData() as {
    inputs: Array<Record<string, unknown>>;
    commands: Array<Record<string, Record<string, unknown>>>;
  };
}

function objectIds(tx: { getData: () => unknown }) {
  return transactionData(tx).inputs
    .map((input) => input.UnresolvedObject)
    .filter(Boolean)
    .map((object) => (object as { objectId: string }).objectId);
}

function pureU64Values(tx: { getData: () => unknown }) {
  return transactionData(tx).inputs
    .map((input) => input.Pure)
    .filter(Boolean)
    .map((pure) => Buffer.from((pure as { bytes: string }).bytes, "base64"))
    .filter((bytes) => bytes.length === 8)
    .map((bytes) => bytes.readBigUInt64LE());
}

describe("Micro SUItegy transaction targets", () => {
  it("builds the public mint target", () => {
    expect(msuiMintTarget("0x123")).toBe("0x123::msui::mint");
  });

  it("builds the admin mint switch target", () => {
    expect(msuiSetMintEnabledTarget("0x123")).toBe("0x123::msui::set_mint_enabled");
  });

  it("builds the admin mint rate target", () => {
    expect(msuiSetMintRateTarget("0x123")).toBe("0x123::msui::set_mint_rate");
  });

  it("builds the admin mint window target", () => {
    expect(msuiSetMintWindowTarget("0x123")).toBe("0x123::msui::set_mint_window");
  });

  it("builds the admin seed mint target", () => {
    expect(msuiAdminSeedMintTarget("0x123")).toBe("0x123::msui::admin_seed_mint");
  });

  it("builds the fund SFT reward pool target", () => {
    expect(msuiFundSftRewardPoolTarget("0x123")).toBe(
      "0x123::msui::fund_sft_reward_pool",
    );
  });

  it("builds the SFT reward switch target", () => {
    expect(msuiSetSftRewardEnabledTarget("0x123")).toBe("0x123::msui::set_sft_reward_enabled");
  });

  it("builds the burn SFT for MSUI target", () => {
    expect(msuiBurnSftForMsuiTarget("0x123")).toBe("0x123::msui::burn_sft_for_msui");
  });

  it("builds the create voter mint pass target", () => {
    expect(msuiCreateVoterMintPassTarget("0x123")).toBe(
      "0x123::msui::create_voter_mint_pass",
    );
  });

  it("builds the mint with voter pass target", () => {
    expect(msuiMintWithVoterPassTarget("0x123")).toBe(
      "0x123::msui::mint_with_voter_pass",
    );
  });
});

describe("buildMsuiMintTransaction", () => {
  it("splits the requested SUI MIST from gas and passes reserve, treasury, and payment coin", () => {
    const tx = buildMsuiMintTransaction({
      packageId,
      reserveStateId,
      treasuryVaultId,
      amountMist: 1_000_000_000n,
    });
    const data = transactionData(tx);

    expect(objectIds(tx)).toEqual([reserveStateId, treasuryVaultId]);
    expect(pureU64Values(tx)).toEqual([1_000_000_000n]);
    expect(data.commands).toEqual([
      {
        SplitCoins: {
          coin: { GasCoin: true, $kind: "GasCoin" },
          amounts: [{ Input: 0, type: "pure", $kind: "Input" }],
        },
        $kind: "SplitCoins",
      },
      {
        MoveCall: {
          package: packageId,
          module: "msui",
          function: "mint",
          typeArguments: [],
          arguments: [
            { Input: 1, type: "object", $kind: "Input" },
            { Input: 2, type: "object", $kind: "Input" },
            { NestedResult: [0, 0], $kind: "NestedResult" },
          ],
        },
        $kind: "MoveCall",
      },
    ]);
  });

  it("accepts a large decimal string amount", () => {
    const tx = buildMsuiMintTransaction({
      packageId,
      reserveStateId,
      treasuryVaultId,
      amountMist: "18446744073709551615",
    });

    expect(pureU64Values(tx)).toEqual([18_446_744_073_709_551_615n]);
  });

  it.each(invalidPositiveU64Values)(
    "rejects invalid mint amount %s",
    (amountMist) => {
      expect(() =>
        buildMsuiMintTransaction({
          packageId,
          reserveStateId,
          treasuryVaultId,
          amountMist,
        }),
      ).toThrow(RangeError);
    },
  );
});

describe("buildSetMsuiMintEnabledTransaction", () => {
  it("passes AdminCap, ReserveState, and the enabled boolean to msui::set_mint_enabled", () => {
    const tx = buildSetMsuiMintEnabledTransaction({
      packageId,
      adminCapId,
      reserveStateId,
      enabled: false,
    });
    const data = transactionData(tx);

    expect(objectIds(tx)).toEqual([adminCapId, reserveStateId]);
    expect(data.commands).toEqual([
      {
        MoveCall: {
          package: packageId,
          module: "msui",
          function: "set_mint_enabled",
          typeArguments: [],
          arguments: [
            { Input: 0, type: "object", $kind: "Input" },
            { Input: 1, type: "object", $kind: "Input" },
            { Input: 2, type: "pure", $kind: "Input" },
          ],
        },
        $kind: "MoveCall",
      },
    ]);
  });
});

describe("buildSetMsuiMintRateTransaction", () => {
  it("passes AdminCap, ReserveState, and the u64 mint rate to msui::set_mint_rate", () => {
    const tx = buildSetMsuiMintRateTransaction({
      packageId,
      adminCapId,
      reserveStateId,
      mintRateMsuiPerSui: 1_500,
    });
    const data = transactionData(tx);

    expect(objectIds(tx)).toEqual([adminCapId, reserveStateId]);
    expect(pureU64Values(tx)).toEqual([1_500n]);
    expect(data.commands).toEqual([
      {
        MoveCall: {
          package: packageId,
          module: "msui",
          function: "set_mint_rate",
          typeArguments: [],
          arguments: [
            { Input: 0, type: "object", $kind: "Input" },
            { Input: 1, type: "object", $kind: "Input" },
            { Input: 2, type: "pure", $kind: "Input" },
          ],
        },
        $kind: "MoveCall",
      },
    ]);
  });

  it("accepts a large decimal string mint rate", () => {
    const tx = buildSetMsuiMintRateTransaction({
      packageId,
      adminCapId,
      reserveStateId,
      mintRateMsuiPerSui: "18446744073709551615",
    });

    expect(pureU64Values(tx)).toEqual([18_446_744_073_709_551_615n]);
  });

  it("accepts a bigint mint rate", () => {
    const tx = buildSetMsuiMintRateTransaction({
      packageId,
      adminCapId,
      reserveStateId,
      mintRateMsuiPerSui: 2_000n,
    });

    expect(pureU64Values(tx)).toEqual([2_000n]);
  });

  it.each(invalidPositiveU64Values)(
    "rejects invalid mint rate %s",
    (mintRateMsuiPerSui) => {
      expect(() =>
        buildSetMsuiMintRateTransaction({
          packageId,
          adminCapId,
          reserveStateId,
          mintRateMsuiPerSui,
        }),
      ).toThrow(RangeError);
    },
  );
});

describe("buildSetMsuiSftRewardEnabledTransaction", () => {
  it("passes AdminCap, ReserveState, and the enabled boolean to msui::set_sft_reward_enabled", () => {
    const tx = buildSetMsuiSftRewardEnabledTransaction({
      packageId,
      adminCapId,
      reserveStateId,
      enabled: true,
    });
    const data = transactionData(tx);

    expect(objectIds(tx)).toEqual([adminCapId, reserveStateId]);
    expect(data.commands).toEqual([
      {
        MoveCall: {
          package: packageId,
          module: "msui",
          function: "set_sft_reward_enabled",
          typeArguments: [],
          arguments: [
            { Input: 0, type: "object", $kind: "Input" },
            { Input: 1, type: "object", $kind: "Input" },
            { Input: 2, type: "pure", $kind: "Input" },
          ],
        },
        $kind: "MoveCall",
      },
    ]);
  });
});

describe("buildSetMsuiMintWindowTransaction", () => {
  it("passes AdminCap, ReserveState, phase, rate, and cap to msui::set_mint_window", () => {
    const tx = buildSetMsuiMintWindowTransaction({
      packageId,
      adminCapId,
      reserveStateId,
      phase: 1,
      rateMsuiPerSui: 2_500n,
      capMist: 10_000_000_000n,
    });
    const data = transactionData(tx);

    expect(objectIds(tx)).toEqual([adminCapId, reserveStateId]);
    expect(pureU64Values(tx)).toEqual([2_500n, 10_000_000_000n]);
    expect(data.commands).toEqual([
      {
        MoveCall: {
          package: packageId,
          module: "msui",
          function: "set_mint_window",
          typeArguments: [],
          arguments: [
            { Input: 0, type: "object", $kind: "Input" },
            { Input: 1, type: "object", $kind: "Input" },
            { Input: 2, type: "pure", $kind: "Input" },
            { Input: 3, type: "pure", $kind: "Input" },
            { Input: 4, type: "pure", $kind: "Input" },
          ],
        },
        $kind: "MoveCall",
      },
    ]);
  });

  it.each(invalidPositiveU64Values)("rejects invalid window rate %s", (rateMsuiPerSui) => {
    expect(() =>
      buildSetMsuiMintWindowTransaction({
        packageId,
        adminCapId,
        reserveStateId,
        phase: 1,
        rateMsuiPerSui,
        capMist: 10_000_000_000n,
      }),
    ).toThrow(RangeError);
  });

  it.each(invalidPositiveU64Values)("rejects invalid window cap %s", (capMist) => {
    expect(() =>
      buildSetMsuiMintWindowTransaction({
        packageId,
        adminCapId,
        reserveStateId,
        phase: 1,
        rateMsuiPerSui: 2_500n,
        capMist,
      }),
    ).toThrow(RangeError);
  });

  it.each(invalidMintPhases)("rejects invalid mint phase %s", (phase) => {
    expect(() =>
      buildSetMsuiMintWindowTransaction({
        packageId,
        adminCapId,
        reserveStateId,
        phase: phase as number,
        rateMsuiPerSui: 2_500n,
        capMist: 10_000_000_000n,
      }),
    ).toThrow(RangeError);
  });
});

describe("buildMsuiAdminSeedMintTransaction", () => {
  it("splits payment from gas and passes admin, state, treasury, payment, seed rate, and recipient", () => {
    const tx = buildMsuiAdminSeedMintTransaction({
      packageId,
      adminCapId,
      reserveStateId,
      treasuryVaultId,
      amountMist: 5_000_000_000n,
      seedRateMsuiPerSui: 1_000n,
      recipient,
    });
    const data = transactionData(tx);

    expect(objectIds(tx)).toEqual([adminCapId, reserveStateId, treasuryVaultId]);
    expect(pureU64Values(tx)).toEqual([5_000_000_000n, 1_000n]);
    expect(data.commands).toEqual([
      {
        SplitCoins: {
          coin: { GasCoin: true, $kind: "GasCoin" },
          amounts: [{ Input: 0, type: "pure", $kind: "Input" }],
        },
        $kind: "SplitCoins",
      },
      {
        MoveCall: {
          package: packageId,
          module: "msui",
          function: "admin_seed_mint",
          typeArguments: [],
          arguments: [
            { Input: 1, type: "object", $kind: "Input" },
            { Input: 2, type: "object", $kind: "Input" },
            { Input: 3, type: "object", $kind: "Input" },
            { NestedResult: [0, 0], $kind: "NestedResult" },
            { Input: 4, type: "pure", $kind: "Input" },
            { Input: 5, type: "pure", $kind: "Input" },
          ],
        },
        $kind: "MoveCall",
      },
    ]);
  });

  it.each(invalidPositiveU64Values)("rejects invalid seed amount %s", (amountMist) => {
    expect(() =>
      buildMsuiAdminSeedMintTransaction({
        packageId,
        adminCapId,
        reserveStateId,
        treasuryVaultId,
        amountMist,
        seedRateMsuiPerSui: 1_000n,
        recipient,
      }),
    ).toThrow(RangeError);
  });

  it.each(invalidPositiveU64Values)("rejects invalid seed rate %s", (seedRateMsuiPerSui) => {
    expect(() =>
      buildMsuiAdminSeedMintTransaction({
        packageId,
        adminCapId,
        reserveStateId,
        treasuryVaultId,
        amountMist: 5_000_000_000n,
        seedRateMsuiPerSui,
        recipient,
      }),
    ).toThrow(RangeError);
  });
});

describe("buildFundSftRewardPoolTransaction", () => {
  it("splits payment from gas and passes admin, state, treasury, and payment", () => {
    const tx = buildFundSftRewardPoolTransaction({
      packageId,
      adminCapId,
      reserveStateId,
      treasuryVaultId,
      amountMist: 3_000_000_000n,
    });
    const data = transactionData(tx);

    expect(objectIds(tx)).toEqual([adminCapId, reserveStateId, treasuryVaultId]);
    expect(pureU64Values(tx)).toEqual([3_000_000_000n]);
    expect(data.commands).toEqual([
      {
        SplitCoins: {
          coin: { GasCoin: true, $kind: "GasCoin" },
          amounts: [{ Input: 0, type: "pure", $kind: "Input" }],
        },
        $kind: "SplitCoins",
      },
      {
        MoveCall: {
          package: packageId,
          module: "msui",
          function: "fund_sft_reward_pool",
          typeArguments: [],
          arguments: [
            { Input: 1, type: "object", $kind: "Input" },
            { Input: 2, type: "object", $kind: "Input" },
            { Input: 3, type: "object", $kind: "Input" },
            { NestedResult: [0, 0], $kind: "NestedResult" },
          ],
        },
        $kind: "MoveCall",
      },
    ]);
  });

  it.each(invalidPositiveU64Values)("rejects invalid reward pool amount %s", (amountMist) => {
    expect(() =>
      buildFundSftRewardPoolTransaction({
        packageId,
        adminCapId,
        reserveStateId,
        treasuryVaultId,
        amountMist,
      }),
    ).toThrow(RangeError);
  });
});

describe("buildBurnSftForMsuiTransaction", () => {
  it("passes ReserveState, SFT, and BurnPermit to msui::burn_sft_for_msui", () => {
    const tx = buildBurnSftForMsuiTransaction({
      packageId,
      reserveStateId,
      sftId,
      burnPermitId,
    });
    const data = transactionData(tx);

    expect(objectIds(tx)).toEqual([reserveStateId, sftId, burnPermitId]);
    expect(data.commands).toEqual([
      {
        MoveCall: {
          package: packageId,
          module: "msui",
          function: "burn_sft_for_msui",
          typeArguments: [],
          arguments: [
            { Input: 0, type: "object", $kind: "Input" },
            { Input: 1, type: "object", $kind: "Input" },
            { Input: 2, type: "object", $kind: "Input" },
          ],
        },
        $kind: "MoveCall",
      },
    ]);
  });
});

describe("buildCreateVoterMintPassTransaction", () => {
  it("passes AdminCap, owner, and cap to msui::create_voter_mint_pass", () => {
    const tx = buildCreateVoterMintPassTransaction({
      packageId,
      adminCapId,
      owner,
      capMist: 7_000_000_000n,
    });
    const data = transactionData(tx);

    expect(objectIds(tx)).toEqual([adminCapId]);
    expect(pureU64Values(tx)).toEqual([7_000_000_000n]);
    expect(data.commands).toEqual([
      {
        MoveCall: {
          package: packageId,
          module: "msui",
          function: "create_voter_mint_pass",
          typeArguments: [],
          arguments: [
            { Input: 0, type: "object", $kind: "Input" },
            { Input: 1, type: "pure", $kind: "Input" },
            { Input: 2, type: "pure", $kind: "Input" },
          ],
        },
        $kind: "MoveCall",
      },
    ]);
  });

  it.each(invalidPositiveU64Values)("rejects invalid voter pass cap %s", (capMist) => {
    expect(() =>
      buildCreateVoterMintPassTransaction({
        packageId,
        adminCapId,
        owner,
        capMist,
      }),
    ).toThrow(RangeError);
  });
});

describe("buildMintWithVoterPassTransaction", () => {
  it("splits payment from gas and passes state, treasury, pass, and payment", () => {
    const tx = buildMintWithVoterPassTransaction({
      packageId,
      reserveStateId,
      treasuryVaultId,
      voterMintPassId,
      amountMist: 4_000_000_000n,
    });
    const data = transactionData(tx);

    expect(objectIds(tx)).toEqual([reserveStateId, treasuryVaultId, voterMintPassId]);
    expect(pureU64Values(tx)).toEqual([4_000_000_000n]);
    expect(data.commands).toEqual([
      {
        SplitCoins: {
          coin: { GasCoin: true, $kind: "GasCoin" },
          amounts: [{ Input: 0, type: "pure", $kind: "Input" }],
        },
        $kind: "SplitCoins",
      },
      {
        MoveCall: {
          package: packageId,
          module: "msui",
          function: "mint_with_voter_pass",
          typeArguments: [],
          arguments: [
            { Input: 1, type: "object", $kind: "Input" },
            { Input: 2, type: "object", $kind: "Input" },
            { Input: 3, type: "object", $kind: "Input" },
            { NestedResult: [0, 0], $kind: "NestedResult" },
          ],
        },
        $kind: "MoveCall",
      },
    ]);
  });

  it.each(invalidPositiveU64Values)("rejects invalid voter pass mint amount %s", (amountMist) => {
    expect(() =>
      buildMintWithVoterPassTransaction({
        packageId,
        reserveStateId,
        treasuryVaultId,
        voterMintPassId,
        amountMist,
      }),
    ).toThrow(RangeError);
  });
});
