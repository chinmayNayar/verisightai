"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    const id = setTimeout(() => router.push("/dashboard"), 1200);
    return () => clearTimeout(id);
  }, [router]);

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-black text-slate-50">
      {/* Soft vignette / radial glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.12),_transparent_55%),radial-gradient(circle_at_bottom,_rgba(148,163,184,0.18),_transparent_55%)]" />

      {/* Subtle grid in the background */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.08] mix-blend-screen">
        <div className="h-full w-full bg-[linear-gradient(to_right,#ffffff_0.5px,transparent_0.5px),linear-gradient(to_bottom,#ffffff_0.5px,transparent_0.5px)] bg-[size:48px_48px]" />
      </div>

      {/* Center card */}
      <section className="relative z-10 max-w-3xl px-6">
        <div className="rounded-3xl border border-white/10 bg-gradient-to-b from-white/5 to-white/[0.02] p-10 backdrop-blur-xl shadow-[0_0_60px_rgba(0,0,0,0.8)]">
          <header className="mb-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black">
                <span className="text-xs font-semibold tracking-[0.18em] uppercase text-white/80">
                  VS
                </span>
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-white/40">
                  VeriSight AI
                </p>
                <p className="text-xs text-white/60">Forensic video authenticity engine</p>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-white/40">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]" />
              <span>Dashboard loading</span>
            </div>
          </header>

          <div className="space-y-6">
            <h1 className="text-balance text-3xl md:text-4xl font-semibold tracking-tight text-white">
              See the truth
              <span className="mx-2 inline-block h-[1px] w-10 align-middle bg-white/40 md:w-14" />
              <span className="text-white/60">behind every frame.</span>
            </h1>

            <p className="max-w-xl text-sm md:text-base leading-relaxed text-white/60">
              High‑contrast, signal‑only risk analysis for your video content. No noise, no color
              distractions—just clean, black‑and‑white forensic insight.
            </p>

            <div className="flex flex-wrap items-center gap-4 text-xs text-white/45">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1.5 bg-white/5">
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                <span className="font-medium tracking-[0.18em] uppercase">Redirecting to dashboard</span>
              </div>
              <span className="text-[11px]">
                You&apos;re being securely routed to the analysis console…
              </span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

