"use client";

import { useEffect, useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type MsuiAdminFieldErrors = {
  rewardAmount?: string;
  seedAmount?: string;
  seedRate?: string;
  seedRecipient?: string;
  voterCap?: string;
  voterWallet?: string;
  windowCap?: string;
  windowRate?: string;
};

export type MicroSuitegyAdminPanelProps = {
  activeWindowCapSuiText: string;
  activeWindowRateMsuiPerSui: number;
  isAdmin: boolean;
  isMintEnabled: boolean;
  isPending: boolean;
  isSftRewardEnabled: boolean;
  mintPhase: number;
  onAdminSeedMint: (options: {
    amountSui: string;
    recipient: string;
    seedRateMsuiPerSui: string;
  }) => void;
  onCreateVoterMintPass: (options: { capSui: string; owner: string }) => void;
  onFundSftRewardPool: (options: { amountSui: string }) => void;
  onSetMintEnabled: (enabled: boolean) => void;
  onSetMintWindow: (options: {
    capSui: string;
    phase: number;
    rateMsuiPerSui: string;
  }) => void;
  onSetSftRewardEnabled: (enabled: boolean) => void;
};

function isPositiveWholeNumber(value: string) {
  const trimmed = value.trim();

  return /^\d+$/.test(trimmed) && BigInt(trimmed) > 0n;
}

function isPositiveSuiAmount(value: string) {
  const trimmed = value.trim();
  const match = trimmed.match(/^(?:(\d+)(?:\.(\d{1,9}))?|\.(\d{1,9}))$/);

  if (!match) {
    return false;
  }

  const whole = BigInt(match[1] ?? "0");
  const fraction = BigInt((match[2] ?? match[3] ?? "").padEnd(9, "0"));

  return whole * 1_000_000_000n + fraction > 0n;
}

function fieldLabelClass() {
  return "space-y-2 text-sm";
}

function fieldCaptionClass() {
  return "text-[#c1c6d6]";
}

function errorTextClass() {
  return "mt-1 text-xs leading-5 text-[#ffb4ab]";
}

function trimInput(value: string) {
  return value.trim();
}

export function MicroSuitegyAdminPanel({
  activeWindowCapSuiText,
  activeWindowRateMsuiPerSui,
  isAdmin,
  isMintEnabled,
  isPending,
  isSftRewardEnabled,
  mintPhase,
  onAdminSeedMint,
  onCreateVoterMintPass,
  onFundSftRewardPool,
  onSetMintEnabled,
  onSetMintWindow,
  onSetSftRewardEnabled,
}: MicroSuitegyAdminPanelProps) {
  const [fieldErrors, setFieldErrors] = useState<MsuiAdminFieldErrors>({});
  const [windowPhase, setWindowPhase] = useState(String(mintPhase));
  const [windowRate, setWindowRate] = useState(String(activeWindowRateMsuiPerSui));
  const [windowCap, setWindowCap] = useState(activeWindowCapSuiText);
  const [seedAmount, setSeedAmount] = useState("");
  const [seedRate, setSeedRate] = useState(String(activeWindowRateMsuiPerSui));
  const [seedRecipient, setSeedRecipient] = useState("");
  const [rewardAmount, setRewardAmount] = useState("");
  const [voterWallet, setVoterWallet] = useState("");
  const [voterCap, setVoterCap] = useState("100");

  useEffect(() => {
    setWindowPhase(String(mintPhase));
    setWindowRate(String(activeWindowRateMsuiPerSui));
    setWindowCap(activeWindowCapSuiText);
    setSeedRate(String(activeWindowRateMsuiPerSui));
  }, [activeWindowCapSuiText, activeWindowRateMsuiPerSui, mintPhase]);

  if (!isAdmin) {
    return null;
  }

  function clearError(field: keyof MsuiAdminFieldErrors) {
    setFieldErrors((currentErrors) => ({ ...currentErrors, [field]: undefined }));
  }

  function handleSaveWindow() {
    const nextErrors: MsuiAdminFieldErrors = {
      windowCap: isPositiveSuiAmount(windowCap) ? undefined : "请输入正数窗口上限。",
      windowRate: isPositiveWholeNumber(windowRate) ? undefined : "请输入整数 MSUI-per-SUI rate。",
    };

    setFieldErrors((currentErrors) => ({ ...currentErrors, ...nextErrors }));

    if (nextErrors.windowCap || nextErrors.windowRate) {
      return;
    }

    onSetMintWindow({
      capSui: trimInput(windowCap),
      phase: Number(windowPhase),
      rateMsuiPerSui: trimInput(windowRate),
    });
  }

  function handleSeedMint() {
    const nextErrors: MsuiAdminFieldErrors = {
      seedAmount: isPositiveSuiAmount(seedAmount) ? undefined : "请输入 Seed SUI 数量。",
      seedRate: isPositiveWholeNumber(seedRate) ? undefined : "请输入整数 Seed rate。",
      seedRecipient: trimInput(seedRecipient) ? undefined : "请输入 Seed 接收钱包。",
    };

    setFieldErrors((currentErrors) => ({ ...currentErrors, ...nextErrors }));

    if (nextErrors.seedAmount || nextErrors.seedRate || nextErrors.seedRecipient) {
      return;
    }

    onAdminSeedMint({
      amountSui: trimInput(seedAmount),
      recipient: trimInput(seedRecipient),
      seedRateMsuiPerSui: trimInput(seedRate),
    });
  }

  function handleFundRewards() {
    const nextError = isPositiveSuiAmount(rewardAmount) ? undefined : "请输入奖励池 SUI 金额。";
    setFieldErrors((currentErrors) => ({ ...currentErrors, rewardAmount: nextError }));

    if (nextError) {
      return;
    }

    onFundSftRewardPool({ amountSui: trimInput(rewardAmount) });
  }

  function handleCreateVoterPass() {
    const nextErrors: MsuiAdminFieldErrors = {
      voterCap: isPositiveSuiAmount(voterCap) ? undefined : "请输入 Voter Pass SUI 上限。",
      voterWallet: trimInput(voterWallet) ? undefined : "请输入 Voter 钱包。",
    };

    setFieldErrors((currentErrors) => ({ ...currentErrors, ...nextErrors }));

    if (nextErrors.voterCap || nextErrors.voterWallet) {
      return;
    }

    onCreateVoterMintPass({ capSui: trimInput(voterCap), owner: trimInput(voterWallet) });
  }

  return (
    <section
      aria-label="MSUI Admin 面板"
      className="mt-4 rounded-lg border border-[#8eeeb4]/20 bg-[#06110f]/72 p-4 shadow-[0_18px_42px_rgba(0,0,0,0.32)]"
    >
      <div className="flex flex-col gap-2 border-b border-white/10 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8eeeb4]">
            MSUI Admin
          </p>
          <h3 className="mt-1 text-base font-semibold text-white">发行操作</h3>
        </div>
        <span className="inline-flex min-h-8 items-center gap-2 rounded-md border border-[#8eeeb4]/25 bg-[#8eeeb4]/10 px-3 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8eeeb4]">
          <ShieldCheck aria-hidden="true" className="h-4 w-4" />
          AdminCap
        </span>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-white/10 bg-white/[0.035] p-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className={fieldLabelClass()}>
              <span className={fieldCaptionClass()}>Mint 阶段</span>
              <select
                className="min-h-11 w-full rounded-md border border-white/10 bg-[#060a12]/80 px-3 text-sm text-white outline-none transition focus-visible:border-[#14d1ff] focus-visible:ring-2 focus-visible:ring-[#14d1ff]/35 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={isPending}
                value={windowPhase}
                onChange={(event) => setWindowPhase(event.target.value)}
              >
                <option value="0">关闭</option>
                <option value="1">Voter 优先</option>
                <option value="2">公开</option>
              </select>
            </label>
            <label className={fieldLabelClass()}>
              <span className={fieldCaptionClass()}>窗口 rate</span>
              <Input
                aria-invalid={Boolean(fieldErrors.windowRate)}
                disabled={isPending}
                inputMode="numeric"
                value={windowRate}
                onChange={(event) => {
                  setWindowRate(event.target.value);
                  clearError("windowRate");
                }}
              />
              {fieldErrors.windowRate ? <p className={errorTextClass()}>{fieldErrors.windowRate}</p> : null}
            </label>
            <label className={fieldLabelClass()}>
              <span className={fieldCaptionClass()}>窗口上限 (SUI)</span>
              <Input
                aria-invalid={Boolean(fieldErrors.windowCap)}
                disabled={isPending}
                inputMode="decimal"
                value={windowCap}
                onChange={(event) => {
                  setWindowCap(event.target.value);
                  clearError("windowCap");
                }}
              />
              {fieldErrors.windowCap ? <p className={errorTextClass()}>{fieldErrors.windowCap}</p> : null}
            </label>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Button disabled={isPending} onClick={handleSaveWindow} type="button" variant="secondary">
              保存窗口
            </Button>
            <Button
              disabled={isPending}
              onClick={() => onSetMintEnabled(!isMintEnabled)}
              type="button"
              variant={isMintEnabled ? "danger" : "primary"}
            >
              {isPending ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : null}
              {isMintEnabled ? "暂停 Mint" : "开启 Mint"}
            </Button>
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-white/[0.035] p-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className={fieldLabelClass()}>
              <span className={fieldCaptionClass()}>Seed 数量 (SUI)</span>
              <Input
                aria-invalid={Boolean(fieldErrors.seedAmount)}
                disabled={isPending}
                inputMode="decimal"
                value={seedAmount}
                onChange={(event) => {
                  setSeedAmount(event.target.value);
                  clearError("seedAmount");
                }}
              />
              {fieldErrors.seedAmount ? <p className={errorTextClass()}>{fieldErrors.seedAmount}</p> : null}
            </label>
            <label className={fieldLabelClass()}>
              <span className={fieldCaptionClass()}>Seed rate</span>
              <Input
                aria-invalid={Boolean(fieldErrors.seedRate)}
                disabled={isPending}
                inputMode="numeric"
                value={seedRate}
                onChange={(event) => {
                  setSeedRate(event.target.value);
                  clearError("seedRate");
                }}
              />
              {fieldErrors.seedRate ? <p className={errorTextClass()}>{fieldErrors.seedRate}</p> : null}
            </label>
            <label className={fieldLabelClass()}>
              <span className={fieldCaptionClass()}>Seed 接收地址</span>
              <Input
                aria-invalid={Boolean(fieldErrors.seedRecipient)}
                disabled={isPending}
                spellCheck={false}
                value={seedRecipient}
                onChange={(event) => {
                  setSeedRecipient(event.target.value);
                  clearError("seedRecipient");
                }}
              />
              {fieldErrors.seedRecipient ? <p className={errorTextClass()}>{fieldErrors.seedRecipient}</p> : null}
            </label>
          </div>
          <Button className="mt-3 w-full" disabled={isPending} onClick={handleSeedMint} type="button" variant="secondary">
            Seed Mint
          </Button>
        </div>

        <div className="rounded-lg border border-white/10 bg-white/[0.035] p-3">
          <label className={fieldLabelClass()}>
            <span className={fieldCaptionClass()}>奖励池金额 (SUI)</span>
            <Input
              aria-invalid={Boolean(fieldErrors.rewardAmount)}
              disabled={isPending}
              inputMode="decimal"
              value={rewardAmount}
              onChange={(event) => {
                setRewardAmount(event.target.value);
                clearError("rewardAmount");
              }}
            />
            {fieldErrors.rewardAmount ? <p className={errorTextClass()}>{fieldErrors.rewardAmount}</p> : null}
          </label>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Button disabled={isPending} onClick={handleFundRewards} type="button" variant="secondary">
              注入奖励池
            </Button>
            <Button
              disabled={isPending}
              onClick={() => onSetSftRewardEnabled(!isSftRewardEnabled)}
              type="button"
              variant={isSftRewardEnabled ? "danger" : "primary"}
            >
              {isSftRewardEnabled ? "暂停奖励" : "开启奖励"}
            </Button>
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-white/[0.035] p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={fieldLabelClass()}>
              <span className={fieldCaptionClass()}>Voter 钱包</span>
              <Input
                aria-invalid={Boolean(fieldErrors.voterWallet)}
                disabled={isPending}
                spellCheck={false}
                value={voterWallet}
                onChange={(event) => {
                  setVoterWallet(event.target.value);
                  clearError("voterWallet");
                }}
              />
              {fieldErrors.voterWallet ? <p className={errorTextClass()}>{fieldErrors.voterWallet}</p> : null}
            </label>
            <label className={fieldLabelClass()}>
              <span className={fieldCaptionClass()}>Voter 上限 (SUI)</span>
              <Input
                aria-invalid={Boolean(fieldErrors.voterCap)}
                disabled={isPending}
                inputMode="decimal"
                value={voterCap}
                onChange={(event) => {
                  setVoterCap(event.target.value);
                  clearError("voterCap");
                }}
              />
              {fieldErrors.voterCap ? <p className={errorTextClass()}>{fieldErrors.voterCap}</p> : null}
            </label>
          </div>
          <Button className="mt-3 w-full" disabled={isPending} onClick={handleCreateVoterPass} type="button" variant="secondary">
            创建 Voter Pass
          </Button>
        </div>
      </div>
    </section>
  );
}
