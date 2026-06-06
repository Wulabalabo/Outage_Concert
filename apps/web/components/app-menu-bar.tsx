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
    <div className="relative z-[91] shrink-0">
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
      className="sticky top-0 z-[90] grid shrink-0 grid-cols-1 items-center gap-3 bg-black/72 py-4 backdrop-blur-xl sm:grid-cols-[minmax(0,1fr)_minmax(0,auto)_minmax(0,1fr)] sm:gap-4"
      data-testid="app-menu-bar"
    >
      <div className="order-2 flex min-w-0 justify-center sm:order-none sm:justify-self-start" data-testid="header-left">
        {leftSlot}
      </div>
      <div className="order-1 flex min-w-0 items-center justify-center gap-3 text-center sm:order-none sm:gap-4" data-testid="header-title">
        <span data-testid="brand-logo" className="grid h-11 w-11 shrink-0 place-items-center text-[#237bff] sm:h-14 sm:w-14">
          <Droplet className="h-10 w-10 stroke-[2.2] sm:h-12 sm:w-12" />
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold tracking-normal sm:text-4xl">Outage Concert</h1>
          {title ? (
            <p
              className="mt-1 truncate font-mono text-[11px] uppercase tracking-[0.14em] text-[#14d1ff] sm:text-xs"
              data-testid="chapter-page-title"
            >
              {title}
            </p>
          ) : null}
        </div>
      </div>
      <div
        className="order-3 flex min-w-0 shrink-0 items-center justify-center gap-6 sm:order-none sm:justify-self-end"
        data-testid="header-actions"
      >
        {rightSlot}
      </div>
    </header>
  );
}
