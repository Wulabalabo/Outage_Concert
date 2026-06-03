"use client";

import { Droplet, Lock, RadioTower } from "lucide-react";

export type ChapterId = "concert" | "vote";

type ChapterMapProps = {
  hasSft: boolean;
  onOpenChapter: (chapter: ChapterId) => void;
};

export function ChapterMap({ hasSft, onOpenChapter }: ChapterMapProps) {
  return (
    <main className="relative isolate min-h-dvh overflow-hidden bg-black text-white">
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_50%_20%,rgba(20,209,255,0.14),transparent_42%),linear-gradient(180deg,#05070d,#0b0e14_52%,#020409)]" />
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 py-5 sm:px-7">
        <header className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Droplet aria-hidden="true" className="h-9 w-9 text-[#237bff]" />
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#14d1ff]">Outage Chronicles</p>
              <h1 className="text-2xl font-bold tracking-normal">Chapter Select</h1>
            </div>
          </div>
        </header>

        <section className="grid flex-1 content-center gap-4 md:grid-cols-3">
          <button
            className={`min-h-[23rem] rounded-lg border p-5 text-left shadow-[0_20px_52px_rgba(0,0,0,0.42)] outline-none transition duration-200 hover:-translate-y-1 hover:border-[#14d1ff]/70 hover:shadow-[0_0_46px_rgba(20,209,255,0.2)] focus-visible:ring-2 focus-visible:ring-[#14d1ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070d] ${
              hasSft
                ? "border-white/10 bg-white/[0.035] grayscale"
                : "border-[#237bff]/45 bg-[#0f1726] shadow-[0_0_42px_rgba(35,123,255,0.18)]"
            }`}
            onClick={() => onOpenChapter("concert")}
            type="button"
          >
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#adc7ff]">Chapter 1</p>
            <h2 className="mt-3 text-2xl font-bold">The Outage Concert</h2>
            <p className="mt-3 text-sm leading-6 text-[#c1c6d6]">
              The first signal. Mint the SFT and enter the incident log.
            </p>
            <span className="mt-8 inline-flex rounded-md border border-white/10 px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] text-[#e1e2eb]">
              {hasSft ? "Completed" : "Mint Available"}
            </span>
          </button>

          <button
            className="min-h-[23rem] rounded-lg border border-[#14d1ff]/55 bg-[#102235] p-5 text-left shadow-[0_0_48px_rgba(20,209,255,0.2)] outline-none transition duration-200 hover:-translate-y-1 hover:border-[#adc7ff] hover:bg-[#122a42] hover:shadow-[0_0_58px_rgba(20,209,255,0.3)] focus-visible:ring-2 focus-visible:ring-[#14d1ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070d]"
            onClick={() => onOpenChapter("vote")}
            type="button"
          >
            <RadioTower aria-hidden="true" className="h-8 w-8 text-[#14d1ff]" />
            <p className="mt-5 font-mono text-xs uppercase tracking-[0.16em] text-[#14d1ff]">Chapter 2</p>
            <h2 className="mt-3 text-2xl font-bold">The Vote</h2>
            <p className="mt-3 text-sm leading-6 text-[#c1c6d6]">
              Everyone can vote. SFT holders broadcast with 100x signal.
            </p>
            <span className="mt-8 inline-flex rounded-md border border-[#14d1ff]/35 px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] text-[#14d1ff]">
              Live Vote
            </span>
          </button>

          <article className="min-h-[23rem] rounded-lg border border-white/10 bg-white/[0.025] p-5 text-left opacity-65">
            <Lock aria-hidden="true" className="h-8 w-8 text-[#c1c6d6]" />
            <p className="mt-5 font-mono text-xs uppercase tracking-[0.16em] text-[#c1c6d6]">Chapter 3</p>
            <h2 className="mt-3 text-2xl font-bold">Classified Incident</h2>
            <p className="mt-3 text-sm leading-6 text-[#c1c6d6]">
              The next door opens after the community signal stabilizes.
            </p>
            <span className="mt-8 inline-flex rounded-md border border-white/10 px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] text-[#c1c6d6]">
              Locked
            </span>
          </article>
        </section>
      </div>
    </main>
  );
}
