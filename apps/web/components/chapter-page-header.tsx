"use client";

import type { ReactNode } from "react";

type ChapterPageHeaderProps = {
  leftSlot?: ReactNode;
  rightSlot?: ReactNode;
  title: string;
};

export function ChapterPageHeader({ leftSlot, rightSlot, title }: ChapterPageHeaderProps) {
  return (
    <header
      className="mx-auto grid w-full max-w-5xl grid-cols-[minmax(0,1fr)_minmax(0,auto)_minmax(0,1fr)] items-center gap-3 px-4 py-4"
      data-testid="chapter-page-header"
    >
      <div className="flex min-w-0 justify-self-start" data-testid="chapter-header-left">
        {leftSlot}
      </div>
      <div className="min-w-0 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#14d1ff]">Outage Concert</p>
        <h1 className="truncate text-xl font-bold tracking-normal sm:text-2xl" data-testid="chapter-page-title">
          {title}
        </h1>
      </div>
      <div className="flex min-w-0 justify-self-end" data-testid="chapter-header-right">
        {rightSlot}
      </div>
    </header>
  );
}
