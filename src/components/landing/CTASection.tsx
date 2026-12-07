"use client";

import Link from "next/link";
import { motion } from "framer-motion";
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

        {/* Kinetic Orbital Line-Art */}
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 320 320"
          className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 text-white/10"
          animate={{ rotate: 360 }}
          transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
        >
          <circle
            cx="160"
            cy="160"
            r="130"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="6 10"
          />
          <circle
            cx="160"
            cy="160"
            r="90"
            fill="none"
            stroke="#f39419"
            strokeOpacity="0.45"
            strokeWidth="1.2"
            strokeDasharray="3 8"
          />
          <circle cx="160" cy="30" r="4" fill="#f7c325" fillOpacity="0.6" />
        </motion.svg>

        <motion.svg
          aria-hidden="true"
          viewBox="0 0 260 260"
          className="pointer-events-none absolute -right-16 -bottom-16 h-64 w-64 text-white/10"
          animate={{ rotate: -360 }}
          transition={{ duration: 48, repeat: Infinity, ease: "linear" }}
        >
          <circle
            cx="130"
            cy="130"
            r="105"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="4 8"
          />
          <path
            d="M130 18 L136 124 L242 130 L136 136 L130 242 L124 136 L18 130 L124 124 Z"
            fill="none"
            stroke="#f7d9c6"
            strokeOpacity="0.25"
            strokeWidth="1"
          />
        </motion.svg>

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
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }} className="w-full sm:w-auto">
              <Link
                href="/ai-planner"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-brand-orange px-7 py-3.5 text-sm font-semibold text-white shadow-glow-amber transition-colors hover:bg-brand-accent-hover"
              >
                <span>Launch AI Planner</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>

            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }} className="w-full sm:w-auto">
              <Link
                href="/dashboard"
                className="w-full sm:w-auto inline-flex items-center justify-center rounded-full border border-white/30 bg-white/10 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-brand-ink"
              >
                Open Dashboard
              </Link>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
