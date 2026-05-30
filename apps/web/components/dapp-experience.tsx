"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useCurrentAccount, useCurrentClient, useDAppKit } from "@mysten/dapp-kit-react";
import { ConnectButton } from "@mysten/dapp-kit-react/ui";
import { Providers } from "@/app/providers";
import { AdminPanel } from "@/components/admin-panel";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MintPanel } from "@/components/mint-panel";
import { dappConfig } from "@/lib/sui/config";
import { objectOwnedByAddress, parseMintConfigObject, type MintConfigView } from "@/lib/sui/objects";
import {
  buildMintTransaction,
  buildSetMetadataTransaction,
  buildSetMintEnabledTransaction,
} from "@/lib/sui/transactions";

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

function LoopPreview() {
  return (
    <div className="pointer-events-none relative h-full w-full overflow-visible">
      <video
        autoPlay
        className="absolute left-[46%] top-1/2 h-[166%] w-[166%] -translate-x-1/2 -translate-y-1/2 object-cover opacity-90"
        loop
        muted
        playsInline
        preload="auto"
        src="/bg.mp4"
      />
      <div className="absolute -inset-[34%] bg-[radial-gradient(ellipse_at_42%_48%,rgba(0,0,0,0.02)_0%,rgba(0,0,0,0.1)_20%,rgba(0,0,0,0.44)_46%,rgba(0,0,0,0.84)_70%,#000_100%)]" />
      <div className="absolute -inset-[34%] bg-[linear-gradient(90deg,#000_0%,rgba(0,0,0,0.78)_7%,rgba(0,0,0,0.48)_22%,rgba(0,0,0,0.16)_42%,transparent_58%,rgba(0,0,0,0.84)_84%,#000_100%)]" />
      <div className="absolute -inset-[34%] bg-[linear-gradient(180deg,#000_0%,rgba(0,0,0,0.82)_16%,rgba(0,0,0,0.14)_38%,transparent_52%,rgba(0,0,0,0.68)_78%,#000_100%)]" />
    </div>
  );
}

function DeploymentNotice() {
  if (dappConfig.isConfigured) {
    return null;
  }

  return (
    <Card className="border-[#ffb4ab]/30 bg-[#2a1718]/72">
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <Badge tone="danger">Setup Required</Badge>
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#ffdad6]">
            {dappConfig.network}
          </span>
        </div>
        <CardTitle className="text-base">Missing deployment variables</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm leading-6 text-[#ffdad6]">{dappConfig.missing.join(", ")}</p>
      </CardContent>
    </Card>
  );
}

function DappSurface() {
  const account = useCurrentAccount();
  const client = useCurrentClient();
  const dAppKit = useDAppKit();
  const [config, setConfig] = useState<MintConfigView | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [isMintSheetOpen, setIsMintSheetOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isMinting, setIsMinting] = useState(false);
  const [isAdminPending, setIsAdminPending] = useState(false);
  const [digest, setDigest] = useState<string>();
  const [error, setError] = useState<string>();

  const deployment = useMemo(() => (dappConfig.isConfigured ? dappConfig : null), []);
  const accountAddress = account?.address;

  const refresh = useCallback(async () => {
    if (!deployment) {
      setConfig(null);
      setIsAdmin(false);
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
        return;
      }

      const adminCap = await client.getObject({
        objectId: deployment.adminCapId,
      });
      setIsAdmin(objectOwnedByAddress(adminCap, accountAddress));
    } catch (refreshError) {
      setConfig(null);
      setIsAdmin(false);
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
          imageUrl: imageUrl.trim(),
        }),
      );
      setImageUrl("");
    } catch (mintError) {
      setError(getErrorMessage(mintError));
    } finally {
      setIsMinting(false);
    }
  }, [deployment, execute, imageUrl]);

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

  return (
    <AppShell
      connectButton={<ConnectButton />}
      isMobileMintOpen={isMintSheetOpen}
      onMobileMintClose={() => setIsMintSheetOpen(false)}
      onMobileMintOpen={() => setIsMintSheetOpen(true)}
      visual={<LoopPreview />}
    >
      <div className="space-y-4">
        <DeploymentNotice />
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
          imageUrl={imageUrl}
          isMinting={isMinting}
          onImageUrlChange={setImageUrl}
          onMint={handleMint}
          walletConnected={Boolean(account)}
        />
        <AdminPanel
          description={config?.description ?? ""}
          isAdmin={isAdmin}
          isMintEnabled={config?.mintEnabled ?? false}
          isPending={isAdminPending}
          name={config?.name ?? ""}
          onSaveMetadata={handleSaveMetadata}
          onSetMintEnabled={handleSetMintEnabled}
        />
      </div>
    </AppShell>
  );
}

export default function DappExperience() {
  return (
    <Providers>
      <DappSurface />
    </Providers>
  );
}
