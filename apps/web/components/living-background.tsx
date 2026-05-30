export function LivingBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden bg-[#0b0e14]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_68%_18%,rgba(26,115,232,0.26),transparent_26%),radial-gradient(circle_at_42%_52%,rgba(0,209,255,0.12),transparent_28%),linear-gradient(180deg,#10131a_0%,#0b0e14_60%,#06080d_100%)]" />
      <div className="absolute inset-0 opacity-35 [background-image:linear-gradient(115deg,transparent_0_48%,rgba(173,199,255,0.16)_49%,transparent_50%)] [background-size:24px_24px] motion-safe:animate-rain" />
      <div className="absolute left-[16%] top-[10%] h-[72%] w-[44%] rounded-lg border border-white/5 bg-[linear-gradient(135deg,rgba(255,255,255,0.04),rgba(255,255,255,0.01))] opacity-55 blur-[0.2px]" />
      <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-[#0b0e14] to-transparent" />
      <div className="absolute right-[18%] top-[20%] h-40 w-40 rounded-full bg-[#1a73e8]/18 blur-3xl motion-safe:animate-pulse-glow" />
    </div>
  );
}
