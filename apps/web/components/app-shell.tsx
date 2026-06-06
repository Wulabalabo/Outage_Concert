"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Droplet, Pause, Play, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import { AppMenuBar, HeaderIconButton } from "@/components/app-menu-bar";
import { buildLyricGlyphs, getLyricFrame, parseLrc, type LyricFrame, type LyricLine } from "@/lib/lyrics";

type AppShellProps = {
  children: React.ReactNode;
  connectButton: React.ReactNode;
  desktopLeftPanel?: React.ReactNode;
  isMobileMintOpen: boolean;
  menuActions?: React.ReactNode;
  onMobileMintClose: () => void;
  onMobileMintOpen: () => void;
  title?: string;
  visual: (isConcertStarted: boolean) => React.ReactNode;
};

const EMPTY_LYRIC_FRAME: LyricFrame = {
  fullText: "",
  lineIndex: -1,
  revealedText: "",
};

function SoundButton({ isMuted, onToggleMuted }: { isMuted: boolean; onToggleMuted: () => void }) {
  return (
    <HeaderIconButton label={isMuted ? "Unmute background song" : "Mute background song"} onClick={onToggleMuted}>
      {isMuted ? <VolumeX className="h-5 w-5 sm:h-6 sm:w-6" /> : <Volume2 className="h-5 w-5 sm:h-6 sm:w-6" />}
    </HeaderIconButton>
  );
}

function LyricGlyphLine({ text }: { text: string }) {
  return (
    <>
      {buildLyricGlyphs(text).map((glyph, index) => (
        <span
          className={
            glyph.isEmphasized
              ? "inline-block text-[1.12em] text-[#2bd8ff] drop-shadow-[0_0_18px_rgba(43,216,255,0.72)]"
              : undefined
          }
          key={`${glyph.character}-${index}`}
        >
          {glyph.character === " " ? "\u00a0" : glyph.character}
        </span>
      ))}
    </>
  );
}

export function AppShell({
  children,
  connectButton,
  desktopLeftPanel,
  isMobileMintOpen,
  menuActions,
  onMobileMintClose,
  onMobileMintOpen,
  title,
  visual,
}: AppShellProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const mobileMintDialogRef = useRef<HTMLDivElement>(null);
  const mobileMintButtonRef = useRef<HTMLButtonElement>(null);
  const mobileMintCloseButtonRef = useRef<HTMLButtonElement>(null);
  const wasMobileMintOpenRef = useRef(false);
  const lyricFrameRef = useRef<LyricFrame>(EMPTY_LYRIC_FRAME);
  const [isConcertStarted, setIsConcertStarted] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isPlaybackActive, setIsPlaybackActive] = useState(false);
  const [lyrics, setLyrics] = useState<LyricLine[]>([]);
  const [lyricFrame, setLyricFrame] = useState<LyricFrame>(EMPTY_LYRIC_FRAME);
  const [previousLyric, setPreviousLyric] = useState<{ key: string; text: string } | null>(null);

  const syncLyric = useCallback(() => {
    const audio = audioRef.current;

    if (!audio) {
      return;
    }

    const nextFrame = getLyricFrame(lyrics, audio.currentTime);
    const previousFrame = lyricFrameRef.current;

    if (
      previousFrame.lineIndex >= 0 &&
      nextFrame.lineIndex >= 0 &&
      previousFrame.lineIndex !== nextFrame.lineIndex &&
      previousFrame.fullText
    ) {
      setPreviousLyric({
        key: `${previousFrame.lineIndex}-${previousFrame.fullText}`,
        text: previousFrame.fullText,
      });
    }

    if (previousFrame.lineIndex !== nextFrame.lineIndex || previousFrame.revealedText !== nextFrame.revealedText) {
      lyricFrameRef.current = nextFrame;
      setLyricFrame(nextFrame);
    }
  }, [lyrics]);

  useEffect(() => {
    let isCancelled = false;

    async function loadLyrics() {
      try {
        const response = await fetch("/bg.lrc");

        if (!response.ok) {
          return;
        }

        const parsedLyrics = parseLrc(await response.text());

        if (!isCancelled) {
          setLyrics(parsedLyrics);
        }
      } catch {
        if (!isCancelled) {
          setLyrics([]);
        }
      }
    }

    void loadLyrics();

    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) {
      return;
    }

    audio.addEventListener("play", syncLyric);
    audio.addEventListener("seeked", syncLyric);
    audio.addEventListener("timeupdate", syncLyric);
    syncLyric();

    return () => {
      audio.removeEventListener("play", syncLyric);
      audio.removeEventListener("seeked", syncLyric);
      audio.removeEventListener("timeupdate", syncLyric);
    };
  }, [syncLyric]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  useEffect(() => {
    if (isMobileMintOpen && isConcertStarted) {
      mobileMintCloseButtonRef.current?.focus();
    }

    if (!isMobileMintOpen && wasMobileMintOpenRef.current) {
      mobileMintButtonRef.current?.focus();
    }

    wasMobileMintOpenRef.current = isMobileMintOpen;
  }, [isConcertStarted, isMobileMintOpen]);

  const startConcert = useCallback(async () => {
    setIsConcertStarted(true);
    setIsMuted(false);
    setIsPlaybackActive(true);

    const audio = audioRef.current;

    if (!audio) {
      return;
    }

    audio.muted = false;

    try {
      await audio.play();
      setIsPlaybackActive(true);
    } catch {
      setIsMuted(true);
      setIsPlaybackActive(false);
    }
  }, []);

  const playBackgroundSong = useCallback(async () => {
    const audio = audioRef.current;

    if (!audio) {
      return;
    }

    try {
      await audio.play();
      setIsPlaybackActive(true);
    } catch {
      setIsMuted(true);
      setIsPlaybackActive(false);
    }
  }, []);

  const pauseBackgroundSong = useCallback(() => {
    audioRef.current?.pause();
    setIsPlaybackActive(false);
  }, []);

  const restartBackgroundSong = useCallback(async () => {
    setPreviousLyric(null);
    lyricFrameRef.current = EMPTY_LYRIC_FRAME;
    setLyricFrame(EMPTY_LYRIC_FRAME);

    const audio = audioRef.current;

    if (!audio) {
      return;
    }

    audio.currentTime = 0;

    try {
      await audio.play();
      setIsPlaybackActive(true);
    } catch {
      setIsMuted(true);
      setIsPlaybackActive(false);
    }
  }, []);

  const toggleMuted = useCallback(() => {
    const nextMuted = !isMuted;
    const audio = audioRef.current;

    setIsMuted(nextMuted);

    if (!audio) {
      return;
    }

    audio.muted = nextMuted;
  }, [isMuted]);

  const handleMobileMintDialogKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Escape") {
        onMobileMintClose();
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const dialog = mobileMintDialogRef.current;

      if (!dialog) {
        return;
      }

      const focusableElements = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]):not([tabindex="-1"]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );

      if (focusableElements.length === 0) {
        return;
      }

      event.preventDefault();

      const activeElement = document.activeElement as HTMLElement | null;
      const currentIndex = activeElement ? focusableElements.indexOf(activeElement) : -1;
      const nextIndex = event.shiftKey
        ? currentIndex <= 0
          ? focusableElements.length - 1
          : currentIndex - 1
        : currentIndex === -1 || currentIndex === focusableElements.length - 1
          ? 0
          : currentIndex + 1;

      focusableElements[nextIndex]?.focus();
    },
    [onMobileMintClose],
  );

  const isVisualActive = isConcertStarted && isPlaybackActive;

  return (
    <main className="relative isolate h-dvh overflow-hidden bg-black text-white">
      <div className="fixed inset-0 bg-black" />
      <audio ref={audioRef} loop preload="auto" src="/bg.mp3" />

      <div className="relative z-10 flex h-full w-full flex-col">
        <AppMenuBar
          leftSlot={
            menuActions ? (
              <nav aria-label="Outage Concert menu" className="flex min-w-0 items-center gap-2" data-testid="header-menu">
                {menuActions}
              </nav>
            ) : null
          }
          rightSlot={
            <>
              {isConcertStarted ? (
                <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                  <HeaderIconButton label="Restart background song" onClick={() => void restartBackgroundSong()}>
                    <RotateCcw className="h-5 w-5 sm:h-6 sm:w-6" />
                  </HeaderIconButton>
                  <HeaderIconButton
                    label={isPlaybackActive ? "Pause background song" : "Play background song"}
                    onClick={() => {
                      if (isPlaybackActive) {
                        pauseBackgroundSong();
                        return;
                      }

                      void playBackgroundSong();
                    }}
                  >
                    {isPlaybackActive ? <Pause className="h-5 w-5 sm:h-6 sm:w-6" /> : <Play className="h-5 w-5 sm:h-6 sm:w-6" />}
                  </HeaderIconButton>
                  <SoundButton isMuted={isMuted} onToggleMuted={toggleMuted} />
                </div>
              ) : null}
              <div
                data-testid="connect-wallet-wrap"
                className="connect-wallet-wrap relative z-[121] min-w-0 max-w-full shrink overflow-visible"
              >
                {connectButton}
              </div>
            </>
          }
          title={title}
        />

        <div className="mx-auto flex min-h-0 w-full max-w-[1500px] flex-1 flex-col px-4 sm:px-7 lg:px-9">
          <div className="hidden min-h-0 flex-1 items-center justify-center py-3 lg:flex">
            <div className="relative aspect-video max-h-[calc(100dvh-212px)] w-[min(100%,calc(177.7778dvh-376px))] overflow-hidden">
              <section className="absolute inset-0 z-0">{visual(isVisualActive)}</section>
              {desktopLeftPanel ? (
                <div className="absolute inset-y-0 left-0 z-10 w-[42%] bg-[linear-gradient(270deg,transparent_0%,rgba(0,0,0,0.1)_46%,rgba(0,0,0,0.28)_100%)]" />
              ) : null}
              <div className="absolute inset-y-0 right-0 z-10 w-[42%] bg-[linear-gradient(90deg,transparent_0%,rgba(0,0,0,0.1)_46%,rgba(0,0,0,0.28)_100%)]" />
              {isConcertStarted ? (
                <section className="relative z-20 grid h-full min-w-0 grid-cols-2 items-center gap-4 px-4 py-5 xl:px-7">
                  <div
                    data-testid="desktop-left-panel-frame"
                    className="flex h-full min-w-0 items-center justify-start overflow-visible pl-4 xl:pl-7"
                  >
                    {desktopLeftPanel ? (
                      <div className="max-h-full w-full max-w-[430px] overflow-y-auto px-3 py-4">{desktopLeftPanel}</div>
                    ) : null}
                  </div>
                  <div
                    data-testid="desktop-panel-frame"
                    className="max-h-full w-full max-w-[484px] justify-self-end overflow-visible p-7"
                  >
                    <div className="max-h-full overflow-y-auto px-3 py-4">{children}</div>
                  </div>
                </section>
              ) : null}
            </div>
          </div>

          <div className="grid min-h-0 flex-1 items-center gap-5 py-5 lg:hidden">
            <section className="relative z-0 mx-auto h-[min(58dvh,560px)] w-full min-w-0 max-w-[1080px]">
              {visual(isVisualActive)}
            </section>
          </div>

          {isConcertStarted ? (
            <div className="relative z-[80] shrink-0 pb-1 lg:hidden">
              <button
                className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-[#1976ff] text-lg font-bold shadow-[0_18px_44px_rgba(25,118,255,0.38)]"
                onClick={onMobileMintOpen}
                ref={mobileMintButtonRef}
                type="button"
              >
                <Droplet className="h-6 w-6" />
                Mint Now
              </button>
            </div>
          ) : null}

          {!isConcertStarted ? (
            <div className="absolute inset-0 z-[70] grid place-items-center px-5">
              <div className="flex w-full max-w-2xl flex-col items-center gap-5" data-testid="homepage-start-panel">
                <button
                  className="rounded-xl border border-[#adc7ff]/35 bg-[#1976ff]/95 px-8 py-5 font-mono text-base font-bold tracking-normal text-white shadow-[0_24px_70px_rgba(25,118,255,0.36)] backdrop-blur-xl transition hover:bg-[#1976ff] sm:px-12 sm:py-6 sm:text-lg"
                  onClick={() => void startConcert()}
                  type="button"
                >
                  开始演唱会
                </button>
              </div>
            </div>
          ) : null}

          <div
            className="relative z-10 flex h-20 shrink-0 items-center justify-center border-t border-white/10 bg-[linear-gradient(180deg,rgba(0,0,0,0.08),rgba(0,0,0,0.42))] px-4 lg:h-24"
            data-testid="lyrics-reserve"
          >
            {isConcertStarted ? (
              <p
                className="relative z-10 max-w-5xl -translate-y-3 text-center text-3xl font-semibold uppercase leading-tight tracking-[0.14em] text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.82)] sm:text-4xl lg:-translate-y-5 lg:text-5xl"
                data-testid="current-lyric"
              >
                {lyricFrame.revealedText ? <LyricGlyphLine text={lyricFrame.revealedText} /> : "\u00a0"}
              </p>
            ) : null}
            {isConcertStarted && previousLyric ? (
              <p
                className="pointer-events-none absolute z-0 max-w-5xl -translate-y-3 animate-[lyric-slide-left_520ms_ease-out_forwards] text-center text-3xl font-semibold uppercase leading-tight tracking-[0.14em] text-white/58 drop-shadow-[0_2px_14px_rgba(0,0,0,0.72)] sm:text-4xl lg:-translate-y-5 lg:text-5xl"
                data-testid="previous-lyric"
                key={previousLyric.key}
                onAnimationEnd={() => setPreviousLyric(null)}
              >
                <LyricGlyphLine text={previousLyric.text} />
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {isMobileMintOpen && isConcertStarted ? (
        <div
          aria-labelledby="mobile-mint-panel-title"
          aria-modal="true"
          className="fixed inset-0 z-30 bg-black/72 backdrop-blur-sm lg:hidden"
          onKeyDown={handleMobileMintDialogKeyDown}
          ref={mobileMintDialogRef}
          role="dialog"
        >
          <button
            aria-label="Close mint panel backdrop"
            className="absolute inset-0 h-full w-full"
            onClick={onMobileMintClose}
            tabIndex={-1}
            type="button"
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[86dvh] overflow-y-auto rounded-t-2xl border border-[#2c3440] bg-[#050911] p-4 shadow-[0_-28px_80px_rgba(0,0,0,0.72)]">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#5b9cff]" id="mobile-mint-panel-title">
                Mint Panel
              </span>
              <button
                aria-label="Close mint panel"
                className="grid h-11 w-11 place-items-center rounded-lg border border-white/10 bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14d1ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070d]"
                onClick={onMobileMintClose}
                ref={mobileMintCloseButtonRef}
                type="button"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              {children}
              {desktopLeftPanel}
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
