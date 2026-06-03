"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCurrentAccount, useCurrentClient, useDAppKit } from "@mysten/dapp-kit-react";
import { ConnectButton } from "@mysten/dapp-kit-react/ui";
import { Providers } from "@/app/providers";
import { AdminPanel } from "@/components/admin-panel";
import { AppShell } from "@/components/app-shell";
import { ChapterMap, type ChapterId } from "@/components/chapter-map";
import { MintPanel } from "@/components/mint-panel";
import { VotePanel } from "@/components/vote-panel";
import { fetchPollResults, submitSignedVote } from "@/lib/polls/client";
import { CHAPTER_2_POLL_ID, type PollOptionId } from "@/lib/polls/config";
import type { PollResults } from "@/lib/polls/results";
import { createVoteMessage } from "@/lib/polls/signing";
import { dappConfig } from "@/lib/sui/config";
import {
  findOwnedBurnPermitForSft,
  findOwnedOutageSft,
  objectOwnedByAddress,
  parseMintConfigObject,
  type BurnPermitView,
  type MintConfigView,
  type OutageSftView,
} from "@/lib/sui/objects";
import {
  buildAuthorizeBurnTransaction,
  buildBurnWithPermitTransaction,
  buildMintTransaction,
  buildSetMaxMintCountTransaction,
  buildSetMetadataTransaction,
  buildSetMintEnabledTransaction,
  burnPermitType,
  outageSftType,
} from "@/lib/sui/transactions";
import { getHasVisited, markVisited } from "@/lib/visit-state";

type ExecutedTransaction = {
  $kind?: string;
  Transaction?: { digest?: string; status?: { success?: boolean } };
  FailedTransaction?: { digest?: string; status?: { success?: boolean } };
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unexpected Sui request failure.";
}

function getDigest(result: unknown) {
  const executed = result as ExecutedTransaction;
  return executed.Transaction?.digest ?? executed.FailedTransaction?.digest;
}

function isFailedExecution(result: unknown) {
  const executed = result as ExecutedTransaction;
  return executed.$kind === "FailedTransaction" || executed.FailedTransaction?.status?.success === false;
}

const chapterNavButtonClass =
  "rounded-md border border-[#adc7ff]/30 bg-black/72 px-3 py-2 font-mono text-xs font-bold uppercase tracking-[0.12em] text-[#e1e2eb] shadow-[0_14px_36px_rgba(0,0,0,0.34)] backdrop-blur-xl transition hover:border-[#14d1ff]/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14d1ff]";

export function LoopPreview({ isActive = false }: { isActive?: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    if (!isActive) {
      video.pause();
      return;
    }

    void video.play();
  }, [isActive]);

  return (
    <div className="pointer-events-none relative h-full w-full overflow-hidden">
      <video
        ref={videoRef}
        autoPlay={isActive}
        className={`absolute inset-0 h-full w-full object-cover object-[42%_50%] saturate-[0.92] contrast-[1.04] ${
          isActive ? "opacity-[0.82]" : "opacity-70 grayscale"
        }`}
        loop
        muted
        playsInline
        preload="auto"
        src="/bg.mp4"
      />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(3,6,12,0.16)_0%,rgba(3,6,12,0.04)_34%,rgba(3,6,12,0.14)_68%,rgba(3,6,12,0.32)_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_34%_52%,rgba(173,199,255,0.06)_0%,rgba(20,31,48,0.08)_40%,rgba(0,0,0,0.24)_100%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.44)_0%,rgba(0,0,0,0.12)_22%,transparent_50%,rgba(0,0,0,0.16)_80%,rgba(0,0,0,0.46)_100%)]" />
    </div>
  );
}

function DappSurface() {
  const account = useCurrentAccount();
  const client = useCurrentClient();
  const dAppKit = useDAppKit();
  const [config, setConfig] = useState<MintConfigView | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [ownedBurnPermit, setOwnedBurnPermit] = useState<BurnPermitView | null>(null);
  const [ownedSft, setOwnedSft] = useState<OutageSftView | null>(null);
  const [isMintSheetOpen, setIsMintSheetOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isMinting, setIsMinting] = useState(false);
  const [isAdminPending, setIsAdminPending] = useState(false);
  const [digest, setDigest] = useState<string>();
  const [error, setError] = useState<string>();
  const [activeChapter, setActiveChapter] = useState<ChapterId | "map">("concert");
  const [pollResults, setPollResults] = useState<PollResults | null>(null);
  const [isPollResultsLoading, setIsPollResultsLoading] = useState(false);
  const [pollResultsError, setPollResultsError] = useState<string>();
  const [isVoteSubmitting, setIsVoteSubmitting] = useState(false);
  const [selectedOptionId, setSelectedOptionId] = useState<PollOptionId | null>(null);

  const deployment = useMemo(() => (dappConfig.isConfigured ? dappConfig : null), []);
  const accountAddress = account?.address;

  useEffect(() => {
    if (getHasVisited()) {
      setActiveChapter("map");
      return;
    }

    markVisited();
  }, []);

  const loadPollResults = useCallback(async () => {
    setIsPollResultsLoading(true);
    setPollResultsError(undefined);

    try {
      const response = await fetchPollResults(CHAPTER_2_POLL_ID);
      setPollResults(response.results);
    } catch (resultsError) {
      setPollResultsError(getErrorMessage(resultsError));
    } finally {
      setIsPollResultsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeChapter === "vote") {
      void loadPollResults();
    }
  }, [activeChapter, loadPollResults]);

  useEffect(() => {
    if (!dappConfig.isConfigured) {
      console.warn("[Outage Concert] Missing deployment variables:", dappConfig.missing);
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!deployment) {
      setConfig(null);
      setIsAdmin(false);
      setOwnedBurnPermit(null);
      setOwnedSft(null);
      return;
    }

    setIsLoading(true);
    setError(undefined);

    try {
      const configResponse = await client.getObject({
        objectId: deployment.mintConfigId,
        include: { json: true },
      });
      const parsedConfig = parseMintConfigObject(configResponse);

      if (!parsedConfig) {
        throw new Error("MintConfig object was not returned as a readable Move object.");
      }

      setConfig(parsedConfig);

      if (!accountAddress) {
        setIsAdmin(false);
        setOwnedBurnPermit(null);
        setOwnedSft(null);
        return;
      }

      const [adminCap, ownedSftObjects, ownedBurnPermitObjects] = await Promise.all([
        client.getObject({
          objectId: deployment.adminCapId,
        }),
        client.listOwnedObjects({
          owner: accountAddress,
          type: outageSftType(deployment.packageId),
          include: { json: true },
          limit: 1,
        }),
        client.listOwnedObjects({
          owner: accountAddress,
          type: burnPermitType(deployment.packageId),
          include: { json: true },
          limit: 50,
        }),
      ]);
      const nextOwnedSft = findOwnedOutageSft(ownedSftObjects.objects);
      setIsAdmin(objectOwnedByAddress(adminCap, accountAddress));
      setOwnedSft(nextOwnedSft);
      setOwnedBurnPermit(
        nextOwnedSft ? findOwnedBurnPermitForSft(ownedBurnPermitObjects.objects, nextOwnedSft.objectId, accountAddress) : null,
      );
    } catch (refreshError) {
      setConfig(null);
      setIsAdmin(false);
      setOwnedBurnPermit(null);
      setOwnedSft(null);
      setError(getErrorMessage(refreshError));
    } finally {
      setIsLoading(false);
    }
  }, [accountAddress, client, deployment]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const execute = useCallback(
    async (transaction: ReturnType<typeof buildMintTransaction>) => {
      const result = await dAppKit.signAndExecuteTransaction({ transaction });
      const txDigest = getDigest(result);

      if (txDigest) {
        setDigest(txDigest);
      }

      if (isFailedExecution(result)) {
        throw new Error(`Transaction failed${txDigest ? `: ${txDigest}` : "."}`);
      }

      await refresh();
    },
    [dAppKit, refresh],
  );

  const handleMint = useCallback(async () => {
    if (!deployment) {
      return;
    }

    setIsMinting(true);
    setError(undefined);
    setDigest(undefined);

    try {
      await execute(
        buildMintTransaction({
          packageId: deployment.packageId,
          mintConfigId: deployment.mintConfigId,
          imagePath: deployment.defaultMintImagePath,
        }),
      );
    } catch (mintError) {
      setError(getErrorMessage(mintError));
    } finally {
      setIsMinting(false);
    }
  }, [deployment, execute]);

  const handleBurnWithPermit = useCallback(async () => {
    if (!deployment || !ownedSft || !ownedBurnPermit) {
      return;
    }

    setIsMinting(true);
    setError(undefined);
    setDigest(undefined);

    try {
      await execute(
        buildBurnWithPermitTransaction({
          packageId: deployment.packageId,
          sftId: ownedSft.objectId,
          permitId: ownedBurnPermit.objectId,
        }),
      );
    } catch (burnError) {
      setError(getErrorMessage(burnError));
    } finally {
      setIsMinting(false);
    }
  }, [deployment, execute, ownedBurnPermit, ownedSft]);

  const handleSaveMetadata = useCallback(
    async (name: string, description: string) => {
      if (!deployment) {
        return;
      }

      setIsAdminPending(true);
      setError(undefined);
      setDigest(undefined);

      try {
        await execute(
          buildSetMetadataTransaction({
            packageId: deployment.packageId,
            adminCapId: deployment.adminCapId,
            mintConfigId: deployment.mintConfigId,
            name: name.trim(),
            description: description.trim(),
          }),
        );
      } catch (adminError) {
        setError(getErrorMessage(adminError));
      } finally {
        setIsAdminPending(false);
      }
    },
    [deployment, execute],
  );

  const handleSetMintEnabled = useCallback(
    async (enabled: boolean) => {
      if (!deployment) {
        return;
      }

      setIsAdminPending(true);
      setError(undefined);
      setDigest(undefined);

      try {
        await execute(
          buildSetMintEnabledTransaction({
            packageId: deployment.packageId,
            adminCapId: deployment.adminCapId,
            mintConfigId: deployment.mintConfigId,
            enabled,
          }),
        );
      } catch (adminError) {
        setError(getErrorMessage(adminError));
      } finally {
        setIsAdminPending(false);
      }
    },
    [deployment, execute],
  );

  const handleSetMaxMintCount = useCallback(
    async (maxMintCount: number) => {
      if (!deployment) {
        return;
      }

      setIsAdminPending(true);
      setError(undefined);
      setDigest(undefined);

      try {
        await execute(
          buildSetMaxMintCountTransaction({
            packageId: deployment.packageId,
            adminCapId: deployment.adminCapId,
            mintConfigId: deployment.mintConfigId,
            maxMintCount,
          }),
        );
      } catch (adminError) {
        setError(getErrorMessage(adminError));
      } finally {
        setIsAdminPending(false);
      }
    },
    [deployment, execute],
  );

  const handleAuthorizeBurn = useCallback(
    async (sftId: string, owner: string) => {
      if (!deployment) {
        return;
      }

      setIsAdminPending(true);
      setError(undefined);
      setDigest(undefined);

      try {
        await execute(
          buildAuthorizeBurnTransaction({
            packageId: deployment.packageId,
            adminCapId: deployment.adminCapId,
            sftId,
            owner,
          }),
        );
      } catch (adminError) {
        setError(getErrorMessage(adminError));
      } finally {
        setIsAdminPending(false);
      }
    },
    [deployment, execute],
  );

  const handleVote = useCallback(
    async (optionId: PollOptionId) => {
      if (!accountAddress) {
        setError("Connect wallet to make noise.");
        return;
      }

      setIsVoteSubmitting(true);
      setError(undefined);

      try {
        const issuedAt = new Date();
        const expiresAt = new Date(issuedAt.getTime() + 5 * 60_000);
        const message = createVoteMessage({
          pollId: CHAPTER_2_POLL_ID,
          optionId,
          walletAddress: accountAddress,
          nonce: crypto.randomUUID(),
          issuedAt: issuedAt.toISOString(),
          expiresAt: expiresAt.toISOString(),
        });
        const result = await dAppKit.signPersonalMessage({ message: new TextEncoder().encode(message) });
        await submitSignedVote({ pollId: CHAPTER_2_POLL_ID, optionId, message, signature: result.signature });
        setSelectedOptionId(optionId);
        await loadPollResults();
      } catch (voteError) {
        setError(getErrorMessage(voteError));
      } finally {
        setIsVoteSubmitting(false);
      }
    },
    [accountAddress, dAppKit, loadPollResults],
  );

  if (activeChapter === "map") {
    return <ChapterMap hasSft={Boolean(ownedSft)} onOpenChapter={(chapter) => setActiveChapter(chapter)} />;
  }

  if (activeChapter === "vote") {
    return (
      <main className="min-h-dvh bg-black text-white">
        <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-4">
          <button className={chapterNavButtonClass} onClick={() => setActiveChapter("map")} type="button">
            Back to Chapters
          </button>
          <ConnectButton />
        </header>
        <VotePanel
          accountAddress={accountAddress}
          hasSft={Boolean(ownedSft)}
          isLoadingResults={isPollResultsLoading}
          isSubmitting={isVoteSubmitting}
          onVote={handleVote}
          results={pollResults}
          selectedOptionId={selectedOptionId}
        />
        {error ? <p className="px-4 pb-4 text-center text-xs text-[#ffb4ab]">{error}</p> : null}
        {pollResultsError ? (
          <p className="px-4 pb-4 text-center text-xs text-[#ffb4ab]">{pollResultsError}</p>
        ) : null}
      </main>
    );
  }

  return (
    <div className="relative">
      <button
        className={`absolute left-4 top-20 z-[95] sm:left-7 ${chapterNavButtonClass}`}
        onClick={() => setActiveChapter("map")}
        type="button"
      >
        Chapters
      </button>
      <AppShell
        connectButton={<ConnectButton />}
        desktopLeftPanel={
          isAdmin ? (
            <AdminPanel
              description={config?.description ?? ""}
              isAdmin={isAdmin}
              isMintEnabled={config?.mintEnabled ?? false}
              isPending={isAdminPending}
              maxMintCount={config?.maxMintCount ?? 0}
              name={config?.name ?? ""}
              onAuthorizeBurn={handleAuthorizeBurn}
              onSaveMetadata={handleSaveMetadata}
              onSetMaxMintCount={handleSetMaxMintCount}
              onSetMintEnabled={handleSetMintEnabled}
            />
          ) : null
        }
        isMobileMintOpen={isMintSheetOpen}
        onMobileMintClose={() => setIsMintSheetOpen(false)}
        onMobileMintOpen={() => setIsMintSheetOpen(true)}
        visual={(isConcertStarted) => <LoopPreview isActive={isConcertStarted} />}
      >
        <div className="space-y-4">
          {isLoading ? (
            <div className="rounded-md border border-white/10 bg-white/5 px-4 py-3 font-mono text-xs uppercase tracking-[0.12em] text-[#a6e6ff]">
              Syncing on-chain state
            </div>
          ) : null}
          <MintPanel
            config={config}
            deploymentReady={Boolean(deployment)}
            digest={digest}
            error={error}
            isMinting={isMinting}
            onBurn={handleBurnWithPermit}
            onMint={handleMint}
            ownedBurnPermit={ownedBurnPermit}
            ownedSft={ownedSft}
            walletConnected={Boolean(account)}
          />
        </div>
      </AppShell>
    </div>
  );
}

export default function DappExperience() {
  return (
    <Providers>
      <DappSurface />
    </Providers>
  );
}
