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
    const now = new Date();
    const message = createVoteMessage({
      pollId: CHAPTER_2_POLL_ID,
      optionId: "emergency_control_room",
      walletAddress: "0xabc",
      nonce: "nonce-1",
      issuedAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + 60_000).toISOString(),
    });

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
});