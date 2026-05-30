import { useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { CloudUpload, Droplet, Sparkles, UserRound } from "lucide-react";
import type { MintConfigView } from "@/lib/sui/objects";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

function mintButtonLabel(props: MintPanelProps) {
  if (!props.deploymentReady) return "Setup Required";
  if (!props.walletConnected) return "Connect Wallet First";
  if (!props.config) return "Loading Config";
  if (!props.config.mintEnabled) return "Mint Paused";
  if (!props.imageUrl.trim()) return "Avatar Required";
  if (props.isMinting) return "Minting...";
  return "Mint Now";
}

function LifesaverPreview({ imageUrl }: { imageUrl: string }) {
  const hasImage = Boolean(imageUrl.trim());

  return (
    <div className="flex flex-col items-center">
      <div className="relative mt-2 h-36 w-56">
        <div className="absolute left-1/2 top-[54%] h-24 w-52 -translate-x-1/2 -translate-y-1/2 rounded-[999px] border-[18px] border-[#d9d9d9] bg-[#555] shadow-[0_22px_38px_rgba(0,0,0,0.58),inset_0_0_18px_rgba(0,0,0,0.58)]" />
        <div className="absolute left-1/2 top-[54%] h-12 w-28 -translate-x-1/2 -translate-y-1/2 rounded-[999px] bg-[#0a1018] shadow-[inset_0_0_18px_rgba(0,0,0,0.8)]" />
        <div className="absolute left-1/2 top-[25%] -translate-x-1/2 text-[14px] font-black tracking-[0.16em] text-[#111]">
          UPTIME
        </div>
        <div className="absolute left-1/2 top-[53%] grid h-20 w-20 -translate-x-1/2 -translate-y-1/2 place-items-center overflow-hidden rounded-full border-4 border-[#2a87ff] bg-[#172437] shadow-[0_0_26px_rgba(35,123,255,0.48)]">
          {hasImage ? (
            <img alt="Avatar preview" className="h-full w-full object-cover" src={imageUrl} />
          ) : (
            <UserRound className="h-10 w-10 text-[#7aaeff]" />
          )}
        </div>
        <div className="absolute inset-x-5 bottom-1 h-4 rounded-full border border-white/15 bg-black/45 blur-[0.2px]" />
      </div>
      <p className="mt-3 text-center text-sm leading-6 text-[#a6a9b2]">Your avatar will appear inside the lifesaver ring.</p>
    </div>
  );
}

export function MintPanel(props: MintPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string>();
  const disabled =
    !props.deploymentReady ||
    !props.walletConnected ||
    !props.config ||
    !props.config.mintEnabled ||
    !props.imageUrl.trim() ||
    props.isMinting;
  const label = mintButtonLabel(props);

  function useAvatarFile(file: File | undefined) {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setUploadError("Please upload a PNG, JPG, or WEBP image.");
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      setUploadError("Avatar must be 5MB or smaller.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        props.onImageUrlChange(reader.result);
        setUploadError(undefined);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    useAvatarFile(event.target.files?.[0]);
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    useAvatarFile(event.dataTransfer.files?.[0]);
  }

  return (
    <div className="rounded-2xl border border-[#2c3440] bg-[#080d13]/88 p-6 shadow-[0_0_80px_rgba(0,0,0,0.42)] backdrop-blur-xl sm:p-7">
      <div className="border-b border-white/10 pb-5">
        <div className="mb-3 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#2d82ff]">
          {props.config?.mintEnabled ? "Free Mint" : "Mint Paused"}
        </div>
        <h2 className="text-4xl font-black leading-tight tracking-normal sm:text-5xl">
          {props.config?.name ?? "Sui Outage #3"}
        </h2>
        <p className="mt-3 text-base leading-7 text-[#aeb4c0]">
          {props.config?.description ?? "Mint your personalized rescue edition."}
        </p>
        <div className="mt-7 text-[42px] font-black leading-none text-[#6ea5ff]">0 SUI</div>
        <div className="mt-5 flex items-center gap-3 text-sm text-[#aeb4c0]">
          <span>Supply</span>
          <span className="h-1 w-1 rounded-full bg-[#777d88]" />
          <span className="text-white">{props.config ? props.config.mintCount.toLocaleString() : "--"}</span>
          <span>/ 10,000</span>
        </div>
      </div>

      <div className="space-y-5 py-5">
        <div>
          <div className="mb-4 flex items-center gap-3 text-base font-semibold">
            <span className="grid h-7 w-7 place-items-center rounded-full border border-[#2d82ff] text-sm text-[#5b9cff]">1</span>
            Upload your avatar
          </div>
          <input
            ref={inputRef}
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={handleFileChange}
            type="file"
          />
          <button
            className="grid min-h-36 w-full place-items-center rounded-2xl border border-dashed border-[#67707d] bg-[#080d13]/70 p-5 text-center transition hover:border-[#2d82ff] hover:bg-[#0f1824]/80"
            onClick={() => inputRef.current?.click()}
            onDragOver={(event) => event.preventDefault()}
            onDrop={handleDrop}
            type="button"
          >
            <span>
              <CloudUpload className="mx-auto h-14 w-14 text-[#2d82ff]" />
              <span className="mt-3 block text-sm text-[#b5bac4]">Drag & drop or click to upload</span>
              <span className="mt-1 block text-xs text-[#858b96]">PNG, JPG or WEBP (max 5MB)</span>
            </span>
          </button>
          <label className="mt-3 block text-xs text-[#8d94a0]">
            Hosted image URL
            <Input
              className="mt-2 h-10 bg-[#070b10]/80 text-sm"
              placeholder="https://example.com/avatar.png"
              value={props.imageUrl.startsWith("data:") ? "" : props.imageUrl}
              onChange={(event) => {
                props.onImageUrlChange(event.target.value);
                setUploadError(undefined);
              }}
            />
          </label>
          {uploadError ? <p className="mt-2 text-sm text-[#ffb4ab]">{uploadError}</p> : null}
        </div>

        <div>
          <div className="mb-3 flex items-center gap-3 text-base font-semibold">
            <span className="grid h-7 w-7 place-items-center rounded-full border border-[#2d82ff] text-sm text-[#5b9cff]">2</span>
            Preview in lifesaver ring
          </div>
          <LifesaverPreview imageUrl={props.imageUrl} />
        </div>
      </div>

      <div className="border-t border-white/10 pt-5">
        <div className="mb-5 grid gap-3 text-sm text-[#aeb4c0]">
          <div className="flex items-center gap-3">
            <Sparkles className="h-5 w-5 text-[#2d82ff]" />
            Animated loop NFT
          </div>
          <div className="flex items-center gap-3">
            <UserRound className="h-5 w-5 text-[#2d82ff]" />
            Personalized with your avatar
          </div>
        </div>

        <Button className="h-16 w-full rounded-xl text-2xl" disabled={disabled} onClick={props.onMint} type="button">
          <Droplet className="h-8 w-8" />
          {label}
        </Button>

        {props.digest ? <p className="mt-4 break-all text-center font-mono text-xs text-[#8fc2ff]">Digest: {props.digest}</p> : null}
        {props.error ? <p className="mt-4 text-sm text-[#ffb4ab]">{props.error}</p> : null}
        <p className="mt-3 text-center text-sm text-[#8d94a0]">Connect your wallet to get started.</p>
      </div>
    </div>
  );
}
