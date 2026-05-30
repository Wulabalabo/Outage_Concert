import { describe, expect, it } from "vitest";
import { objectOwnedByAddress, ownsObjectId, parseMintConfigObject } from "./objects";

describe("parseMintConfigObject", () => {
  it("parses Sui move object fields into UI config", () => {
    const parsed = parseMintConfigObject({
      data: {
        content: {
          dataType: "moveObject",
          fields: {
            name: "Sui Outage #3",
            description: "Mint your outage record.",
            mint_enabled: true,
            mint_count: "10",
            max_mint_count: "42",
          },
        },
      },
    });

    expect(parsed).toEqual({
      name: "Sui Outage #3",
      description: "Mint your outage record.",
      mintEnabled: true,
      mintCount: 10,
      maxMintCount: 42,
    });
  });

  it("parses Sui gRPC json object fields into UI config", () => {
    const parsed = parseMintConfigObject({
      object: {
        json: {
          name: "Sui Outage #4",
          description: "Mint the next outage record.",
          mint_enabled: false,
          mint_count: "3",
          max_mint_count: "10000",
        },
      },
    });

    expect(parsed).toEqual({
      name: "Sui Outage #4",
      description: "Mint the next outage record.",
      mintEnabled: false,
      mintCount: 3,
      maxMintCount: 10000,
    });
  });

  it("returns null for a malformed object response", () => {
    expect(parseMintConfigObject({ data: { content: { dataType: "package" } } })).toBeNull();
  });
});

describe("ownsObjectId", () => {
  it("detects ownership of a configured object id", () => {
    expect(
      ownsObjectId(
        [
          { data: { objectId: "0xabc" } },
          { objectId: "0xdef" },
        ],
        "0xdef",
      ),
    ).toBe(true);
  });

  it("returns false when the object id is absent", () => {
    expect(ownsObjectId([{ data: { objectId: "0xabc" } }], "0xdef")).toBe(false);
  });
});

describe("objectOwnedByAddress", () => {
  it("detects a Sui gRPC address owner", () => {
    expect(
      objectOwnedByAddress(
        {
          object: {
            owner: {
              $kind: "AddressOwner",
              AddressOwner: "0xABC",
            },
          },
        },
        "0xabc",
      ),
    ).toBe(true);
  });

  it("returns false for non-address owners", () => {
    expect(
      objectOwnedByAddress(
        {
          object: {
            owner: {
              $kind: "Shared",
              Shared: { initialSharedVersion: "1" },
            },
          },
        },
        "0xabc",
      ),
    ).toBe(false);
  });
});
