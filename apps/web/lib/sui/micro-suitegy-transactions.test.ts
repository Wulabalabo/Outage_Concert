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
});
