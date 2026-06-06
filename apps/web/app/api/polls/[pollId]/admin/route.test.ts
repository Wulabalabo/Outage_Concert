import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHAPTER_2_POLL_ID } from "@/lib/polls/config";
import { createPollAdminMessage } from "@/lib/polls/signing";
import { POST } from "./route";

const mocks = vi.hoisted(() => ({
  verifyPersonalMessageSignature: vi.fn().mockResolvedValue({
    toSuiAddress: () => "0xadmin",
  }),
  getVotesDb: vi.fn(() => ({ db: true })),
  setPollAdminState: vi.fn(),
  createServerSuiClient: vi.fn(() => ({ client: true })),
  walletOwnsAdminCap: vi.fn().mockResolvedValue(true),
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
    adminCapId: "0xadmin-cap",
    defaultMintImagePath: "nft.png",
    missing: [],
  },
}));

vi.mock("@/lib/server/d1", () => ({
  getVotesDb: mocks.getVotesDb,
}));

vi.mock("@/lib/server/holder", () => ({
  createServerSuiClient: mocks.createServerSuiClient,
  walletOwnsAdminCap: mocks.walletOwnsAdminCap,
}));

vi.mock("@/lib/server/vote-store", () => ({
  setPollAdminState: mocks.setPollAdminState,
}));

function createContext(pollId = CHAPTER_2_POLL_ID) {
  return {
    params: Promise.resolve({ pollId }),
  };
}

function createRequest(action: "close" | "reopen", walletAddress = "0xadmin") {
  const now = new Date();
  const message = createPollAdminMessage({
    action,
    pollId: CHAPTER_2_POLL_ID,
    walletAddress,
    nonce: "admin-nonce",
    issuedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + 60_000).toISOString(),
  });

  return new Request(`https://example.test/api/polls/${CHAPTER_2_POLL_ID}/admin`, {
    method: "POST",
    body: JSON.stringify({ action, message, signature: "signature" }),
  });
}

describe("POST /api/polls/[pollId]/admin", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-06-04T00:00:00.000Z") });
    vi.clearAllMocks();
    mocks.verifyPersonalMessageSignature.mockResolvedValue({
      toSuiAddress: () => "0xadmin",
    });
    mocks.walletOwnsAdminCap.mockResolvedValue(true);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("lets an AdminCap owner close the poll", async () => {
    const response = await POST(createRequest("close"), createContext());
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json).toEqual({
      action: "close",
      ok: true,
      pollId: CHAPTER_2_POLL_ID,
      walletAddress: "0xadmin",
    });
    expect(mocks.walletOwnsAdminCap).toHaveBeenCalledWith({ client: true }, "0xadmin", "0xadmin-cap");
    expect(mocks.setPollAdminState).toHaveBeenCalledWith(
      { db: true },
      {
        action: "close",
        pollId: CHAPTER_2_POLL_ID,
        walletAddress: "0xadmin",
        now: "2026-06-04T00:00:00.000Z",
      },
    );
  });

  it("lets an AdminCap owner reopen the poll before the static deadline", async () => {
    const response = await POST(createRequest("reopen"), createContext());

    expect(response.status).toBe(200);
    expect(mocks.setPollAdminState).toHaveBeenCalledWith(
      { db: true },
      expect.objectContaining({ action: "reopen" }),
    );
  });

  it("rejects reopen after the static poll deadline", async () => {
    vi.stubEnv("NEXT_PUBLIC_CHAPTER_2_POLL_CLOSES_AT", "2026-06-03T00:00:00.000Z");

    const response = await POST(createRequest("reopen"), createContext());

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: "Poll deadline has passed.",
    });
    expect(mocks.setPollAdminState).not.toHaveBeenCalled();
  });

  it("rejects non-admin wallets", async () => {
    mocks.walletOwnsAdminCap.mockResolvedValue(false);

    const response = await POST(createRequest("close"), createContext());

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({
      error: "AdminCap is required to control this poll.",
    });
    expect(mocks.setPollAdminState).not.toHaveBeenCalled();
  });

  it("rejects signer mismatch", async () => {
    mocks.verifyPersonalMessageSignature.mockResolvedValue({
      toSuiAddress: () => "0xother",
    });

    const response = await POST(createRequest("close", "0xadmin"), createContext());

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({
      error: "Signature wallet does not match admin message.",
    });
    expect(mocks.setPollAdminState).not.toHaveBeenCalled();
  });
});
