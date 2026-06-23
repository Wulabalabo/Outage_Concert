import { describe, expect, it } from "vitest";
import {
  findOwnedMsuiCoinBalance,
  formatMsuiBaseUnits,
  msuiCoinType,
  parseReserveStateObject,
  parseTreasuryVaultObject,
  parseVoterMintPassObject,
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
          mint_phase: "4",
          mint_rate_msui_per_sui: "1500",
          min_mint_mist: "1000000000",
          active_window_rate_msui_per_sui: "1750",
          active_window_cap_mist: "50000000000",
          active_window_minted_mist: "7000000000",
          max_supply_base_units: "21000000000000000000",
          total_minted_base_units: "1500000000",
          total_burned_for_signal_base_units: "250000000",
          redeem_status: "1",
          risk_sleeve_status: 2,
          governance_mode: "3",
          sft_reward_enabled: false,
          sft_reward_sui_equivalent_mist: "100000000",
          sft_reward_rate_msui_per_sui: "250",
          sft_reward_sponsored_mist: "300000000",
          sft_reward_claimed_count: "2",
          sft_reward_max_claim_count: "100",
        },
      },
    },
  };

  it("parses a JSON-RPC ReserveState move object", () => {
    expect(parseReserveStateObject(reserveStateObject, packageId)).toEqual({
      objectId: "0xreserve",
      mintEnabled: true,
      mintPhase: 4,
      mintRateMsuiPerSui: 1500,
      minMintMist: 1_000_000_000n,
      activeWindowRateMsuiPerSui: 1750,
      activeWindowCapMist: 50_000_000_000n,
      activeWindowMintedMist: 7_000_000_000n,
      maxSupplyBaseUnits: 21_000_000_000_000_000_000n,
      totalMintedBaseUnits: 1_500_000_000n,
      totalBurnedForSignalBaseUnits: 250_000_000n,
      redeemStatus: 1,
      riskSleeveStatus: 2,
      governanceMode: 3,
      sftRewardEnabled: false,
      sftRewardSuiEquivalentMist: 100_000_000n,
      sftRewardRateMsuiPerSui: 250,
      sftRewardSponsoredMist: 300_000_000n,
      sftRewardClaimedCount: 2n,
      sftRewardMaxClaimCount: 100n,
    });
  });

  it("parses a Sui gRPC ReserveState object with type outside json fields", () => {
    expect(
      parseReserveStateObject(
        {
          object: {
            objectId: "0xreserve-grpc",
            type: `${packageId}::msui::ReserveState`,
            json: {
              mint_enabled: false,
              mint_phase: 0,
              mint_rate_msui_per_sui: "1000",
              min_mint_mist: "100000000",
              active_window_rate_msui_per_sui: "1000",
              active_window_cap_mist: "0",
              active_window_minted_mist: "0",
              max_supply_base_units: "1000000000000000000",
              total_minted_base_units: "0",
              total_burned_for_signal_base_units: "0",
              redeem_status: 0,
              risk_sleeve_status: 0,
              governance_mode: 0,
              sft_reward_enabled: false,
              sft_reward_sui_equivalent_mist: "100000000",
              sft_reward_rate_msui_per_sui: "1000",
              sft_reward_sponsored_mist: "0",
              sft_reward_claimed_count: "0",
              sft_reward_max_claim_count: "0",
            },
          },
        },
        packageId,
      ),
    ).toEqual({
      objectId: "0xreserve-grpc",
      mintEnabled: false,
      mintPhase: 0,
      mintRateMsuiPerSui: 1000,
      minMintMist: 100_000_000n,
      activeWindowRateMsuiPerSui: 1000,
      activeWindowCapMist: 0n,
      activeWindowMintedMist: 0n,
      maxSupplyBaseUnits: 1_000_000_000_000_000_000n,
      totalMintedBaseUnits: 0n,
      totalBurnedForSignalBaseUnits: 0n,
      redeemStatus: 0,
      riskSleeveStatus: 0,
      governanceMode: 0,
      sftRewardEnabled: false,
      sftRewardSuiEquivalentMist: 100_000_000n,
      sftRewardRateMsuiPerSui: 1000,
      sftRewardSponsoredMist: 0n,
      sftRewardClaimedCount: 0n,
      sftRewardMaxClaimCount: 0n,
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

  it("rejects malformed new reserve phase and reward/window values", () => {
    for (const [field, value] of [
      ["mint_phase", "256"],
      ["active_window_rate_msui_per_sui", "9007199254740992"],
      ["sft_reward_sponsored_mist", "-1"],
    ] as const) {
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
                  [field]: value,
                },
              },
            },
          },
          packageId,
        ),
      ).toBeNull();
    }
  });
});

describe("parseVoterMintPassObject", () => {
  const voterMintPassObject = {
    data: {
      objectId: "0xpass",
      content: {
        dataType: "moveObject",
        type: `${packageId}::msui::VoterMintPass`,
        fields: {
          owner: "0xowner",
          cap_mist: "10000000000",
          used_mist: "2500000000",
        },
      },
    },
  };

  it("parses a JSON-RPC VoterMintPass move object", () => {
    expect(parseVoterMintPassObject(voterMintPassObject, packageId)).toEqual({
      objectId: "0xpass",
      owner: "0xowner",
      capMist: 10_000_000_000n,
      usedMist: 2_500_000_000n,
    });
  });

  it("parses a gRPC json VoterMintPass object", () => {
    expect(
      parseVoterMintPassObject(
        {
          object: {
            objectId: "0xpass-json",
            json: {
              type: `${packageId}::msui::VoterMintPass`,
              owner: "0xowner",
              cap_mist: { value: "12000000000" },
              used_mist: { fields: { value: "3000000000" } },
            },
          },
        },
        packageId,
      ),
    ).toEqual({
      objectId: "0xpass-json",
      owner: "0xowner",
      capMist: 12_000_000_000n,
      usedMist: 3_000_000_000n,
    });
  });

  it("rejects the wrong object type", () => {
    expect(
      parseVoterMintPassObject(
        {
          ...voterMintPassObject,
          data: {
            ...voterMintPassObject.data,
            content: {
              ...voterMintPassObject.data.content,
              type: `${packageId}::msui::ReserveState`,
            },
          },
        },
        packageId,
      ),
    ).toBeNull();
  });

  it.each([
    ["owner", 42],
    ["cap_mist", "not-a-number"],
    ["used_mist", "-1"],
  ] as const)("rejects malformed %s", (field, value) => {
    expect(
      parseVoterMintPassObject(
        {
          ...voterMintPassObject,
          data: {
            ...voterMintPassObject.data,
            content: {
              ...voterMintPassObject.data.content,
              fields: {
                ...voterMintPassObject.data.content.fields,
                [field]: value,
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
  it("parses a Sui gRPC TreasuryVault object with type outside json fields", () => {
    const parsed = parseTreasuryVaultObject(
      {
        object: {
          objectId: "0xvault-grpc",
          type: `${packageId}::msui::TreasuryVault`,
          json: {
            balance: "0",
            total_sui_received_mist: "0",
            total_sui_withdrawn_mist: "0",
            reserved_sui_mist: "0",
            deployed_sui_mist: "0",
          },
        },
      },
      packageId,
    );

    expect(parsed).toEqual({
      objectId: "0xvault-grpc",
      balanceMist: 0n,
      totalSuiReceivedMist: 0n,
      totalSuiWithdrawnMist: 0n,
      reservedSuiMist: 0n,
      deployedSuiMist: 0n,
    });
  });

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
