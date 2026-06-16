import { verifyPersonalMessageSignature } from "@mysten/sui/verify";
import { NextResponse } from "next/server";
import { CHAPTER_2_POLL_ID, getSignalProposal } from "@/lib/polls/config";
import {
  parseProposalSignalVoteMessage,
  parseVoteMessage,
  type ProposalSignalVoteMessage,
  type VoteMessage,
} from "@/lib/polls/signing";
import { getVotesDb } from "@/lib/server/d1";
import { createServerSuiClient, walletHasMsui, walletHasOutageSft } from "@/lib/server/holder";
import { getChapterVotePollWithAdminState } from "@/lib/server/poll-state";
import {
  aggregateSignalVotes,
  isDuplicateVoteError,
  listEffectiveSignalVotes,
  recordSignalVote,
  recordVote,
} from "@/lib/server/vote-store";
import { microSuitegyConfig } from "@/lib/sui/micro-suitegy-config";
import { dappConfig } from "@/lib/sui/config";

type VoteRouteContext = {
  params: Promise<{ pollId: string }>;
};

type VoteRequestBody = {
  message?: unknown;
  optionId?: unknown;
  signature?: unknown;
};

function voteBodyError() {
  return NextResponse.json({ error: "Vote message and signature are required." }, { status: 400 });
}

export async function POST(request: Request, context: VoteRouteContext) {
  const { pollId } = await context.params;
  const proposal = getSignalProposal(pollId);

  if (pollId !== CHAPTER_2_POLL_ID && !proposal) {
    return NextResponse.json({ error: "Poll not found." }, { status: 404 });
  }

  const db = getVotesDb();

  if (pollId === CHAPTER_2_POLL_ID) {
    const { poll } = await getChapterVotePollWithAdminState(db, pollId);

    if (!poll.isOpen) {
      return NextResponse.json({ error: "Poll is closed." }, { status: 409 });
    }
  }

  let body: VoteRequestBody;

  try {
    body = (await request.json()) as VoteRequestBody;
  } catch {
    return voteBodyError();
  }

  if (typeof body.message !== "string" || typeof body.signature !== "string") {
    return voteBodyError();
  }

  const now = new Date();

  if (proposal) {
    let signalMessage: ProposalSignalVoteMessage;

    try {
      signalMessage = parseProposalSignalVoteMessage(body.message, now);
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Vote message is invalid." },
        { status: 400 },
      );
    }

    if (signalMessage.proposalId !== pollId) {
      return NextResponse.json(
        { error: "Signed proposal does not match route proposal." },
        { status: 400 },
      );
    }

    if (typeof body.optionId === "string" && body.optionId !== signalMessage.optionId) {
      return NextResponse.json(
        { error: "Request option does not match signed vote message." },
        { status: 400 },
      );
    }

    let publicKey: Awaited<ReturnType<typeof verifyPersonalMessageSignature>>;

    try {
      publicKey = await verifyPersonalMessageSignature(
        new TextEncoder().encode(body.message),
        body.signature,
      );
    } catch {
      return NextResponse.json({ error: "Vote signature is invalid." }, { status: 401 });
    }

    const walletAddress = signalMessage.walletAddress;

    if (publicKey.toSuiAddress().toLowerCase() !== walletAddress.toLowerCase()) {
      return NextResponse.json(
        { error: "Signature wallet does not match vote message." },
        { status: 401 },
      );
    }

    if (!dappConfig.isConfigured) {
      return NextResponse.json({ error: "Dapp deployment is not configured." }, { status: 500 });
    }

    if (!microSuitegyConfig.isConfigured) {
      return NextResponse.json({ error: "Micro SUItegy deployment is not configured." }, { status: 500 });
    }

    let hasSft: boolean;
    let hasMsui: boolean;

    try {
      const suiClient = createServerSuiClient(dappConfig.network);

      [hasSft, hasMsui] = await Promise.all([
        walletHasOutageSft(suiClient, walletAddress, dappConfig.packageId),
        walletHasMsui(suiClient, walletAddress, microSuitegyConfig.msuiCoinType),
      ]);
    } catch (error) {
      console.error("[signal-vote] Failed to verify holder status", error);
      return NextResponse.json({ error: "Failed to verify holder status." }, { status: 503 });
    }

    if (!hasMsui && !hasSft) {
      return NextResponse.json(
        { error: "MSUI or Outage SFT holder status is required to submit this signal." },
        { status: 403 },
      );
    }

    const weight = hasSft ? 100 : 1;

    try {
      await recordSignalVote(db, {
        proposalId: pollId,
        walletAddress,
        optionId: signalMessage.optionId,
        weight,
        hasSft,
        nonce: signalMessage.nonce,
        signature: body.signature,
        signedMessage: body.message,
        now: now.toISOString(),
      });
    } catch (error) {
      if (isDuplicateVoteError(error)) {
        return NextResponse.json({ error: "Vote nonce has already been used." }, { status: 409 });
      }

      console.error("[signal-vote] Failed to record vote", error);
      return NextResponse.json({ error: "Failed to record vote." }, { status: 500 });
    }

    const results = aggregateSignalVotes(await listEffectiveSignalVotes(db, pollId));

    return NextResponse.json({
      ok: true,
      proposalId: pollId,
      optionId: signalMessage.optionId,
      walletAddress,
      weight,
      hasSft,
      results,
    });
  }

  let voteMessage: VoteMessage;

  try {
    voteMessage = parseVoteMessage(body.message, now);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Vote message is invalid." },
      { status: 400 },
    );
  }

  if (typeof body.optionId === "string" && body.optionId !== voteMessage.optionId) {
    return NextResponse.json(
      { error: "Request option does not match signed vote message." },
      { status: 400 },
    );
  }

  let publicKey: Awaited<ReturnType<typeof verifyPersonalMessageSignature>>;

  try {
    publicKey = await verifyPersonalMessageSignature(
      new TextEncoder().encode(body.message),
      body.signature,
    );
  } catch {
    return NextResponse.json({ error: "Vote signature is invalid." }, { status: 401 });
  }

  const walletAddress = voteMessage.walletAddress;

  if (publicKey.toSuiAddress().toLowerCase() !== walletAddress.toLowerCase()) {
    return NextResponse.json(
      { error: "Signature wallet does not match vote message." },
      { status: 401 },
    );
  }

  if (!dappConfig.isConfigured) {
    return NextResponse.json({ error: "Dapp deployment is not configured." }, { status: 500 });
  }

  let hasSft: boolean;

  try {
    hasSft = await walletHasOutageSft(
      createServerSuiClient(dappConfig.network),
      walletAddress,
      dappConfig.packageId,
    );
  } catch (error) {
    console.error("[chapter-vote] Failed to verify holder status", error);
    return NextResponse.json({ error: "Failed to verify holder status." }, { status: 503 });
  }

  const weight = hasSft ? 100 : 1;

  try {
    await recordVote(db, {
      pollId,
      walletAddress,
      optionId: voteMessage.optionId,
      weight,
      hasSft,
      nonce: voteMessage.nonce,
      signature: body.signature,
      signedMessage: body.message,
      now: now.toISOString(),
    });
  } catch (error) {
    if (isDuplicateVoteError(error)) {
      return NextResponse.json({ error: "Vote nonce has already been used." }, { status: 409 });
    }

    console.error("[chapter-vote] Failed to record vote", error);
    return NextResponse.json({ error: "Failed to record vote." }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    pollId,
    optionId: voteMessage.optionId,
    walletAddress,
    weight,
    hasSft,
  });
}
