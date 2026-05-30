import { Droplet } from "lucide-react";
import type { MintConfigView } from "@/lib/sui/objects";

type MintPanelProps = {
  config: MintConfigView | null;
  deploymentReady: boolean;
  walletConnected: boolean;
  imageUrl: string;
  isMinting: boolean;
  digest?: string;
  error?: string;
  onImageUrlChange: (value: string) => void;
  onMint: () => void;
};

export function MintPanel(props: MintPanelProps) {
  const maxSupplyReached = props.config ? props.config.mintCount >= props.config.maxMintCount : false;
  const mintedCount = props.config ? props.config.mintCount.toLocaleString("en-US") : "--";
  const maxMintCount = props.config ? props.config.maxMintCount.toLocaleString("en-US") : "--";
  const disabled =
    !props.deploymentReady ||
    !props.walletConnected ||
    !props.config ||
    !props.config.mintEnabled ||
    maxSupplyReached ||
    !props.imageUrl.trim() ||
    props.isMinting;

  return (
    <div className="mx-auto w-full max-w-[18.75rem] animate-raft-sway lg:ml-auto lg:mr-0">
      <div className="group relative flex flex-col gap-5 overflow-hidden rounded-xl border border-white/10 bg-[rgba(16,19,26,0.4)] p-4 opacity-100 shadow-[0_16px_38px_rgba(0,0,0,0.46)] backdrop-blur-[24px] transition-opacity duration-300 lg:opacity-70 lg:hover:opacity-100 lg:focus-within:opacity-100">
        <div className="absolute left-0 top-0 h-12 w-12 rounded-tl-xl border-l-2 border-t-2 border-[#adc7ff]/30 drop-shadow-[0_0_5px_rgba(173,199,255,0.5)]" />
        <div className="absolute bottom-0 right-0 h-12 w-12 rounded-br-xl border-b-2 border-r-2 border-[#adc7ff]/30 drop-shadow-[0_0_5px_rgba(173,199,255,0.5)]" />

        <div className="space-y-1.5">
          <span className="font-mono text-[10px] font-medium uppercase tracking-widest text-[#14d1ff] drop-shadow-md">
            Free Mint
          </span>
          <h2 className="font-display text-xl font-bold leading-7 text-[#e1e2eb] drop-shadow-xl [text-shadow:0_0_10px_rgba(173,199,255,0.3)]">
            Sui Outage #3
          </h2>
          <p className="text-xs leading-5 text-[#c1c6d6] drop-shadow-md">Mint your personalized rescue edition.</p>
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
          <button
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#adc7ff]/20 bg-[#1a73e8]/90 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-[0_0_16px_rgba(26,115,232,0.38)] backdrop-blur-md transition-all duration-300 hover:bg-[#1a73e8] hover:shadow-[0_0_24px_rgba(26,115,232,0.7)] disabled:cursor-not-allowed disabled:opacity-55"
            disabled={disabled}
            onClick={props.onMint}
            type="button"
          >
            <Droplet className="h-4 w-4" />
            Mint Now
          </button>
          <p className="text-center text-[11px] leading-4 text-gray-400 drop-shadow-md">Connect your wallet to get started.</p>
          {props.digest ? <p className="break-all text-center font-mono text-xs text-[#adc7ff]">Digest: {props.digest}</p> : null}
          {props.error ? <p className="text-xs text-[#ffb4ab]">{props.error}</p> : null}
        </div>
      </div>
    </div>
  );
}
