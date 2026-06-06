"use client";

import { Droplet, Lock, RadioTower } from "lucide-react";
import { ChapterPageHeader } from "@/components/chapter-page-header";

export type ChapterId = "concert" | "vote";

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

function ChapterThumbnail({ label, tone }: { label: string; tone: "concert" | "vote" | "locked" }) {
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
        <Lock aria-hidden="true" className="h-12 w-12 text-[#ff8aa6] drop-shadow-[0_0_18px_rgba(255,77,109,0.36)]" />
      </div>
    </div>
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
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#adc7ff]">Chapter 01</p>
              <h2 className="mt-3 text-2xl font-bold">The Outage Concert</h2>
              <p className="mt-3 text-sm leading-6 text-[#c1c6d6]">
                The first signal. Mint the SFT and enter the incident log.
              </p>
              <div className="mt-auto flex items-center justify-between gap-3 pt-6">
                <span className="inline-flex rounded-md border border-white/10 px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] text-[#e1e2eb]">
                  {hasSft ? "Completed" : "Mint Available"}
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
              <h2 className="mt-3 text-2xl font-bold">Signal Vote</h2>
              <p className="mt-3 text-sm leading-6 text-[#c1c6d6]">
                Choose the next incident direction. Public wallets count 1x; SFT holders transmit at 100x.
              </p>
              <div className="mt-auto flex items-center justify-between gap-3 pt-6">
                <span className="inline-flex rounded-md border border-[#14d1ff]/35 px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] text-[#14d1ff]">
                  Live Vote
                </span>
                <span className="control-room-status-light" data-state="live" data-testid="chapter-2-status-light" />
              </div>
            </div>
          </button>

          <article className={`${cardBaseClass} border-white/10 bg-white/[0.025] opacity-65`}>
            <ChapterThumbnail label="Chapter 3 thumbnail" tone="locked" />
            <div className={moduleBodyClass}>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#c1c6d6]">Chapter 03</p>
              <h2 className="mt-3 text-2xl font-bold">Classified Incident</h2>
              <p className="mt-3 text-sm leading-6 text-[#c1c6d6]">
                The next door opens after the community signal stabilizes.
              </p>
              <div className="mt-auto flex items-center justify-between gap-3 pt-6">
                <span className="inline-flex rounded-md border border-white/10 px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] text-[#c1c6d6]">
                  Locked
                </span>
                <span className="control-room-status-light" data-state="locked" data-testid="chapter-3-status-light" />
              </div>
            </div>
          </article>
        </section>
      </div>
    </main>
  );
}
