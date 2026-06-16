import { describe, expect, it } from "vitest";
import {
  createProposalSignalVoteMessage,
  createPollAdminMessage,
  createVoteMessage,
  parseProposalSignalVoteMessage,
  parsePollAdminMessage,
  parseVoteMessage,
} from "./signing";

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

describe("poll admin signing message", () => {
  it("creates and parses a close vote admin message", () => {
    const message = createPollAdminMessage({
      action: "close",
      pollId: "chapter-2-next-signal",
      walletAddress: "0xadmin",
      nonce: "admin-nonce",
      issuedAt: "2026-06-06T08:00:00.000Z",
      expiresAt: "2026-06-06T08:05:00.000Z",
    });

    expect(parsePollAdminMessage(message, new Date("2026-06-06T08:01:00.000Z"))).toEqual({
      action: "close",
      app: "Outage Chronicles",
      expiresAt: "2026-06-06T08:05:00.000Z",
      issuedAt: "2026-06-06T08:00:00.000Z",
      nonce: "admin-nonce",
      pollId: "chapter-2-next-signal",
      version: 1,
      walletAddress: "0xadmin",
    });
  });

  it("rejects unsupported admin actions", () => {
    const message = JSON.stringify({
      action: "delete",
      app: "Outage Chronicles",
      expiresAt: "2026-06-06T08:05:00.000Z",
      issuedAt: "2026-06-06T08:00:00.000Z",
      nonce: "admin-nonce",
      pollId: "chapter-2-next-signal",
      version: 1,
      walletAddress: "0xadmin",
    });

    expect(() => parsePollAdminMessage(message, new Date("2026-06-06T08:01:00.000Z"))).toThrow(
      "Poll admin message fields are invalid.",
    );
  });
});

describe("proposal signal signing message", () => {
  it("creates and parses a Micro SUItegy proposal-scoped signal message", () => {
    const message = createProposalSignalVoteMessage({
      proposalId: "micro-suitegy-accumulation-signal",
      optionId: "continue_accumulation",
      walletAddress: "0xabc",
      nonce: "proposal-nonce-1",
      issuedAt: "2026-06-17T12:00:00.000Z",
      expiresAt: "2026-06-17T12:05:00.000Z",
    });

    expect(JSON.parse(message)).toEqual({
      app: "Outage Chronicles",
      action: "proposal_signal_vote",
      version: 1,
      proposalId: "micro-suitegy-accumulation-signal",
      optionId: "continue_accumulation",
      walletAddress: "0xabc",
      nonce: "proposal-nonce-1",
      issuedAt: "2026-06-17T12:00:00.000Z",
      expiresAt: "2026-06-17T12:05:00.000Z",
    });
    expect(parseProposalSignalVoteMessage(message, new Date("2026-06-17T12:01:00.000Z"))).toMatchObject({
      proposalId: "micro-suitegy-accumulation-signal",
      optionId: "continue_accumulation",
      walletAddress: "0xabc",
      nonce: "proposal-nonce-1",
    });
  });

  it("rejects proposal signal messages outside the replay window", () => {
    const message = createProposalSignalVoteMessage({
      proposalId: "micro-suitegy-accumulation-signal",
      optionId: "continue_accumulation",
      walletAddress: "0xabc",
      nonce: "proposal-nonce-1",
      issuedAt: "2026-06-17T12:00:00.000Z",
      expiresAt: "2026-06-17T12:05:00.000Z",
    });

    expect(() =>
      parseProposalSignalVoteMessage(message, new Date("2026-06-17T12:06:30.000Z")),
    ).toThrow("Vote signature is too old.");
  });

  it("rejects proposal signal messages with unknown proposal or option ids", () => {
    const baseMessage = {
      app: "Outage Chronicles",
      action: "proposal_signal_vote",
      version: 1,
      proposalId: "micro-suitegy-accumulation-signal",
      optionId: "continue_accumulation",
      walletAddress: "0xabc",
      nonce: "proposal-nonce-1",
      issuedAt: "2026-06-17T12:00:00.000Z",
      expiresAt: "2026-06-17T12:05:00.000Z",
    };

    expect(() =>
      parseProposalSignalVoteMessage(
        JSON.stringify({ ...baseMessage, proposalId: "chapter-2-next-signal" }),
        new Date("2026-06-17T12:01:00.000Z"),
      ),
    ).toThrow("Proposal signal message fields are invalid.");
    expect(() =>
      parseProposalSignalVoteMessage(
        JSON.stringify({ ...baseMessage, optionId: "beg_for_liquidity" }),
        new Date("2026-06-17T12:01:00.000Z"),
      ),
    ).toThrow("Proposal signal message fields are invalid.");
  });
});
