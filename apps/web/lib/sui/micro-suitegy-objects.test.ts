import { describe, expect, it } from "vitest";
import {
  findOwnedMsuiCoinBalance,
  formatMsuiBaseUnits,
  msuiCoinType,
  parseReserveStateObject,
  parseTreasuryVaultObject,
} from "./micro-suitegy-objects";

const packageId = "0xabc";
const coinType = `${packageId}::msui::MSUI`;

describe("msuiCoinType", () => {
  it("builds the MSUI coin type from the package id", () => {
    expect(msuiCoinType("0xabc")).toBe("0xabc::msui::MSUI");
  });
});

describe("parseReserveStateObject", () => {
  const reserveStateObject = {
    data: {
      objectId: "0xreserve",
      content: {
        dataType: "moveObject",
        type: `${packageId}::msui::ReserveState`,
        fields: {
          mint_enabled: true,
          mint_rate_msui_per_sui: "1500",
          min_mint_mist: "1000000000",
          max_supply_base_units: "21000000000000000000",
          total_minted_base_units: "1500000000",
          total_burned_for_signal_base_units: "250000000",
          redeem_status: "1",
          risk_sleeve_status: 2,
          governance_mode: "3",
        },
      },
    },
  };

  it("parses a JSON-RPC ReserveState move object", () => {
    expect(parseReserveStateObject(reserveStateObject, packageId)).toEqual({
      objectId: "0xreserve",
      mintEnabled: true,
      mintRateMsuiPerSui: 1500,
      minMintMist: 1_000_000_000n,
      maxSupplyBaseUnits: 21_000_000_000_000_000_000n,
      totalMintedBaseUnits: 1_500_000_000n,
      totalBurnedForSignalBaseUnits: 250_000_000n,
      redeemStatus: 1,
      riskSleeveStatus: 2,
      governanceMode: 3,
    });
  });

  it("rejects the wrong object type", () => {
    expect(
      parseReserveStateObject(
        {
          ...reserveStateObject,
          data: {
            ...reserveStateObject.data,
            content: {
              ...reserveStateObject.data.content,
              type: `${packageId}::other::ReserveState`,
            },
          },
        },
        packageId,
      ),
    ).toBeNull();
  });

  it("rejects malformed reserve values", () => {
    expect(
      parseReserveStateObject(
        {
          ...reserveStateObject,
          data: {
            ...reserveStateObject.data,
            content: {
              ...reserveStateObject.data.content,
              fields: {
                ...reserveStateObject.data.content.fields,
                max_supply_base_units: "not-a-number",
              },
            },
          },
        },
        packageId,
      ),
    ).toBeNull();
  });

  it.each(["-1", "1.5", "0x10", "1e3", "9007199254740992"])(
    "rejects malformed small integer value %s",
    (value) => {
      expect(
        parseReserveStateObject(
          {
            ...reserveStateObject,
            data: {
              ...reserveStateObject.data,
              content: {
                ...reserveStateObject.data.content,
                fields: {
                  ...reserveStateObject.data.content.fields,
                  mint_rate_msui_per_sui: value,
                },
              },
            },
          },
          packageId,
        ),
      ).toBeNull();
    },
  );

  it("rejects u8 status values outside bounds", () => {
    expect(
      parseReserveStateObject(
        {
          ...reserveStateObject,
          data: {
            ...reserveStateObject.data,
            content: {
              ...reserveStateObject.data.content,
              fields: {
                ...reserveStateObject.data.content.fields,
                redeem_status: "256",
              },
            },
          },
        },
        packageId,
      ),
    ).toBeNull();
  });
});

describe("parseTreasuryVaultObject", () => {
  it("parses a TreasuryVault gRPC json object with flexible balance shapes", () => {
    const parsed = parseTreasuryVaultObject(
      {
        object: {
          objectId: "0xvault",
          json: {
            type: `${packageId}::msui::TreasuryVault`,
            balance: { value: "12000000000" },
            total_sui_received_mist: "20000000000",
            total_sui_withdrawn_mist: 3_000_000_000,
            reserved_sui_mist: { fields: { value: "4000000000" } },
            deployed_sui_mist: "5000000000",
          },
        },
      },
      packageId,
    );

    expect(parsed).toEqual({
      objectId: "0xvault",
      balanceMist: 12_000_000_000n,
      totalSuiReceivedMist: 20_000_000_000n,
      totalSuiWithdrawnMist: 3_000_000_000n,
      reservedSuiMist: 4_000_000_000n,
      deployedSuiMist: 5_000_000_000n,
    });
  });

  it("rejects malformed treasury values", () => {
    expect(
      parseTreasuryVaultObject(
        {
          object: {
            objectId: "0xvault",
            json: {
              type: `${packageId}::msui::TreasuryVault`,
              balance: "1",
              total_sui_received_mist: "2",
              total_sui_withdrawn_mist: "3",
              reserved_sui_mist: "4",
              deployed_sui_mist: null,
            },
          },
        },
        packageId,
      ),
    ).toBeNull();
  });

  it("rejects negative bigint values", () => {
    expect(
      parseTreasuryVaultObject(
        {
          object: {
            objectId: "0xvault",
            json: {
              type: `${packageId}::msui::TreasuryVault`,
              balance: -1n,
              total_sui_received_mist: "2",
              total_sui_withdrawn_mist: "3",
              reserved_sui_mist: "4",
              deployed_sui_mist: "5",
            },
          },
        },
        packageId,
      ),
    ).toBeNull();
  });
});

describe("findOwnedMsuiCoinBalance", () => {
  it("sums balances from owned MSUI coin objects", () => {
    expect(
      findOwnedMsuiCoinBalance(
        [
          {
            data: {
              content: {
                dataType: "moveObject",
                type: `0x2::coin::Coin<${coinType}>`,
                fields: { balance: "1000000000" },
              },
            },
          },
          {
            object: {
              json: {
                type: `0x2::coin::Coin<${coinType}>`,
                balance: { value: "2500000000" },
              },
            },
          },
          {
            object: {
              json: {
                type: `0x2::coin::Coin<0xwrong::msui::MSUI>`,
                balance: "9999999999",
              },
            },
          },
        ],
        coinType,
      ),
    ).toBe(3_500_000_000n);
  });

  it("returns zero when no MSUI coin objects are found", () => {
    expect(findOwnedMsuiCoinBalance([{ object: { json: { balance: "1" } } }], coinType)).toBe(0n);
  });

  it("returns null when a matching MSUI coin has malformed balance", () => {
    expect(
      findOwnedMsuiCoinBalance(
        [
          {
            object: {
              json: {
                type: `0x2::coin::Coin<0xwrong::msui::MSUI>`,
                balance: "not-a-number",
              },
            },
          },
          {
            object: {
              json: {
                type: `0x2::coin::Coin<${coinType}>`,
                balance: "not-a-number",
              },
            },
          },
        ],
        coinType,
      ),
    ).toBeNull();
  });
});

describe("formatMsuiBaseUnits", () => {
  it("formats base units with 9 decimals without floating point", () => {
    expect(formatMsuiBaseUnits(1_000_000_000n)).toBe("1");
    expect(formatMsuiBaseUnits(1_500_000_000n)).toBe("1.5");
    expect(formatMsuiBaseUnits(0n)).toBe("0");
  });

  it("rejects negative base units", () => {
    expect(() => formatMsuiBaseUnits(-1n)).toThrow(RangeError);
  });
});
