"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

export default function CTASection() {
  return (
    <section className="py-16 pb-24 px-[clamp(20px,9.5vw,170px)]">
      <div className="relative overflow-hidden rounded-3xl border border-brand-ink/10 bg-gradient-to-br from-[#1d1a1c] via-[#342a2e] to-[#54404a] px-6 py-14 sm:px-12 sm:py-16 text-center text-white shadow-warm-bar">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-brand-orange/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#f7d9c6]/15 blur-3xl"
        />

        <div className="relative mx-auto max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-medium text-white/90">
            <Sparkles className="h-3.5 w-3.5 text-brand-star" />
            Ready for your next escape
          </span>

          <h2
            className="mt-4 font-serif-display font-normal text-white"
            style={{ fontSize: "clamp(28px, 3vw, 44px)", lineHeight: 1.12 }}
          >
            Travel Smarter. Split Fairly. Remember Everything.
          </h2>

          <p className="mt-4 text-sm sm:text-base text-white/80 leading-relaxed">
            Create your shared trip workspace in seconds, invite your crew, and let TripTally keep your itinerary and expenses in sync.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Link
              href="/ai-planner"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-brand-orange px-7 py-3.5 text-sm font-semibold text-white shadow-glow-amber transition-colors hover:bg-brand-accent-hover"
            >
              <span>Launch AI Planner</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/dashboard"
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-full border border-white/30 bg-white/10 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-brand-ink"
            >
              Open Dashboard
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
