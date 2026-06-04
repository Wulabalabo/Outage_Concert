"use client";

import { Droplet, Lock, RadioTower } from "lucide-react";
import { ChapterPageHeader } from "@/components/chapter-page-header";

export type ChapterId = "concert" | "vote";

type ChapterMapProps = {
  connectButton?: React.ReactNode;
  hasSft: boolean;
  onOpenChapter: (chapter: ChapterId) => void;
};

const cardBaseClass =
  "min-h-[26rem] overflow-hidden rounded-lg border text-left shadow-[0_20px_52px_rgba(0,0,0,0.42)] outline-none transition duration-200 hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-[#14d1ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070d]";

const cardBodyClass = "p-5";

function ChapterThumbnail({ label, tone }: { label: string; tone: "concert" | "vote" | "locked" }) {
  if (tone === "concert") {
    return (
      <div aria-label={label} className="relative aspect-video overflow-hidden border-b border-white/10">
        <video
          aria-hidden="true"
          autoPlay
          className="absolute inset-0 h-full w-full object-cover object-[42%_50%] opacity-80 saturate-[0.92] contrast-[1.04]"
          loop
          muted
          playsInline
          preload="metadata"
          src="/bg.mp4"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(1,4,10,0.08),rgba(1,4,10,0.58))]" />
        <Droplet aria-hidden="true" className="absolute bottom-4 left-4 h-8 w-8 text-[#adc7ff]" />
      </div>
    );
  }

  return (
    <div
      aria-label={label}
      className={`relative grid aspect-video overflow-hidden border-b border-white/10 ${
        tone === "vote"
          ? "bg-[linear-gradient(135deg,#071522,#12385a_54%,#061018)]"
          : "bg-[linear-gradient(135deg,#10080d,#33131f_48%,#050509)]"
      }`}
    >
      <div className="absolute inset-x-5 top-6 h-px bg-white/25" />
      <div className="absolute inset-x-8 top-1/2 h-px bg-white/15" />
      <div className="absolute inset-x-12 bottom-7 h-px bg-white/10" />
      <div className="absolute left-6 top-6 h-20 w-px bg-white/15" />
      <div className="absolute right-8 top-10 h-16 w-px bg-white/10" />
      <div className="relative z-10 grid place-items-center">
        {tone === "vote" ? (
          <RadioTower aria-hidden="true" className="h-12 w-12 text-[#14d1ff] drop-shadow-[0_0_20px_rgba(20,209,255,0.48)]" />
        ) : (
          <Lock aria-hidden="true" className="h-12 w-12 text-[#ff8aa6] drop-shadow-[0_0_18px_rgba(255,77,109,0.36)]" />
        )}
      </div>
    </div>
  );
}

export function ChapterMap({ connectButton, hasSft, onOpenChapter }: ChapterMapProps) {
  return (
    <main className="relative isolate min-h-dvh overflow-hidden bg-black text-white">
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_50%_20%,rgba(20,209,255,0.14),transparent_42%),linear-gradient(180deg,#05070d,#0b0e14_52%,#020409)]" />
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 py-5 sm:px-7">
        <ChapterPageHeader rightSlot={connectButton} title="Chapter Select" />

        <section className="grid flex-1 content-center gap-4 md:grid-cols-3">
          <button
            className={`${cardBaseClass} hover:border-[#14d1ff]/70 hover:shadow-[0_0_46px_rgba(20,209,255,0.2)] ${
              hasSft
                ? "border-white/10 bg-white/[0.035] grayscale"
                : "border-[#237bff]/45 bg-[#0f1726] shadow-[0_0_42px_rgba(35,123,255,0.18)]"
            }`}
            onClick={() => onOpenChapter("concert")}
            type="button"
          >
            <ChapterThumbnail label="Chapter 1 thumbnail" tone="concert" />
            <div className={cardBodyClass}>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#adc7ff]">Chapter 1</p>
              <h2 className="mt-3 text-2xl font-bold">The Outage Concert</h2>
              <p className="mt-3 text-sm leading-6 text-[#c1c6d6]">
                The first signal. Mint the SFT and enter the incident log.
              </p>
              <span className="mt-8 inline-flex rounded-md border border-white/10 px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] text-[#e1e2eb]">
                {hasSft ? "Completed" : "Mint Available"}
              </span>
            </div>
          </button>

          <button
            className={`${cardBaseClass} border-[#14d1ff]/55 bg-[#102235] shadow-[0_0_48px_rgba(20,209,255,0.2)] hover:border-[#adc7ff] hover:bg-[#122a42] hover:shadow-[0_0_58px_rgba(20,209,255,0.3)]`}
            onClick={() => onOpenChapter("vote")}
            type="button"
          >
            <ChapterThumbnail label="Chapter 2 thumbnail" tone="vote" />
            <div className={cardBodyClass}>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#14d1ff]">Chapter 2</p>
              <h2 className="mt-3 text-2xl font-bold">The Vote</h2>
              <p className="mt-3 text-sm leading-6 text-[#c1c6d6]">
                Everyone can vote. SFT holders broadcast with 100x signal.
              </p>
              <span className="mt-8 inline-flex rounded-md border border-[#14d1ff]/35 px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] text-[#14d1ff]">
                Live Vote
              </span>
            </div>
          </button>

          <article className={`${cardBaseClass} border-white/10 bg-white/[0.025] opacity-65`}>
            <ChapterThumbnail label="Chapter 3 thumbnail" tone="locked" />
            <div className={cardBodyClass}>
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#c1c6d6]">Chapter 3</p>
              <h2 className="mt-3 text-2xl font-bold">Classified Incident</h2>
              <p className="mt-3 text-sm leading-6 text-[#c1c6d6]">
                The next door opens after the community signal stabilizes.
              </p>
              <span className="mt-8 inline-flex rounded-md border border-white/10 px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] text-[#c1c6d6]">
                Locked
              </span>
            </div>
          </article>
        </section>
      </div>
    </main>
  );
}
