import * as React from "react";
import { cn } from "@/lib/utils";

type BadgeTone = "blue" | "cyan" | "muted" | "danger";

const tones: Record<BadgeTone, string> = {
  blue: "border-[#1a73e8]/40 bg-[#1a73e8]/12 text-[#adc7ff]",
  cyan: "border-[#00d1ff]/40 bg-[#00d1ff]/10 text-[#a6e6ff]",
  muted: "border-white/10 bg-white/5 text-[#c1c6d6]",
  danger: "border-[#ffb4ab]/40 bg-[#ffb4ab]/10 text-[#ffdad6]",
};

export function Badge({
  className,
  tone = "muted",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.12em]",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
