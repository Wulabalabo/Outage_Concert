import { Droplet, X } from "lucide-react";

type AppShellProps = {
  children: React.ReactNode;
  connectButton: React.ReactNode;
  isMobileMintOpen: boolean;
  onMobileMintClose: () => void;
  onMobileMintOpen: () => void;
  visual: React.ReactNode;
};

export function AppShell({
  children,
  connectButton,
  isMobileMintOpen,
  onMobileMintClose,
  onMobileMintOpen,
  visual,
}: AppShellProps) {
  return (
    <main className="relative isolate h-dvh overflow-hidden bg-black text-white">
      <div className="fixed inset-0 bg-black" />

      <div className="relative z-10 mx-auto flex h-full w-full max-w-[1500px] flex-col px-4 py-4 sm:px-7 lg:px-9">
        <header className="relative z-[90] flex shrink-0 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-8 w-8 shrink-0 place-items-center text-[#237bff] sm:h-9 sm:w-9">
              <Droplet className="h-8 w-8 stroke-[2.2] sm:h-9 sm:w-9" />
            </span>
            <h1 className="truncate text-base font-bold tracking-normal sm:text-2xl">Outage Chronicles</h1>
          </div>
          <div className="connect-wallet-wrap relative z-[91] shrink-0">{connectButton}</div>
        </header>

        <div className="hidden min-h-0 flex-1 items-center justify-center py-3 lg:flex">
          <div className="relative aspect-video max-h-[calc(100dvh-108px)] w-[min(100%,calc(177.7778dvh-192px))] overflow-hidden">
            <div className="absolute inset-0 grid items-center gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(360px,420px)] xl:grid-cols-[minmax(0,1fr)_minmax(390px,448px)]">
              <section className="relative z-0 h-full min-w-0">{visual}</section>
              <section className="relative z-20 min-w-0">{children}</section>
            </div>
          </div>
        </div>

        <div className="grid min-h-0 flex-1 items-center gap-5 py-5 lg:hidden">
          <section className="relative z-0 mx-auto h-[min(70dvh,640px)] w-full min-w-0 max-w-[1080px]">
            {visual}
          </section>
        </div>

        <div className="relative z-[80] shrink-0 pb-1 lg:hidden">
          <button
            className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-[#1976ff] text-lg font-bold shadow-[0_18px_44px_rgba(25,118,255,0.38)]"
            onClick={onMobileMintOpen}
            type="button"
          >
            <Droplet className="h-6 w-6" />
            Mint Now
          </button>
        </div>
      </div>

      {isMobileMintOpen ? (
        <div className="fixed inset-0 z-30 bg-black/72 backdrop-blur-sm lg:hidden">
          <button aria-label="Close mint panel" className="absolute inset-0 h-full w-full" onClick={onMobileMintClose} type="button" />
          <div className="absolute inset-x-0 bottom-0 max-h-[86dvh] overflow-y-auto rounded-t-2xl border border-[#2c3440] bg-[#050911] p-4 shadow-[0_-28px_80px_rgba(0,0,0,0.72)]">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#5b9cff]">Mint Panel</span>
              <button
                aria-label="Close mint panel"
                className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/5"
                onClick={onMobileMintClose}
                type="button"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {children}
          </div>
        </div>
      ) : null}
    </main>
  );
}
