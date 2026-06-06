import { Droplet } from "lucide-react";
import type { BurnPermitView, MintConfigView, OutageSftView } from "@/lib/sui/objects";

type MintPanelProps = {
  config: MintConfigView | null;
  deploymentReady: boolean;
  walletConnected: boolean;
  isMinting: boolean;
  ownedBurnPermit?: BurnPermitView | null;
  ownedSft?: OutageSftView | null;
  digest?: string;
  error?: string;
  onBurn: () => void;
  onMint: () => void;
};

export function MintPanel(props: MintPanelProps) {
  const maxSupplyReached = props.config ? props.config.mintCount >= props.config.maxMintCount : false;
  const hasOwnedSft = Boolean(props.ownedSft);
  const canBurnSft = Boolean(props.ownedSft && props.ownedBurnPermit);
  const mintedCount = props.config ? props.config.mintCount.toLocaleString("en-US") : "--";
  const maxMintCount = props.config ? props.config.maxMintCount.toLocaleString("en-US") : "--";
  const collectionName = props.config?.name ?? "Sui Outage #3";
  const collectionDescription = props.config?.description ?? "Mint your personalized rescue edition.";
  const mintStatus = props.config?.mintEnabled ? "Mint Open" : "Mint Paused";
  const helperText = !props.deploymentReady
    ? "Deployment is not configured."
    : !props.walletConnected
      ? "Connect your wallet to get started."
      : !props.config
        ? "Syncing mint configuration."
        : maxSupplyReached
          ? "Max supply reached."
          : canBurnSft
            ? "Burn permit detected. You can burn this SFT."
            : hasOwnedSft
            ? "This wallet already holds an Outage SFT."
            : !props.config.mintEnabled
              ? "Minting is paused."
              : "Ready to mint your soulbound outage proof.";
  const disabled =
    !props.deploymentReady ||
    !props.walletConnected ||
    !props.config ||
    props.isMinting ||
    (!canBurnSft && (!props.config.mintEnabled || maxSupplyReached || hasOwnedSft));
  const buttonLabel = canBurnSft ? "Burn SFT" : hasOwnedSft ? "Already Minted" : "Mint Now";
  const handleAction = canBurnSft ? props.onBurn : props.onMint;
  const errorMessage = props.error
    ? `${props.error}${props.error.endsWith(".") ? "" : "."} Reconnect wallet and try again.`
    : undefined;

  return (
    <div className="mx-auto w-full max-w-[18.75rem] motion-safe:animate-raft-sway lg:ml-auto lg:mr-0">
      <div className="group relative flex flex-col gap-5 overflow-hidden rounded-xl border border-white/10 bg-[rgba(16,19,26,0.4)] p-4 opacity-100 shadow-[0_16px_38px_rgba(0,0,0,0.46)] backdrop-blur-[24px] transition-opacity duration-300 lg:opacity-70 lg:hover:opacity-100 lg:focus-within:opacity-100">
        <div className="absolute left-0 top-0 h-12 w-12 rounded-tl-xl border-l-2 border-t-2 border-[#adc7ff]/30 drop-shadow-[0_0_5px_rgba(173,199,255,0.5)]" />
        <div className="absolute bottom-0 right-0 h-12 w-12 rounded-br-xl border-b-2 border-r-2 border-[#adc7ff]/30 drop-shadow-[0_0_5px_rgba(173,199,255,0.5)]" />

        <div className="space-y-1.5">
          <span className="font-mono text-[10px] font-medium uppercase tracking-widest text-[#14d1ff] drop-shadow-md">
            Free Mint
          </span>
          <h2 className="font-display text-xl font-bold leading-7 text-[#e1e2eb] drop-shadow-xl [text-shadow:0_0_10px_rgba(173,199,255,0.3)]">
            {collectionName}
          </h2>
          <p className="text-xs leading-5 text-[#c1c6d6] drop-shadow-md">{collectionDescription}</p>
        </div>

        <div className="flex items-baseline gap-2 drop-shadow-lg">
          <span className="font-display text-4xl font-bold text-[#adc7ff] [text-shadow:0_0_10px_rgba(173,199,255,0.3)]">
            0
          </span>
          <span className="font-display text-xl font-bold text-[#adc7ff]">SUI</span>
        </div>

        <div className="flex items-center justify-between border-y border-white/10 py-3 font-mono text-xs drop-shadow-md">
          <span className="text-gray-300">Supply</span>
          <div>
            <span className="text-[#e1e2eb]">{mintedCount}</span>
            <span className="text-gray-400"> / {maxMintCount}</span>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.12em]">
            <span className="text-gray-400">Status</span>
            <span className={props.config?.mintEnabled ? "text-[#8eeeb4]" : "text-[#ffb4ab]"}>{mintStatus}</span>
          </div>
          {props.ownedSft ? (
            <div className="overflow-hidden rounded-lg border border-[#adc7ff]/20 bg-white/[0.04]">
              <img
                alt={`Owned Outage SFT #${props.ownedSft.serial}`}
                className="aspect-square w-full object-cover"
                src={props.ownedSft.imageUrl}
              />
              <div className="flex items-center justify-between px-3 py-2 font-mono text-[11px] uppercase tracking-[0.12em]">
                <span className="text-[#8eeeb4]">Owned</span>
                <span className="text-[#c1c6d6]">Serial #{props.ownedSft.serial}</span>
              </div>
            </div>
          ) : null}
          <button
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-[#adc7ff]/20 bg-[#1a73e8]/90 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-[0_0_16px_rgba(26,115,232,0.38)] backdrop-blur-md transition-[background-color,box-shadow,opacity] duration-300 hover:bg-[#1a73e8] hover:shadow-[0_0_24px_rgba(26,115,232,0.7)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14d1ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070d] disabled:cursor-not-allowed disabled:opacity-55"
            disabled={disabled}
            onClick={handleAction}
            type="button"
          >
            <Droplet className="h-4 w-4" />
            {buttonLabel}
          </button>
          <p className="text-center text-[11px] leading-4 text-gray-400 drop-shadow-md">{helperText}</p>
          {props.digest ? <p className="break-all text-center font-mono text-xs text-[#adc7ff]">Digest: {props.digest}</p> : null}
          {errorMessage ? (
            <p className="text-xs text-[#ffb4ab]" role="alert">
              {errorMessage}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
