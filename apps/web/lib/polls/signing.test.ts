import { describe, expect, it } from "vitest";
import { createVoteMessage, parseVoteMessage } from "./signing";

describe("vote signing message", () => {
  it("creates a replay-resistant canonical message", () => {
    const message = createVoteMessage({
      pollId: "chapter-2-next-signal",
      optionId: "burn_become_outage",
      walletAddress: "0xabc",
      nonce: "nonce-1",
      issuedAt: "2026-06-05T12:00:00.000Z",
      expiresAt: "2026-06-05T12:05:00.000Z",
    });

    expect(JSON.parse(message)).toEqual({
      app: "Outage Chronicles",
      action: "chapter_vote",
      version: 1,
      pollId: "chapter-2-next-signal",
      optionId: "burn_become_outage",
      walletAddress: "0xabc",
      nonce: "nonce-1",
      issuedAt: "2026-06-05T12:00:00.000Z",
      expiresAt: "2026-06-05T12:05:00.000Z",
    });
  });

  it("rejects expired messages", () => {
    const message = createVoteMessage({
      pollId: "chapter-2-next-signal",
      optionId: "burn_become_outage",
      walletAddress: "0xabc",
      nonce: "nonce-1",
      issuedAt: "2026-06-05T12:00:00.000Z",
      expiresAt: "2026-06-05T12:05:00.000Z",
    });

    expect(() => parseVoteMessage(message, new Date("2026-06-05T12:06:00.000Z"))).toThrow(
      "Vote signature expired.",
    );
  });

  it("rejects messages issued too far in the future", () => {
    const message = createVoteMessage({
      pollId: "chapter-2-next-signal",
      optionId: "burn_become_outage",
      walletAddress: "0xabc",
      nonce: "nonce-1",
      issuedAt: "2026-06-05T12:10:00.000Z",
      expiresAt: "2026-06-05T12:15:00.000Z",
    });

    expect(() => parseVoteMessage(message, new Date("2026-06-05T12:00:00.000Z"))).toThrow(
      "Vote signature issued in the future.",
    );
  });

  it("rejects messages issued outside the replay window", () => {
    const message = createVoteMessage({
      pollId: "chapter-2-next-signal",
      optionId: "burn_become_outage",
      walletAddress: "0xabc",
      nonce: "nonce-1",
      issuedAt: "2026-06-05T12:00:00.000Z",
      expiresAt: "2026-06-05T12:05:00.000Z",
    });

    expect(() => parseVoteMessage(message, new Date("2026-06-05T12:06:30.000Z"))).toThrow(
      "Vote signature is too old.",
    );
  });

  it("rejects messages with invalid issuedAt timestamps", () => {
    const message = createVoteMessage({
      pollId: "chapter-2-next-signal",
      optionId: "burn_become_outage",
      walletAddress: "0xabc",
      nonce: "nonce-1",
      issuedAt: "not-a-date",
      expiresAt: "2026-06-05T12:05:00.000Z",
    });

    expect(() => parseVoteMessage(message, new Date("2026-06-05T12:01:00.000Z"))).toThrow(
      "Vote message timestamps are invalid.",
    );
  });

  it("rejects messages with excessive signature lifetime", () => {
    const message = createVoteMessage({
      pollId: "chapter-2-next-signal",
      optionId: "burn_become_outage",
      walletAddress: "0xabc",
      nonce: "nonce-1",
      issuedAt: "2026-06-05T12:00:00.000Z",
      expiresAt: "2026-06-05T12:06:00.000Z",
    });

    expect(() => parseVoteMessage(message, new Date("2026-06-05T12:01:00.000Z"))).toThrow(
      "Vote signature lifetime is too long.",
    );
  });
});
