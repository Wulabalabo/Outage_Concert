"use client";

import type { ReactNode } from "react";
import { AppMenuBar } from "@/components/app-menu-bar";

type ChapterPageHeaderProps = {
  leftSlot?: ReactNode;
  rightSlot?: ReactNode;
  title: string;
};

export function ChapterPageHeader({ leftSlot, rightSlot, title }: ChapterPageHeaderProps) {
  return <AppMenuBar leftSlot={leftSlot} rightSlot={rightSlot} title={title} />;
}
