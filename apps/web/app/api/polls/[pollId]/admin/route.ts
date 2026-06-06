import { verifyPersonalMessageSignature } from "@mysten/sui/verify";
import { NextResponse } from "next/server";
import { CHAPTER_2_POLL_ID, getChapterVotePoll, isPollOpen } from "@/lib/polls/config";
import {
  parsePollAdminMessage,
  type PollAdminAction,
  type PollAdminMessage,
} from "@/lib/polls/signing";
import { getVotesDb } from "@/lib/server/d1";
import { createServerSuiClient, walletOwnsAdminCap } from "@/lib/server/holder";
import { setPollAdminState } from "@/lib/server/vote-store";
import { dappConfig } from "@/lib/sui/config";

type PollAdminRouteContext = {
  params: Promise<{ pollId: string }>;
};

type PollAdminRequestBody = {
  action?: unknown;
  message?: unknown;
  signature?: unknown;
};

function adminBodyError() {
  return NextResponse.json({ error: "Admin action, message, and signature are required." }, { status: 400 });
}

function isPollAdminAction(value: unknown): value is PollAdminAction {
  return value === "close" || value === "reopen";
}

export async function POST(request: Request, context: PollAdminRouteContext) {
  const { pollId } = await context.params;

  if (pollId !== CHAPTER_2_POLL_ID) {
    return NextResponse.json({ error: "Poll not found." }, { status: 404 });
  }

  let body: PollAdminRequestBody;

  try {
    body = (await request.json()) as PollAdminRequestBody;
  } catch {
    return adminBodyError();
  }

  if (!isPollAdminAction(body.action) || typeof body.message !== "string" || typeof body.signature !== "string") {
    return adminBodyError();
  }

  const now = new Date();
  let adminMessage: PollAdminMessage;

  try {
    adminMessage = parsePollAdminMessage(body.message, now);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Poll admin message is invalid." },
      { status: 400 },
    );
  }

  if (body.action !== adminMessage.action) {
    return NextResponse.json({ error: "Request action does not match signed admin message." }, { status: 400 });
  }

  if (body.action === "reopen" && !isPollOpen(getChapterVotePoll(now), now)) {
    return NextResponse.json({ error: "Poll deadline has passed." }, { status: 409 });
  }

  let publicKey: Awaited<ReturnType<typeof verifyPersonalMessageSignature>>;

  try {
    publicKey = await verifyPersonalMessageSignature(
      new TextEncoder().encode(body.message),
      body.signature,
    );
  } catch {
    return NextResponse.json({ error: "Admin signature is invalid." }, { status: 401 });
  }

  const walletAddress = adminMessage.walletAddress;

  if (publicKey.toSuiAddress().toLowerCase() !== walletAddress.toLowerCase()) {
    return NextResponse.json(
      { error: "Signature wallet does not match admin message." },
      { status: 401 },
    );
  }

  if (!dappConfig.isConfigured) {
    return NextResponse.json({ error: "Dapp deployment is not configured." }, { status: 500 });
  }

  let isAdmin: boolean;

  try {
    isAdmin = await walletOwnsAdminCap(
      createServerSuiClient(dappConfig.network),
      walletAddress,
      dappConfig.adminCapId,
    );
  } catch (error) {
    console.error("[chapter-vote] Failed to verify admin status", error);
    return NextResponse.json({ error: "Failed to verify admin status." }, { status: 503 });
  }

  if (!isAdmin) {
    return NextResponse.json({ error: "AdminCap is required to control this poll." }, { status: 403 });
  }

  await setPollAdminState(getVotesDb(), {
    action: body.action,
    pollId,
    walletAddress,
    now: now.toISOString(),
  });

  return NextResponse.json({
    action: body.action,
    ok: true,
    pollId,
    walletAddress,
  });
}
