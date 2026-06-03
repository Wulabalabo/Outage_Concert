import { verifyPersonalMessageSignature } from "@mysten/sui/verify";
import { NextResponse } from "next/server";
import { CHAPTER_2_POLL_ID, getChapterVotePoll, isPollOpen } from "@/lib/polls/config";
import { parseVoteMessage, type VoteMessage } from "@/lib/polls/signing";
import { getVotesDb } from "@/lib/server/d1";
import { createServerSuiClient, walletHasOutageSft } from "@/lib/server/holder";
import { recordVote } from "@/lib/server/vote-store";
import { dappConfig } from "@/lib/sui/config";

type VoteRouteContext = {
  params: Promise<{ pollId: string }>;
};

type VoteRequestBody = {
  message?: unknown;
  signature?: unknown;
};

function voteBodyError() {
  return NextResponse.json({ error: "Vote message and signature are required." }, { status: 400 });
}

export async function POST(request: Request, context: VoteRouteContext) {
  const { pollId } = await context.params;

  if (pollId !== CHAPTER_2_POLL_ID) {
    return NextResponse.json({ error: "Poll not found." }, { status: 404 });
  }

  const poll = getChapterVotePoll();

  if (!isPollOpen(poll)) {
    return NextResponse.json({ error: "Poll is closed." }, { status: 409 });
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
  let voteMessage: VoteMessage;

  try {
    voteMessage = parseVoteMessage(body.message, now);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Vote message is invalid." },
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

  const hasSft = await walletHasOutageSft(
    createServerSuiClient(dappConfig.network),
    walletAddress,
    dappConfig.packageId,
  );
  const weight = hasSft ? 100 : 1;

  await recordVote(getVotesDb(), {
    pollId,
    walletAddress,
    optionId: voteMessage.optionId,
    weight,
    hasSft,
    signature: body.signature,
    signedMessage: body.message,
    now: now.toISOString(),
  });

  return NextResponse.json({
    ok: true,
    pollId,
    optionId: voteMessage.optionId,
    walletAddress,
    weight,
    hasSft,
  });
}