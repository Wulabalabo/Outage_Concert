"use client";

import dynamic from "next/dynamic";

const DappExperience = dynamic(() => import("@/components/dapp-experience"), {
  ssr: false,
  loading: () => (
    <main className="min-h-screen bg-[#0b0e14] p-6 text-[#e1e2eb]">
      <div className="font-mono text-xs uppercase tracking-[0.18em] text-[#00d1ff]" role="status">
        Loading wallet surface...
      </div>
    </main>
  ),
});

export function DappClient() {
  return <DappExperience />;
}
