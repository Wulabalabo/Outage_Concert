"use client";

import type { ReactNode } from "react";
import { Droplet } from "lucide-react";

type AppMenuBarProps = {
  leftSlot?: ReactNode;
  rightSlot?: ReactNode;
  title?: string;
};

export const appMenuButtonClass =
  "min-h-11 rounded-lg border border-[#adc7ff]/30 bg-black/72 px-3 py-2 font-mono text-xs font-bold uppercase tracking-[0.12em] text-[#e1e2eb] shadow-[0_14px_36px_rgba(0,0,0,0.34)] backdrop-blur-xl transition hover:border-[#14d1ff]/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14d1ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070d] sm:min-h-14 sm:rounded-xl sm:px-4";

export function HeaderIconButton({
  children,
  label,
  onClick,
}: {
  children: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <div className="relative z-[121] shrink-0">
      <button
        aria-label={label}
        className="grid h-11 w-11 place-items-center rounded-lg border border-white/15 bg-white/10 text-[#dce9ff] shadow-[0_14px_36px_rgba(0,0,0,0.32)] backdrop-blur-xl transition hover:bg-white/16 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14d1ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070d] sm:h-14 sm:w-14 sm:rounded-xl"
        onClick={onClick}
        title={label}
        type="button"
      >
        {children}
      </button>
    </div>
  );
}

export function AppMenuBar({ leftSlot, rightSlot, title }: AppMenuBarProps) {
  return (
    <header
      className="sticky top-0 z-[120] shrink-0 border-b border-white/10 bg-black/72 backdrop-blur-xl"
      data-testid="app-menu-bar"
    >
      <div
        className="mx-auto grid min-h-[7.75rem] w-full max-w-[1500px] grid-cols-[minmax(0,1fr)_minmax(0,1fr)] grid-rows-[auto_auto] items-center gap-x-3 gap-y-2 px-4 py-3 sm:min-h-24 sm:grid-cols-[minmax(0,1fr)_minmax(0,26.5rem)_minmax(0,1fr)] sm:grid-rows-1 sm:gap-x-4 sm:px-7 lg:px-9"
        data-testid="app-menu-bar-frame"
      >
        <div
          className="col-start-1 row-start-2 flex min-w-0 items-center justify-self-start sm:row-start-1"
          data-testid="header-left"
        >
          {leftSlot}
        </div>
        <div
          className="col-span-2 col-start-1 row-start-1 flex min-w-0 items-center justify-center gap-3 text-center sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:gap-4"
          data-testid="header-title"
        >
          <span data-testid="brand-logo" className="grid h-11 w-11 shrink-0 place-items-center text-[#237bff] sm:h-14 sm:w-14">
            <Droplet className="h-10 w-10 stroke-[2.2] sm:h-12 sm:w-12" />
          </span>
          <div className="w-48 min-w-0 sm:w-[22rem]" data-testid="header-title-copy">
            <h1 className="truncate text-lg font-bold tracking-normal sm:text-4xl">Outage Concert</h1>
            <p
              aria-hidden={title ? undefined : "true"}
              className={`mt-1 truncate font-mono text-[11px] uppercase tracking-[0.14em] text-[#14d1ff] sm:text-xs ${
                title ? "" : "invisible"
              }`}
              data-testid="chapter-page-title"
            >
              {title ?? "\u00a0"}
            </p>
          </div>
        </div>
        <div
          className="relative z-[121] col-start-2 row-start-2 flex min-w-0 flex-wrap items-center justify-self-end gap-2 overflow-visible sm:col-start-3 sm:row-start-1 sm:flex-nowrap sm:gap-6"
          data-testid="header-actions"
        >
          {rightSlot}
        </div>
      </div>
    </header>
  );
}
