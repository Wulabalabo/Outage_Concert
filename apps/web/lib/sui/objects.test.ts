import { describe, expect, it } from "vitest";
import {
  findOwnedBurnPermitForSft,
  findOwnedOutageSft,
  objectOwnedByAddress,
  ownsObjectId,
  parseBurnPermitObject,
  parseMintConfigObject,
  parseOutageSftObject,
} from "./objects";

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

describe("parseOutageSftObject", () => {
  it("parses an owned OutageSft from gRPC json", () => {
    const parsed = parseOutageSftObject({
      object: {
        objectId: "0xsft",
        json: {
          name: "Outage Genesis",
          description: "Soulbound outage proof.",
          image_url: "https://sui-outage-images.mindfrog.xyz/nft.png",
          serial: "7",
        },
      },
    });

    expect(parsed).toEqual({
      objectId: "0xsft",
      name: "Outage Genesis",
      description: "Soulbound outage proof.",
      imageUrl: "https://sui-outage-images.mindfrog.xyz/nft.png",
      serial: 7,
    });
  });

  it("returns null for malformed SFT objects", () => {
    expect(parseOutageSftObject({ object: { objectId: "0xsft", json: { name: "Outage" } } })).toBeNull();
  });
});

describe("findOwnedOutageSft", () => {
  it("returns the first parseable owned SFT", () => {
    expect(
      findOwnedOutageSft([
        { object: { objectId: "0xbroken", json: { name: "Broken" } } },
        {
          object: {
            objectId: "0xsft",
            json: {
              name: "Outage Genesis",
              description: "Soulbound outage proof.",
              image_url: "https://sui-outage-images.mindfrog.xyz/nft.png",
              serial: "7",
            },
          },
        },
      ]),
    ).toMatchObject({ objectId: "0xsft", serial: 7 });
  });
});

describe("parseBurnPermitObject", () => {
  it("parses an owned BurnPermit from gRPC json", () => {
    const parsed = parseBurnPermitObject({
      object: {
        objectId: "0xpermit",
        json: {
          sft_id: "0xsft",
          owner: "0xOwner",
        },
      },
    });

    expect(parsed).toEqual({
      objectId: "0xpermit",
      owner: "0xOwner",
      sftId: "0xsft",
    });
  });

  it("parses wrapped SFT ids from Move object fields", () => {
    const parsed = parseBurnPermitObject({
      data: {
        objectId: "0xpermit",
        content: {
          dataType: "moveObject",
          fields: {
            sft_id: { id: "0xsft" },
            owner: "0xowner",
          },
        },
      },
    });

    expect(parsed).toMatchObject({ objectId: "0xpermit", sftId: "0xsft" });
  });

  it("returns null for malformed burn permits", () => {
    expect(parseBurnPermitObject({ object: { objectId: "0xpermit", json: { sft_id: "0xsft" } } })).toBeNull();
  });
});

describe("findOwnedBurnPermitForSft", () => {
  it("returns a permit matching the owned SFT and wallet owner", () => {
    expect(
      findOwnedBurnPermitForSft(
        [
          { object: { objectId: "0xwrong", json: { sft_id: "0xother", owner: "0xowner" } } },
          { object: { objectId: "0xpermit", json: { sft_id: "0xsft", owner: "0xOwner" } } },
        ],
        "0xsft",
        "0xowner",
      ),
    ).toEqual({
      objectId: "0xpermit",
      owner: "0xOwner",
      sftId: "0xsft",
    });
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

  it("detects a Sui JSON-RPC address owner", () => {
    expect(
      objectOwnedByAddress(
        {
          data: {
            owner: {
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
