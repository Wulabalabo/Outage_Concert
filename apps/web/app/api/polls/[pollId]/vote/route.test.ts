import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHAPTER_2_POLL_ID, MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID } from "@/lib/polls/config";
import { createProposalSignalVoteMessage, createVoteMessage } from "@/lib/polls/signing";
import { POST } from "./route";

const mocks = vi.hoisted(() => ({
  verifyPersonalMessageSignature: vi.fn().mockResolvedValue({
    toSuiAddress: () => "0xabc",
  }),
  getVotesDb: vi.fn(() => ({ db: true })),
  getPollAdminState: vi.fn().mockResolvedValue(null),
  listEffectiveSignalVotes: vi.fn().mockResolvedValue([
    {
      optionId: "continue_accumulation",
      walletAddress: "0xabc",
      weight: 100,
      hasSft: true,
    },
  ]),
  recordSignalVote: vi.fn(),
  recordVote: vi.fn(),
  createServerSuiClient: vi.fn(() => ({ client: true })),
  walletHasMsui: vi.fn().mockResolvedValue(true),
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

vi.mock("@/lib/sui/micro-suitegy-config", () => ({
  microSuitegyConfig: {
    isConfigured: true,
    network: "testnet",
    packageId: "0xmsui",
    reserveStateId: "0xreserve",
    treasuryVaultId: "0xvault",
    adminCapId: "0xmsui-admin",
    msuiCoinType: "0xmsui::msui::MSUI",
    missing: [],
  },
}));

vi.mock("@/lib/server/d1", () => ({
  getVotesDb: mocks.getVotesDb,
}));

vi.mock("@/lib/server/vote-store", () => ({
  aggregateSignalVotes: (votes: Array<{ hasSft: boolean; optionId: string; weight: number }>) => {
    const results = {
      byOption: {} as Record<string, { holderVoteCount: number; publicVoteCount: number; rawVoteCount: number; weightedVoteCount: number }>,
      totalHolderVotes: 0,
      totalPublicVotes: 0,
      totalRawVotes: 0,
      totalWeightedVotes: 0,
    };

    for (const vote of votes) {
      const option = results.byOption[vote.optionId] ?? {
        holderVoteCount: 0,
        publicVoteCount: 0,
        rawVoteCount: 0,
        weightedVoteCount: 0,
      };

      option.rawVoteCount += 1;
      option.weightedVoteCount += vote.weight;
      if (vote.hasSft) {
        option.holderVoteCount += 1;
        results.totalHolderVotes += 1;
      } else {
        option.publicVoteCount += 1;
        results.totalPublicVotes += 1;
      }
      results.totalRawVotes += 1;
      results.totalWeightedVotes += vote.weight;
      results.byOption[vote.optionId] = option;
    }

    return results;
  },
  getPollAdminState: mocks.getPollAdminState,
  isDuplicateVoteError: (error: unknown) =>
    error instanceof Error && error.name === "DuplicateVoteError",
  listEffectiveSignalVotes: mocks.listEffectiveSignalVotes,
  recordSignalVote: mocks.recordSignalVote,
  recordVote: mocks.recordVote,
}));

vi.mock("@/lib/server/holder", () => ({
  createServerSuiClient: mocks.createServerSuiClient,
  walletHasMsui: mocks.walletHasMsui,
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

function createFutureIssuedVoteMessage(walletAddress = "0xabc") {
  return createVoteMessage({
    pollId: CHAPTER_2_POLL_ID,
    optionId: "emergency_control_room",
    walletAddress,
    nonce: "nonce-future",
    issuedAt: "2026-06-04T00:10:00.000Z",
    expiresAt: "2026-06-04T00:15:00.000Z",
  });
}

function createValidProposalSignalMessage(walletAddress = "0xabc") {
  const now = new Date();

  return createProposalSignalVoteMessage({
    proposalId: MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID,
    optionId: "continue_accumulation",
    walletAddress,
    nonce: "proposal-nonce-1",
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
    mocks.walletHasMsui.mockResolvedValue(true);
    mocks.walletHasOutageSft.mockResolvedValue(true);
    mocks.getPollAdminState.mockResolvedValue(null);
    mocks.listEffectiveSignalVotes.mockResolvedValue([
      {
        optionId: "continue_accumulation",
        walletAddress: "0xabc",
        weight: 100,
        hasSft: true,
      },
    ]);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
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
        nonce: "nonce-1",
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

  it("returns 400 when the signed message was issued in the future", async () => {
    const response = await POST(
      createRequest({ message: createFutureIssuedVoteMessage(), signature: "signature" }),
      createContext(),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Vote signature issued in the future.",
    });
    expect(mocks.recordVote).not.toHaveBeenCalled();
  });

  it("returns 400 when the request option does not match the signed option", async () => {
    const response = await POST(
      createRequest({
        optionId: "beg_for_liquidity",
        message: createValidVoteMessage(),
        signature: "signature",
      }),
      createContext(),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Request option does not match signed vote message.",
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

  it("returns 503 when holder verification fails", async () => {
    mocks.walletHasOutageSft.mockRejectedValueOnce(new Error("Sui RPC offline"));

    const response = await POST(
      createRequest({ message: createValidVoteMessage(), signature: "signature" }),
      createContext(),
    );

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      error: "Failed to verify holder status.",
    });
    expect(mocks.recordVote).not.toHaveBeenCalled();
  });

  it("returns 409 when a signed nonce was already used", async () => {
    mocks.recordVote.mockRejectedValueOnce(
      Object.assign(new Error("Vote nonce has already been used."), { name: "DuplicateVoteError" }),
    );

    const response = await POST(
      createRequest({ message: createValidVoteMessage(), signature: "signature" }),
      createContext(),
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: "Vote nonce has already been used.",
    });
  });

  it("returns 500 when D1 write fails", async () => {
    mocks.recordVote.mockRejectedValueOnce(new Error("D1 write failed"));

    const response = await POST(
      createRequest({ message: createValidVoteMessage(), signature: "signature" }),
      createContext(),
    );

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      error: "Failed to record vote.",
    });
  });

  it("returns 404 for unknown polls", async () => {
    const response = await POST(
      createRequest({ message: createValidVoteMessage(), signature: "signature" }),
      createContext("unknown-poll"),
    );

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: "Poll not found.",
    });
    expect(mocks.recordVote).not.toHaveBeenCalled();
  });

  it("returns 409 when the poll is closed", async () => {
    vi.stubEnv("NEXT_PUBLIC_CHAPTER_2_POLL_CLOSES_AT", "2026-06-03T00:00:00.000Z");

    const response = await POST(
      createRequest({ message: createValidVoteMessage(), signature: "signature" }),
      createContext(),
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: "Poll is closed.",
    });
    expect(mocks.recordVote).not.toHaveBeenCalled();
  });

  it("returns 409 when an admin closed the poll before the static deadline", async () => {
    mocks.getPollAdminState.mockResolvedValueOnce({
      closedAt: "2026-06-04T00:00:00.000Z",
      isClosed: true,
      reopenedAt: null,
      updatedAt: "2026-06-04T00:00:00.000Z",
      updatedBy: "0xadmin",
    });

    const response = await POST(
      createRequest({ message: createValidVoteMessage(), signature: "signature" }),
      createContext(),
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: "Poll is closed.",
    });
    expect(mocks.recordVote).not.toHaveBeenCalled();
  });

  it("records configured proposal signal votes with server-defined holder weight and aggregate results", async () => {
    const message = createValidProposalSignalMessage();

    const response = await POST(
      createRequest({ message, signature: "signature" }),
      createContext(MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID),
    );
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json).toMatchObject({
      ok: true,
      proposalId: MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID,
      optionId: "continue_accumulation",
      walletAddress: "0xabc",
      weight: 100,
      hasSft: true,
      results: {
        totalRawVotes: 1,
        totalWeightedVotes: 100,
      },
    });
    expect(mocks.recordSignalVote).toHaveBeenCalledWith(
      { db: true },
      expect.objectContaining({
        proposalId: MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID,
        walletAddress: "0xabc",
        optionId: "continue_accumulation",
        weight: 100,
        hasSft: true,
        nonce: "proposal-nonce-1",
        signature: "signature",
        signedMessage: message,
      }),
    );
    expect(mocks.recordVote).not.toHaveBeenCalled();
  });

  it("lets Outage SFT holders submit proposal signals even without MSUI", async () => {
    mocks.walletHasMsui.mockResolvedValue(false);
    mocks.walletHasOutageSft.mockResolvedValue(true);
    const message = createValidProposalSignalMessage();

    const response = await POST(
      createRequest({ message, signature: "signature" }),
      createContext(MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID),
    );

    expect(response.status).toBe(200);
    expect(mocks.recordSignalVote).toHaveBeenCalledWith(
      { db: true },
      expect.objectContaining({
        weight: 100,
        hasSft: true,
      }),
    );
  });

  it("lets MSUI holders submit proposal signals without the Outage SFT boost", async () => {
    mocks.walletHasMsui.mockResolvedValue(true);
    mocks.walletHasOutageSft.mockResolvedValue(false);
    const message = createValidProposalSignalMessage();

    const response = await POST(
      createRequest({ message, signature: "signature" }),
      createContext(MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID),
    );

    expect(response.status).toBe(200);
    expect(mocks.recordSignalVote).toHaveBeenCalledWith(
      { db: true },
      expect.objectContaining({
        weight: 1,
        hasSft: false,
      }),
    );
  });

  it("rejects proposal signals from wallets without MSUI or an Outage SFT", async () => {
    mocks.walletHasMsui.mockResolvedValue(false);
    mocks.walletHasOutageSft.mockResolvedValue(false);

    const response = await POST(
      createRequest({ message: createValidProposalSignalMessage(), signature: "signature" }),
      createContext(MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID),
    );

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({
      error: "MSUI or Outage SFT holder status is required to submit this signal.",
    });
    expect(mocks.recordSignalVote).not.toHaveBeenCalled();
  });

  it("returns 400 when the request option does not match the signed proposal option", async () => {
    const response = await POST(
      createRequest({
        optionId: "pause_issuance",
        message: createValidProposalSignalMessage(),
        signature: "signature",
      }),
      createContext(MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Request option does not match signed vote message.",
    });
    expect(mocks.recordSignalVote).not.toHaveBeenCalled();
  });

  it("returns 409 when a proposal signal nonce was already used", async () => {
    mocks.recordSignalVote.mockRejectedValueOnce(
      Object.assign(new Error("Vote nonce has already been used."), { name: "DuplicateVoteError" }),
    );

    const response = await POST(
      createRequest({ message: createValidProposalSignalMessage(), signature: "signature" }),
      createContext(MICRO_SUITEGY_ACCUMULATION_SIGNAL_ID),
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: "Vote nonce has already been used.",
    });
  });
});
