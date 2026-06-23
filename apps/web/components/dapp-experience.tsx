"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCurrentAccount, useCurrentClient, useDAppKit } from "@mysten/dapp-kit-react";
import { ConnectButton } from "@mysten/dapp-kit-react/ui";
import { Providers } from "@/app/providers";
import { AdminPanel } from "@/components/admin-panel";
import { appMenuButtonClass } from "@/components/app-menu-bar";
import { AppShell } from "@/components/app-shell";
import { ChapterMap, type ChapterId } from "@/components/chapter-map";
import { ChapterPageHeader } from "@/components/chapter-page-header";
import { MintPanel } from "@/components/mint-panel";
import { MicroSuitegyAdminPanel } from "@/components/micro-suitegy-admin-panel";
import { MicroSuitegyPanel } from "@/components/micro-suitegy-panel";
import { VotePanel } from "@/components/vote-panel";
import { fetchPollResults, submitSignedPollAdminAction, submitSignedVote } from "@/lib/polls/client";
import { CHAPTER_2_POLL_ID, type ChapterVotePoll, type PollOptionId } from "@/lib/polls/config";
import type { PollResults } from "@/lib/polls/results";
import { createPollAdminMessage, createVoteMessage, type PollAdminAction } from "@/lib/polls/signing";
import { dappConfig } from "@/lib/sui/config";
import { microSuitegyConfig } from "@/lib/sui/micro-suitegy-config";
import {
  findOwnedMsuiCoinBalance,
  formatMsuiBaseUnits,
  parseVoterMintPassObject,
  parseReserveStateObject,
  parseTreasuryVaultObject,
  type ReserveStateView,
  type TreasuryVaultView,
  type VoterMintPassView,
} from "@/lib/sui/micro-suitegy-objects";
import {
  buildBurnSftForMsuiTransaction,
  buildCreateVoterMintPassTransaction,
  buildFundSftRewardPoolTransaction,
  buildMintWithVoterPassTransaction,
  buildMsuiAdminSeedMintTransaction,
  buildMsuiMintTransaction,
  buildSetMsuiMintEnabledTransaction,
  buildSetMsuiMintWindowTransaction,
  buildSetMsuiSftRewardEnabledTransaction,
} from "@/lib/sui/micro-suitegy-transactions";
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

type MsuiPendingAction = "public-mint" | "voter-mint" | "sft-reward" | "admin" | null;

const MINT_PHASE_CLOSED = 0;
const MINT_PHASE_VOTER_PRIORITY = 1;
const MINT_PHASE_PUBLIC = 2;

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "未知 Sui 请求失败。";
}

function getDigest(result: unknown) {
  const executed = result as ExecutedTransaction;
  return executed.Transaction?.digest ?? executed.FailedTransaction?.digest;
}

function isFailedExecution(result: unknown) {
  const executed = result as ExecutedTransaction;
  return executed.$kind === "FailedTransaction" || executed.FailedTransaction?.status?.success === false;
}

function formatSuiMist(value: bigint) {
  const whole = value / 1_000_000_000n;
  const fraction = value % 1_000_000_000n;

  if (fraction === 0n) {
    return whole.toString();
  }

  return `${whole}.${fraction.toString().padStart(9, "0").replace(/0+$/, "")}`;
}

function formatSuiText(value: bigint) {
  return `${formatSuiMist(value)} SUI`;
}

function formatWindowUsage(mintedMist: bigint, capMist: bigint) {
  return `已使用 ${formatSuiMist(mintedMist)} / ${formatSuiMist(capMist)} SUI`;
}

function formatVoterPassRemaining(pass: VoterMintPassView | null) {
  if (!pass) {
    return undefined;
  }

  const remainingMist = pass.capMist > pass.usedMist ? pass.capMist - pass.usedMist : 0n;
  return `剩余 ${formatSuiText(remainingMist)}`;
}

function formatCount(value: bigint) {
  return value.toLocaleString("en-US");
}

function formatSftRewardPool(reserve: ReserveStateView | null) {
  if (!reserve) {
    return undefined;
  }

  const remainingClaimCount =
    reserve.sftRewardMaxClaimCount > reserve.sftRewardClaimedCount
      ? reserve.sftRewardMaxClaimCount - reserve.sftRewardClaimedCount
      : 0n;
  const rewardBaseUnits = reserve.sftRewardSuiEquivalentMist * BigInt(reserve.sftRewardRateMsuiPerSui);

  return {
    enabled: reserve.sftRewardEnabled,
    sponsoredSuiText: `${formatSuiMist(reserve.sftRewardSponsoredMist)} SUI`,
    claimedCountText: `${formatCount(reserve.sftRewardClaimedCount)} / ${formatCount(reserve.sftRewardMaxClaimCount)}`,
    remainingCountText: `${formatCount(remainingClaimCount)} 次`,
    rewardMsuiText: `${formatMsuiBaseUnits(rewardBaseUnits)} MSUI`,
  };
}

type VoterMintPassObjectResponse = Parameters<typeof parseVoterMintPassObject>[0];

function findOwnedVoterMintPass(objects: VoterMintPassObjectResponse[], packageId: string) {
  for (const object of objects) {
    const pass = parseVoterMintPassObject(object, packageId);

    if (pass) {
      return pass;
    }
  }

  return null;
}

function parseSuiAmountToMist(value: string) {
  const trimmed = value.trim();
  const match = trimmed.match(/^(?:(\d+)(?:\.(\d{1,9}))?|\.(\d{1,9}))$/);

  if (!match) {
    throw new Error("请输入大于 0 且最多 9 位小数的 SUI 数量。");
  }

  const whole = BigInt(match[1] ?? "0");
  const fraction = BigInt((match[2] ?? match[3] ?? "").padEnd(9, "0"));
  const mist = whole * 1_000_000_000n + fraction;

  if (mist <= 0n) {
    throw new Error("请输入大于 0 且最多 9 位小数的 SUI 数量。");
  }

  return mist.toString();
}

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

function VotePageBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden blur-2xl"
      data-testid="vote-page-background"
    >
      <video
        autoPlay
        className="h-full w-full scale-110 object-cover opacity-55 saturate-[0.92] contrast-[1.08]"
        loop
        muted
        playsInline
        preload="auto"
        src="/vote.mp4"
      />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(2,5,10,0.68),rgba(2,8,15,0.56)_46%,rgba(0,0,0,0.82))]" />
    </div>
  );
}

type DappSurfaceProps = {
  initialChapter: ChapterId | "map";
  respectVisitState: boolean;
};

function DappSurface({ initialChapter, respectVisitState }: DappSurfaceProps) {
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
  const [msuiReserve, setMsuiReserve] = useState<ReserveStateView | null>(null);
  const [msuiTreasury, setMsuiTreasury] = useState<TreasuryVaultView | null>(null);
  const [msuiWalletBalance, setMsuiWalletBalance] = useState<bigint | null>(null);
  const [ownedVoterMintPass, setOwnedVoterMintPass] = useState<VoterMintPassView | null>(null);
  const [isMsuiAdmin, setIsMsuiAdmin] = useState(false);
  const [msuiPendingAction, setMsuiPendingAction] = useState<MsuiPendingAction>(null);
  const [msuiDigest, setMsuiDigest] = useState<string>();
  const [msuiError, setMsuiError] = useState<string>();
  const [activeChapter, setActiveChapter] = useState<ChapterId | "map">(initialChapter);
  const [pollResults, setPollResults] = useState<PollResults | null>(null);
  const [votePoll, setVotePoll] = useState<ChapterVotePoll | null>(null);
  const [isPollResultsLoading, setIsPollResultsLoading] = useState(false);
  const [pollResultsError, setPollResultsError] = useState<string>();
  const [isVoteSubmitting, setIsVoteSubmitting] = useState(false);
  const [isVoteAdminPending, setIsVoteAdminPending] = useState(false);
  const [selectedOptionId, setSelectedOptionId] = useState<PollOptionId | null>(null);
  const chapterMenuActions = (
    <button className={appMenuButtonClass} onClick={() => setActiveChapter("map")} type="button">
      章节
    </button>
  );

  const deployment = useMemo(() => (dappConfig.isConfigured ? dappConfig : null), []);
  const msuiDeployment = useMemo(() => (microSuitegyConfig.isConfigured ? microSuitegyConfig : null), []);
  const accountAddress = account?.address;
  const isMsuiMinting = msuiPendingAction !== null;

  const shouldUseVisitState = respectVisitState && initialChapter === "concert";

  useEffect(() => {
    if (!shouldUseVisitState) {
      return;
    }

    if (getHasVisited()) {
      setActiveChapter("map");
      return;
    }

    markVisited();
  }, [shouldUseVisitState]);

  const loadPollResults = useCallback(async () => {
    setIsPollResultsLoading(true);
    setPollResultsError(undefined);

    try {
      const response = await fetchPollResults(CHAPTER_2_POLL_ID);
      setVotePoll(response.poll);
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

  const refreshMsui = useCallback(async () => {
    if (!msuiDeployment) {
      setMsuiReserve(null);
      setMsuiTreasury(null);
      setMsuiWalletBalance(null);
      setOwnedVoterMintPass(null);
      setIsMsuiAdmin(false);
      setMsuiError(undefined);
      return;
    }

    setMsuiError(undefined);

    try {
      const [reserveResponse, treasuryResponse] = await Promise.all([
        client.getObject({
          objectId: msuiDeployment.reserveStateId,
          include: { json: true },
        }),
        client.getObject({
          objectId: msuiDeployment.treasuryVaultId,
          include: { json: true },
        }),
      ]);
      const parsedReserve = parseReserveStateObject(reserveResponse, msuiDeployment.packageId);
      const parsedTreasury = parseTreasuryVaultObject(treasuryResponse, msuiDeployment.packageId);

      if (!parsedReserve) {
        throw new Error("ReserveState 对象没有以可读 Move object 返回。");
      }

      if (!parsedTreasury) {
        throw new Error("TreasuryVault 对象没有以可读 Move object 返回。");
      }

      setMsuiReserve(parsedReserve);
      setMsuiTreasury(parsedTreasury);

      if (!accountAddress) {
        setMsuiWalletBalance(null);
        setOwnedVoterMintPass(null);
        setIsMsuiAdmin(false);
        return;
      }

      try {
        const adminCap = await client.getObject({
          objectId: msuiDeployment.adminCapId,
        });

        setIsMsuiAdmin(objectOwnedByAddress(adminCap, accountAddress));
      } catch {
        setIsMsuiAdmin(false);
      }

      try {
        const ownedMsuiObjects = [];
        let cursor: string | null | undefined;

        do {
          const ownedMsuiPage = await client.listOwnedObjects({
            owner: accountAddress,
            type: `0x2::coin::Coin<${msuiDeployment.msuiCoinType}>`,
            include: { json: true },
            limit: 50,
            cursor,
          });

          ownedMsuiObjects.push(...ownedMsuiPage.objects);
          cursor = ownedMsuiPage.hasNextPage ? ownedMsuiPage.cursor : null;
        } while (cursor);

        const walletBalance = findOwnedMsuiCoinBalance(ownedMsuiObjects, msuiDeployment.msuiCoinType);

        if (walletBalance === null) {
          throw new Error("钱包 MSUI coin balance 没有以可读 coin objects 返回。");
        }

        const ownedVoterPassObjects = await client.listOwnedObjects({
          owner: accountAddress,
          type: `${msuiDeployment.packageId}::msui::VoterMintPass`,
          include: { json: true },
          limit: 50,
        });

        setMsuiWalletBalance(walletBalance);
        setOwnedVoterMintPass(
          findOwnedVoterMintPass(ownedVoterPassObjects.objects as VoterMintPassObjectResponse[], msuiDeployment.packageId),
        );
      } catch (walletError) {
        setMsuiWalletBalance(null);
        setOwnedVoterMintPass(null);
        setMsuiError(getErrorMessage(walletError));
      }
    } catch (refreshError) {
      setMsuiReserve(null);
      setMsuiTreasury(null);
      setMsuiWalletBalance(null);
      setOwnedVoterMintPass(null);
      setIsMsuiAdmin(false);
      setMsuiError(getErrorMessage(refreshError));
    }
  }, [accountAddress, client, msuiDeployment]);

  useEffect(() => {
    if (activeChapter === "strategy") {
      void refreshMsui();
    }
  }, [activeChapter, refreshMsui]);

  const execute = useCallback(
    async (transaction: ReturnType<typeof buildMintTransaction>) => {
      const result = await dAppKit.signAndExecuteTransaction({ transaction });
      const txDigest = getDigest(result);

      if (txDigest) {
        setDigest(txDigest);
      }

      if (isFailedExecution(result)) {
        throw new Error(`交易失败${txDigest ? `: ${txDigest}` : "。"}`);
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

  const handleMsuiMint = useCallback(
    async (suiAmount: string) => {
      if (msuiPendingAction || !msuiDeployment || msuiReserve?.mintPhase !== MINT_PHASE_PUBLIC) {
        return;
      }

      setMsuiPendingAction("public-mint");
      setMsuiError(undefined);
      setMsuiDigest(undefined);

      try {
        const transaction = buildMsuiMintTransaction({
          packageId: msuiDeployment.packageId,
          reserveStateId: msuiDeployment.reserveStateId,
          treasuryVaultId: msuiDeployment.treasuryVaultId,
          amountMist: parseSuiAmountToMist(suiAmount),
        });
        const result = await dAppKit.signAndExecuteTransaction({ transaction });
        const txDigest = getDigest(result);

        if (txDigest) {
          setMsuiDigest(txDigest);
        }

        if (isFailedExecution(result)) {
          throw new Error(`交易失败${txDigest ? `: ${txDigest}` : "。"}`);
        }

        await refreshMsui();
      } catch (mintError) {
        setMsuiError(getErrorMessage(mintError));
      } finally {
        setMsuiPendingAction(null);
      }
    },
    [dAppKit, msuiDeployment, msuiPendingAction, msuiReserve?.mintPhase, refreshMsui],
  );

  const handleVoterPassMint = useCallback(
    async (suiAmount: string) => {
      if (msuiPendingAction || !msuiDeployment || msuiReserve?.mintPhase !== MINT_PHASE_VOTER_PRIORITY || !ownedVoterMintPass) {
        return;
      }

      setMsuiPendingAction("voter-mint");
      setMsuiError(undefined);
      setMsuiDigest(undefined);

      try {
        const transaction = buildMintWithVoterPassTransaction({
          packageId: msuiDeployment.packageId,
          reserveStateId: msuiDeployment.reserveStateId,
          treasuryVaultId: msuiDeployment.treasuryVaultId,
          voterMintPassId: ownedVoterMintPass.objectId,
          amountMist: parseSuiAmountToMist(suiAmount),
        });
        const result = await dAppKit.signAndExecuteTransaction({ transaction });
        const txDigest = getDigest(result);

        if (txDigest) {
          setMsuiDigest(txDigest);
        }

        if (isFailedExecution(result)) {
          throw new Error(`交易失败${txDigest ? `: ${txDigest}` : "。"}`);
        }

        await refreshMsui();
      } catch (mintError) {
        setMsuiError(getErrorMessage(mintError));
      } finally {
        setMsuiPendingAction(null);
      }
    },
    [dAppKit, msuiDeployment, msuiPendingAction, msuiReserve?.mintPhase, ownedVoterMintPass, refreshMsui],
  );

  const handleClaimSftReward = useCallback(async () => {
    if (msuiPendingAction || !deployment || !msuiDeployment || !msuiReserve?.sftRewardEnabled || !ownedSft || !ownedBurnPermit) {
      return;
    }

    setMsuiPendingAction("sft-reward");
    setMsuiError(undefined);
    setMsuiDigest(undefined);

    try {
      const transaction = buildBurnSftForMsuiTransaction({
        packageId: msuiDeployment.packageId,
        reserveStateId: msuiDeployment.reserveStateId,
        sftId: ownedSft.objectId,
        burnPermitId: ownedBurnPermit.objectId,
      });
      const result = await dAppKit.signAndExecuteTransaction({ transaction });
      const txDigest = getDigest(result);

      if (txDigest) {
        setMsuiDigest(txDigest);
      }

      if (isFailedExecution(result)) {
        throw new Error(`交易失败${txDigest ? `: ${txDigest}` : "。"}`);
      }

      await Promise.all([refreshMsui(), refresh()]);
    } catch (claimError) {
      setMsuiError(getErrorMessage(claimError));
    } finally {
      setMsuiPendingAction(null);
    }
  }, [
    dAppKit,
    deployment,
    msuiDeployment,
    msuiPendingAction,
    msuiReserve?.sftRewardEnabled,
    ownedBurnPermit,
    ownedSft,
    refresh,
    refreshMsui,
  ]);

  const executeMsuiAdminTransaction = useCallback(
    async (createTransaction: () => ReturnType<typeof buildMsuiMintTransaction>) => {
      if (msuiPendingAction || !msuiDeployment || !isMsuiAdmin) {
        return;
      }

      setMsuiPendingAction("admin");
      setMsuiError(undefined);
      setMsuiDigest(undefined);

      try {
        const result = await dAppKit.signAndExecuteTransaction({ transaction: createTransaction() });
        const txDigest = getDigest(result);

        if (txDigest) {
          setMsuiDigest(txDigest);
        }

        if (isFailedExecution(result)) {
          throw new Error(`交易失败${txDigest ? `: ${txDigest}` : "。"}`);
        }

        await refreshMsui();
      } catch (adminError) {
        setMsuiError(getErrorMessage(adminError));
      } finally {
        setMsuiPendingAction(null);
      }
    },
    [dAppKit, isMsuiAdmin, msuiDeployment, msuiPendingAction, refreshMsui],
  );

  const handleSetMsuiMintEnabled = useCallback(
    async (enabled: boolean) => {
      if (!msuiDeployment) {
        return;
      }

      await executeMsuiAdminTransaction(() =>
        buildSetMsuiMintEnabledTransaction({
          packageId: msuiDeployment.packageId,
          adminCapId: msuiDeployment.adminCapId,
          reserveStateId: msuiDeployment.reserveStateId,
          enabled,
        }),
      );
    },
    [executeMsuiAdminTransaction, msuiDeployment],
  );

  const handleSetMsuiMintWindow = useCallback(
    async ({
      capSui,
      phase,
      rateMsuiPerSui,
    }: {
      capSui: string;
      phase: number;
      rateMsuiPerSui: string;
    }) => {
      if (!msuiDeployment) {
        return;
      }

      await executeMsuiAdminTransaction(() =>
        buildSetMsuiMintWindowTransaction({
          packageId: msuiDeployment.packageId,
          adminCapId: msuiDeployment.adminCapId,
          reserveStateId: msuiDeployment.reserveStateId,
          phase,
          rateMsuiPerSui,
          capMist: parseSuiAmountToMist(capSui),
        }),
      );
    },
    [executeMsuiAdminTransaction, msuiDeployment],
  );

  const handleMsuiAdminSeedMint = useCallback(
    async ({
      amountSui,
      recipient,
      seedRateMsuiPerSui,
    }: {
      amountSui: string;
      recipient: string;
      seedRateMsuiPerSui: string;
    }) => {
      if (!msuiDeployment) {
        return;
      }

      await executeMsuiAdminTransaction(() =>
        buildMsuiAdminSeedMintTransaction({
          packageId: msuiDeployment.packageId,
          adminCapId: msuiDeployment.adminCapId,
          reserveStateId: msuiDeployment.reserveStateId,
          treasuryVaultId: msuiDeployment.treasuryVaultId,
          amountMist: parseSuiAmountToMist(amountSui),
          seedRateMsuiPerSui,
          recipient,
        }),
      );
    },
    [executeMsuiAdminTransaction, msuiDeployment],
  );

  const handleFundSftRewardPool = useCallback(
    async ({ amountSui }: { amountSui: string }) => {
      if (!msuiDeployment) {
        return;
      }

      await executeMsuiAdminTransaction(() =>
        buildFundSftRewardPoolTransaction({
          packageId: msuiDeployment.packageId,
          adminCapId: msuiDeployment.adminCapId,
          reserveStateId: msuiDeployment.reserveStateId,
          treasuryVaultId: msuiDeployment.treasuryVaultId,
          amountMist: parseSuiAmountToMist(amountSui),
        }),
      );
    },
    [executeMsuiAdminTransaction, msuiDeployment],
  );

  const handleSetSftRewardEnabled = useCallback(
    async (enabled: boolean) => {
      if (!msuiDeployment) {
        return;
      }

      await executeMsuiAdminTransaction(() =>
        buildSetMsuiSftRewardEnabledTransaction({
          packageId: msuiDeployment.packageId,
          adminCapId: msuiDeployment.adminCapId,
          reserveStateId: msuiDeployment.reserveStateId,
          enabled,
        }),
      );
    },
    [executeMsuiAdminTransaction, msuiDeployment],
  );

  const handleCreateVoterMintPass = useCallback(
    async ({ capSui, owner }: { capSui: string; owner: string }) => {
      if (!msuiDeployment) {
        return;
      }

      await executeMsuiAdminTransaction(() =>
        buildCreateVoterMintPassTransaction({
          packageId: msuiDeployment.packageId,
          adminCapId: msuiDeployment.adminCapId,
          owner,
          capMist: parseSuiAmountToMist(capSui),
        }),
      );
    },
    [executeMsuiAdminTransaction, msuiDeployment],
  );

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
        setError("请先连接钱包再投票。");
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

  const handleVoteAdminAction = useCallback(
    async (action: PollAdminAction) => {
      if (!accountAddress) {
        setError("请先连接钱包再控制投票。");
        return;
      }

      setIsVoteAdminPending(true);
      setError(undefined);

      try {
        const issuedAt = new Date();
        const expiresAt = new Date(issuedAt.getTime() + 5 * 60_000);
        const message = createPollAdminMessage({
          action,
          pollId: CHAPTER_2_POLL_ID,
          walletAddress: accountAddress,
          nonce: crypto.randomUUID(),
          issuedAt: issuedAt.toISOString(),
          expiresAt: expiresAt.toISOString(),
        });
        const result = await dAppKit.signPersonalMessage({ message: new TextEncoder().encode(message) });
        await submitSignedPollAdminAction({
          action,
          pollId: CHAPTER_2_POLL_ID,
          message,
          signature: result.signature,
        });
        await loadPollResults();
      } catch (adminError) {
        setError(getErrorMessage(adminError));
      } finally {
        setIsVoteAdminPending(false);
      }
    },
    [accountAddress, dAppKit, loadPollResults],
  );

  if (activeChapter === "map") {
    return (
      <ChapterMap
        connectButton={<ConnectButton />}
        hasSft={Boolean(ownedSft)}
        menuActions={chapterMenuActions}
        onOpenChapter={(chapter) => setActiveChapter(chapter)}
      />
    );
  }

  if (activeChapter === "vote") {
    return (
      <main className="relative isolate h-dvh overflow-x-hidden overflow-y-auto bg-black text-white">
        <VotePageBackground />
        <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_68%_18%,rgba(20,209,255,0.16),transparent_34%),linear-gradient(180deg,rgba(2,5,10,0.3),rgba(0,0,0,0.42))]" />
        <ChapterPageHeader
          leftSlot={chapterMenuActions}
          rightSlot={<ConnectButton />}
          title="第二章 / 脑洞投票"
        />
        <div className="relative z-10">
          <VotePanel
            accountAddress={accountAddress}
            canReopenPoll={votePoll ? new Date(votePoll.closesAt).getTime() > Date.now() : false}
            errorMessage={error ?? pollResultsError}
            hasSft={Boolean(ownedSft)}
            isAdmin={isAdmin}
            isAdminPending={isVoteAdminPending}
            isLoadingResults={isPollResultsLoading}
            isSubmitting={isVoteSubmitting}
            onAdminAction={handleVoteAdminAction}
            onVote={handleVote}
            pollIsOpen={votePoll?.isOpen}
            results={pollResults}
            selectedOptionId={selectedOptionId}
          />
        </div>
      </main>
    );
  }

  if (activeChapter === "strategy") {
    return (
      <main className="relative isolate h-dvh overflow-x-hidden overflow-y-auto bg-black text-white">
        <div className="fixed inset-0 bg-[linear-gradient(115deg,transparent_0_48%,rgba(142,238,180,0.055)_49%,transparent_50%)] bg-[length:22px_22px]" />
        <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_68%_18%,rgba(142,238,180,0.14),transparent_34%),linear-gradient(180deg,#04070d,#09131d_52%,#020409)]" />
        <ChapterPageHeader leftSlot={chapterMenuActions} rightSlot={<ConnectButton />} title="第三章 / Micro SUItegy" />
        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-5 sm:px-7">
          <MicroSuitegyPanel
            accountAddress={accountAddress}
            configState={msuiDeployment && msuiReserve && msuiTreasury ? "ready" : "missing"}
            digest={msuiDigest}
            error={msuiError}
            hasSftRewardClaim={Boolean(deployment && msuiReserve?.sftRewardEnabled && ownedSft && ownedBurnPermit)}
            hasVoterMintPass={Boolean(ownedVoterMintPass)}
            isMintEnabled={Boolean(msuiReserve?.mintEnabled)}
            isMintPending={isMsuiMinting}
            isSftRewardPending={msuiPendingAction === "sft-reward"}
            mintPhase={msuiReserve?.mintPhase ?? MINT_PHASE_CLOSED}
            mintRateText={
              msuiReserve ? `${msuiReserve.activeWindowRateMsuiPerSui.toLocaleString("en-US")} MSUI / SUI` : "1,000 MSUI / SUI"
            }
            onClaimSftReward={handleClaimSftReward}
            onMint={handleMsuiMint}
            onVoterMint={handleVoterPassMint}
            totalMintedText={msuiReserve ? `${formatMsuiBaseUnits(msuiReserve.totalMintedBaseUnits)} MSUI` : "-- MSUI"}
            treasurySuiText={msuiTreasury ? `${formatSuiMist(msuiTreasury.balanceMist)} SUI` : "-- SUI"}
            sftRewardPool={formatSftRewardPool(msuiReserve)}
            voterPassRemainingText={formatVoterPassRemaining(ownedVoterMintPass)}
            walletMsuiText={msuiWalletBalance !== null ? `${formatMsuiBaseUnits(msuiWalletBalance)} MSUI` : "-- MSUI"}
            windowUsageText={
              msuiReserve ? formatWindowUsage(msuiReserve.activeWindowMintedMist, msuiReserve.activeWindowCapMist) : undefined
            }
          />
          <MicroSuitegyAdminPanel
            activeWindowCapSuiText={msuiReserve ? formatSuiMist(msuiReserve.activeWindowCapMist) : "0"}
            activeWindowRateMsuiPerSui={msuiReserve?.activeWindowRateMsuiPerSui ?? 1000}
            isAdmin={isMsuiAdmin}
            isMintEnabled={Boolean(msuiReserve?.mintEnabled)}
            isPending={isMsuiMinting}
            isSftRewardEnabled={Boolean(msuiReserve?.sftRewardEnabled)}
            mintPhase={msuiReserve?.mintPhase ?? MINT_PHASE_CLOSED}
            onAdminSeedMint={handleMsuiAdminSeedMint}
            onCreateVoterMintPass={handleCreateVoterMintPass}
            onFundSftRewardPool={handleFundSftRewardPool}
            onSetMintEnabled={handleSetMsuiMintEnabled}
            onSetMintWindow={handleSetMsuiMintWindow}
            onSetSftRewardEnabled={handleSetSftRewardEnabled}
          />
        </div>
      </main>
    );
  }

  return (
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
      menuActions={chapterMenuActions}
      onMobileMintClose={() => setIsMintSheetOpen(false)}
      onMobileMintOpen={() => setIsMintSheetOpen(true)}
      title="第一章 / 停机演唱会"
      visual={(isConcertStarted) => <LoopPreview isActive={isConcertStarted} />}
    >
      <div className="space-y-4">
        {isLoading ? (
          <div
            aria-live="polite"
            className="rounded-md border border-white/10 bg-white/5 px-4 py-3 font-mono text-xs uppercase tracking-[0.12em] text-[#a6e6ff]"
            role="status"
          >
            Syncing on-chain state...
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
  );
}

export type DappExperienceProps = {
  initialChapter?: ChapterId | "map";
  respectVisitState?: boolean;
};

export default function DappExperience({
  initialChapter = "concert",
  respectVisitState = true,
}: DappExperienceProps = {}) {
  return (
    <Providers>
      <DappSurface initialChapter={initialChapter} respectVisitState={respectVisitState} />
    </Providers>
  );
}
