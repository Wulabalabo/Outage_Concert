"use client";

import { Droplet, RadioTower } from "lucide-react";
import { ChapterPageHeader } from "@/components/chapter-page-header";

export type ChapterId = "concert" | "vote" | "strategy";

type ChapterMapProps = {
  connectButton?: React.ReactNode;
  hasSft: boolean;
  menuActions?: React.ReactNode;
  onOpenChapter: (chapter: ChapterId) => void;
};

const cardBaseClass =
  "flex min-h-[25rem] flex-col overflow-hidden rounded-lg border text-left shadow-[0_20px_52px_rgba(0,0,0,0.42)]";

const interactiveCardClass = `${cardBaseClass} outline-none transition duration-200 motion-safe:hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-[#14d1ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070d]`;

const moduleBodyClass = "flex flex-1 flex-col border-t border-white/10 bg-[rgba(5,18,29,0.68)] p-5";

function ChapterThumbnail({ label, tone }: { label: string; tone: "concert" | "vote" | "strategy" }) {
  if (tone === "concert" || tone === "vote") {
    return (
      <div aria-label={label} className="relative grid aspect-video place-items-center overflow-hidden border-b border-white/10">
        <video
          aria-hidden="true"
          autoPlay
          className={`absolute inset-0 h-full w-full object-cover saturate-[0.92] contrast-[1.04] ${
            tone === "vote" ? "object-center opacity-85" : "object-[42%_50%] opacity-80"
          }`}
          loop
          muted
          playsInline
          preload="metadata"
          src={tone === "vote" ? "/vote.mp4" : "/bg.mp4"}
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(1,4,10,0.08),rgba(1,4,10,0.58))]" />
        {tone === "vote" ? (
          <RadioTower aria-hidden="true" className="relative z-10 h-12 w-12 text-[#14d1ff] drop-shadow-[0_0_20px_rgba(20,209,255,0.48)]" />
        ) : (
          <Droplet aria-hidden="true" className="relative z-10 h-12 w-12 text-[#adc7ff] drop-shadow-[0_0_20px_rgba(173,199,255,0.42)]" />
        )}
      </div>
    );
  }

  return (
    <div
      aria-label={label}
      className="relative grid aspect-video place-items-center overflow-hidden border-b border-white/10 bg-[linear-gradient(135deg,#10080d,#33131f_48%,#050509)]"
    >
      <div className="absolute inset-x-5 top-6 h-px bg-white/25" />
      <div className="absolute inset-x-8 top-1/2 h-px bg-white/15" />
      <div className="absolute inset-x-12 bottom-7 h-px bg-white/10" />
      <div className="absolute left-6 top-6 h-20 w-px bg-white/15" />
      <div className="absolute right-8 top-10 h-16 w-px bg-white/10" />
      <div className="relative z-10 grid place-items-center">
        <Droplet aria-hidden="true" className="h-12 w-12 text-[#8eeeb4] drop-shadow-[0_0_18px_rgba(142,238,180,0.36)]" />
      </div>
    </div>
  );
}

function ChapterMapRiskNotice() {
  return (
    <section
      className="md:col-span-3 rounded-lg border border-[#adc7ff]/18 bg-black/50 px-4 py-3 shadow-[0_18px_54px_rgba(0,0,0,0.32)] backdrop-blur-xl sm:px-5"
      data-testid="chapter-map-risk-notice"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-5">
        <p className="shrink-0 font-mono text-[11px] font-bold tracking-[0.14em] text-[#14d1ff]">风险提示</p>
        <div className="max-w-4xl space-y-1 text-xs leading-5 text-[#c1c6d6] sm:text-right">
          <p>没有项目方，只有一个开发者。这里所有内容都是开发者的脑洞，不构成任何金融或投资建议。</p>
          <p className="text-[#8f9eb4]">
            没有路线图承诺，没有收益预期，也没有人替你的钱包负责。所有内容都是脑洞，认真你就输了。
          </p>
        </div>
      </div>
    </section>
  );
}

export function ChapterMap({ connectButton, hasSft, menuActions, onOpenChapter }: ChapterMapProps) {
  return (
    <main className="relative isolate h-dvh overflow-x-hidden overflow-y-auto bg-black text-white">
      <div className="fixed inset-0 bg-[linear-gradient(115deg,transparent_0_48%,rgba(20,209,255,0.055)_49%,transparent_50%)] bg-[length:22px_22px]" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_72%_16%,rgba(20,209,255,0.18),transparent_36%),linear-gradient(180deg,#04070d,#09131d_52%,#020409)]" />
      <div className="relative z-10 flex min-h-dvh w-full flex-col">
        <ChapterPageHeader leftSlot={menuActions} rightSlot={connectButton} title="Outage Control Console" />

        <section className="mx-auto grid w-full max-w-6xl flex-1 content-center gap-4 px-4 py-5 sm:px-7 md:grid-cols-3">
          <button
            className={`${interactiveCardClass} hover:border-[#14d1ff]/70 hover:shadow-[0_0_46px_rgba(20,209,255,0.2)] ${
              hasSft
                ? "border-white/10 bg-white/[0.035] grayscale"
                : "border-[#237bff]/45 bg-[#0f1726] shadow-[0_0_42px_rgba(35,123,255,0.18)]"
            }`}
            onClick={() => onOpenChapter("concert")}
            type="button"
          >
            <ChapterThumbnail label="Chapter 1 thumbnail" tone="concert" />
            <div className={moduleBodyClass}>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#adc7ff]">第一章</p>
              <h2 className="mt-3 text-2xl font-bold">停机演唱会</h2>
              <p className="mt-3 text-sm leading-6 text-[#c1c6d6]">
                先领一张船票，再进入这场开发者脑洞事故的现场记录。
              </p>
              <div className="mt-auto flex items-center justify-between gap-3 pt-6">
                <span className="inline-flex rounded-md border border-white/10 px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] text-[#e1e2eb]">
                  {hasSft ? "已完成" : "可领取船票"}
                </span>
                <span
                  className="control-room-status-light"
                  data-state={hasSft ? "complete" : "live"}
                  data-testid="chapter-1-status-light"
                />
              </div>
            </div>
          </button>

          <button
            className={`${interactiveCardClass} border-[#14d1ff]/70 bg-[#102235] shadow-[0_0_62px_rgba(20,209,255,0.28)] ring-1 ring-[#14d1ff]/20 hover:border-[#adc7ff] hover:bg-[#122a42] hover:shadow-[0_0_72px_rgba(20,209,255,0.38)]`}
            onClick={() => onOpenChapter("vote")}
            type="button"
          >
            <ChapterThumbnail label="Chapter 2 thumbnail" tone="vote" />
            <div className={moduleBodyClass}>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#14d1ff]">Chapter 02</p>
              <h2 className="mt-3 text-2xl font-bold">脑洞投票</h2>
              <p className="mt-3 text-sm leading-6 text-[#c1c6d6]">
                选一个离谱方向。普通钱包 1x，船票持有者的脑洞按 100x 计算。
              </p>
              <div className="mt-auto flex items-center justify-between gap-3 pt-6">
                <span className="inline-flex rounded-md border border-[#14d1ff]/35 px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] text-[#14d1ff]">
                  投票中
                </span>
                <span className="control-room-status-light" data-state="live" data-testid="chapter-2-status-light" />
              </div>
            </div>
          </button>

          <button
            className={`${interactiveCardClass} border-[#8eeeb4]/45 bg-[#10241d] shadow-[0_0_52px_rgba(142,238,180,0.18)] hover:border-[#8eeeb4]/75 hover:bg-[#123024] hover:shadow-[0_0_64px_rgba(142,238,180,0.28)]`}
            onClick={() => onOpenChapter("strategy")}
            type="button"
          >
            <ChapterThumbnail label="Chapter 3 thumbnail" tone="strategy" />
            <div className={moduleBodyClass}>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#8eeeb4]">Chapter 03</p>
              <h2 className="mt-3 text-2xl font-bold">Micro SUItegy</h2>
              <p className="mt-3 text-sm leading-6 text-[#c1c6d6]">
                Enter the Chapter 03 strategy room for MSUI mint signals and phase-one treasury constraints.
              </p>
              <div className="mt-auto flex items-center justify-between gap-3 pt-6">
                <span className="inline-flex rounded-md border border-[#8eeeb4]/30 px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] text-[#8eeeb4]">
                  Strategy room
                </span>
                <span className="control-room-status-light" data-state="live" data-testid="chapter-3-status-light" />
              </div>
            </div>
          </button>

          <ChapterMapRiskNotice />
        </section>
      </div>
    </main>
  );
}
