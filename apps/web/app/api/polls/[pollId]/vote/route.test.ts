import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHAPTER_2_POLL_ID } from "@/lib/polls/config";
import { createVoteMessage } from "@/lib/polls/signing";
import { POST } from "./route";

const mocks = vi.hoisted(() => ({
  verifyPersonalMessageSignature: vi.fn().mockResolvedValue({
    toSuiAddress: () => "0xabc",
  }),
  getVotesDb: vi.fn(() => ({ db: true })),
  recordVote: vi.fn(),
  createServerSuiClient: vi.fn(() => ({ client: true })),
  walletHasOutageSft: vi.fn().mockResolvedValue(true),
}));

vi.mock("@mysten/sui/verify", () => ({
  verifyPersonalMessageSignature: mocks.verifyPersonalMessageSignature,
}));

vi.mock("@/lib/sui/config", () => ({
  dappConfig: {
    isConfigured: true,
    network: "testnet",
    packageId: "0xpackage",
    mintConfigId: "0xconfig",
    adminCapId: "0xadmin",
    defaultMintImagePath: "nft.png",
    missing: [],
  },
}));

vi.mock("@/lib/server/d1", () => ({
  getVotesDb: mocks.getVotesDb,
}));

vi.mock("@/lib/server/vote-store", () => ({
  recordVote: mocks.recordVote,
}));

vi.mock("@/lib/server/holder", () => ({
  createServerSuiClient: mocks.createServerSuiClient,
  walletHasOutageSft: mocks.walletHasOutageSft,
}));

function createRequest(body: unknown) {
  return new Request(`https://example.test/api/polls/${CHAPTER_2_POLL_ID}/vote`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

function createContext(pollId = CHAPTER_2_POLL_ID) {
  return {
    params: Promise.resolve({ pollId }),
  };
}

function createValidVoteMessage(walletAddress = "0xabc") {
  const now = new Date();

  return createVoteMessage({
    pollId: CHAPTER_2_POLL_ID,
    optionId: "emergency_control_room",
    walletAddress,
    nonce: "nonce-1",
    issuedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + 60_000).toISOString(),
  });
}

describe("POST /api/polls/[pollId]/vote", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-06-04T00:00:00.000Z") });
    vi.clearAllMocks();
    mocks.verifyPersonalMessageSignature.mockResolvedValue({
      toSuiAddress: () => "0xabc",
    });
    mocks.walletHasOutageSft.mockResolvedValue(true);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("records holder votes with weight 100", async () => {
    const message = createValidVoteMessage();

    const response = await POST(createRequest({ message, signature: "signature" }), createContext());
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json).toMatchObject({
      ok: true,
      pollId: CHAPTER_2_POLL_ID,
      optionId: "emergency_control_room",
      walletAddress: "0xabc",
      weight: 100,
      hasSft: true,
    });
    expect(mocks.recordVote).toHaveBeenCalledWith(
      { db: true },
      expect.objectContaining({
        pollId: CHAPTER_2_POLL_ID,
        walletAddress: "0xabc",
        optionId: "emergency_control_room",
        weight: 100,
        hasSft: true,
        signature: "signature",
        signedMessage: message,
      }),
    );
  });

  it("returns 400 when message or signature is missing", async () => {
    const response = await POST(createRequest({ message: "only-message" }), createContext());

    await expect(response.json()).resolves.toEqual({
      error: "Vote message and signature are required.",
    });
    expect(response.status).toBe(400);
    expect(mocks.recordVote).not.toHaveBeenCalled();
  });

  it("returns 400 when the vote message is invalid", async () => {
    const response = await POST(
      createRequest({ message: "not-json", signature: "signature" }),
      createContext(),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Vote message is not valid JSON.",
    });
    expect(mocks.recordVote).not.toHaveBeenCalled();
  });

  it("returns 401 when signature verification fails", async () => {
    mocks.verifyPersonalMessageSignature.mockRejectedValue(new Error("bad signature"));

    const response = await POST(
      createRequest({ message: createValidVoteMessage(), signature: "signature" }),
      createContext(),
    );

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({
      error: "Vote signature is invalid.",
    });
    expect(mocks.recordVote).not.toHaveBeenCalled();
  });

  it("returns 401 when signer wallet does not match vote message", async () => {
    mocks.verifyPersonalMessageSignature.mockResolvedValue({
      toSuiAddress: () => "0xdef",
    });

    const response = await POST(
      createRequest({ message: createValidVoteMessage("0xabc"), signature: "signature" }),
      createContext(),
    );

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({
      error: "Signature wallet does not match vote message.",
    });
    expect(mocks.recordVote).not.toHaveBeenCalled();
  });

  it("records non-holder votes with weight 1", async () => {
    mocks.walletHasOutageSft.mockResolvedValue(false);

    const response = await POST(
      createRequest({ message: createValidVoteMessage(), signature: "signature" }),
      createContext(),
    );
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json).toMatchObject({
      ok: true,
      walletAddress: "0xabc",
      weight: 1,
      hasSft: false,
    });
    expect(mocks.recordVote).toHaveBeenCalledWith(
      { db: true },
      expect.objectContaining({
        walletAddress: "0xabc",
        weight: 1,
        hasSft: false,
      }),
    );
  });
});
