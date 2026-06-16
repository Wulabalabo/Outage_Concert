import { describe, expect, it } from "vitest";
import {
  buildMsuiMintTransaction,
  buildSetMsuiMintEnabledTransaction,
  buildSetMsuiMintRateTransaction,
  msuiMintTarget,
  msuiSetMintEnabledTarget,
  msuiSetMintRateTarget,
} from "./micro-suitegy-transactions";

const packageId = "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const reserveStateId = "0x1111111111111111111111111111111111111111111111111111111111111111";
const treasuryVaultId = "0x2222222222222222222222222222222222222222222222222222222222222222";
const adminCapId = "0x3333333333333333333333333333333333333333333333333333333333333333";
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
