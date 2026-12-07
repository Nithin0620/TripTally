"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight, Compass, DollarSign, MapPin, Plane, Sparkles } from "lucide-react";

const STEPS = [
  {
    num: "01",
    stamp: "DEPART",
    title: "Create your trip",
    desc: "Set your destination, dates, group size, base currency, and budget. Share one link so your crew lands in the same workspace.",
    icon: MapPin,
    href: "/register",
    label: "Create Trip",
    offsetClass: "lg:mt-0",
    tilt: -1,
  },
  {
    num: "02",
    stamp: "ROUTE",
    title: "Plan with AI",
    desc: "Generate a day-by-day itinerary in seconds, or start from a blueprint. Drag stops around and watch your route map redraw live.",
    icon: Sparkles,
    href: "/ai-planner",
    label: "Try AI Planner",
    offsetClass: "lg:mt-10",
    tilt: 0.8,
  },
  {
    num: "03",
    stamp: "SETTLE",
    title: "Split & settle",
    desc: "Log expenses as you go. TripTally balances who paid what, computes the fewest transfers, and lets everyone settle up cleanly.",
    icon: DollarSign,
    href: "/expenses",
    label: "Track Expenses",
    offsetClass: "lg:mt-3",
    tilt: -0.6,
  },
];

export default function HowItWorksSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 78%", "end 62%"],
  });

  const pathLength = useTransform(scrollYProgress, [0, 1], [0, 1]);
  const planeLeft = useTransform(scrollYProgress, [0, 1], ["6%", "92%"]);

  return (
    <section
      id="how-it-works"
      ref={containerRef}
      className="relative py-20 px-[clamp(20px,9.5vw,170px)] overflow-hidden"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-14 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-orange">
            How it works
          </p>
          <h2
            className="mt-1 font-serif-display font-normal text-brand-ink"
            style={{ fontSize: "clamp(28px, 3vw, 44px)", lineHeight: 1.12 }}
          >
            From idea to settled up
          </h2>
          <p className="mt-4 max-w-2xl mx-auto text-sm sm:text-base text-brand-muted leading-relaxed">
            One continuous journey—no spreadsheets, no group chat ping-pong.
          </p>
        </div>

        {/* Desktop Scroll-Drawn Route Curve + Moving Plane */}
        <div className="relative">
          <div className="pointer-events-none hidden lg:block relative h-16 mb-2">
            <svg
              className="w-full h-full overflow-visible"
              viewBox="0 0 1000 80"
              preserveAspectRatio="none"
              fill="none"
              aria-hidden="true"
            >
              {/* Base dashed guide */}
              <path
                d="M 60 55 Q 280 5, 500 48 T 940 32"
                stroke="#e8cbb8"
                strokeWidth="2"
                strokeDasharray="6 6"
              />
              {/* Scroll-drawn active orange route */}
              <motion.path
                d="M 60 55 Q 280 5, 500 48 T 940 32"
                stroke="#f39419"
                strokeWidth="3"
                strokeLinecap="round"
                style={{ pathLength }}
              />
            </svg>

            {/* Moving plane badge */}
            <motion.div
              style={{ left: planeLeft }}
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-brand-ink text-brand-star shadow-card border border-white/20"
            >
              <Plane className="h-4 w-4 rotate-45" />
            </motion.div>
          </div>

          {/* 3 Staggered Boarding-Pass / Stamp Stations */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 items-start">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.num}
                  initial={{ opacity: 0, y: 28, rotate: step.tilt }}
                  whileInView={{ opacity: 1, y: 0, rotate: 0 }}
                  whileHover={{ y: -6, rotate: step.tilt * 0.6 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.55, delay: idx * 0.1, ease: [0.16, 1, 0.3, 1] }}
                  className={`relative flex flex-col rounded-3xl p-7 sm:p-8 border border-brand-ink/10 bg-white shadow-neu-sm hover:shadow-card transition-shadow duration-300 group ${step.offsetClass}`}
                >
                  {/* Top station header with rotating stamp ring */}
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="relative inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-bg-soft text-brand-ink group-hover:bg-brand-orange group-hover:text-white transition-colors duration-300">
                        <span className="text-sm font-bold tabular-nums">{step.num}</span>
                      </div>
                      <span className="rounded-full border border-dashed border-brand-ink/20 px-2.5 py-0.5 text-[10px] font-bold tracking-[0.2em] text-brand-muted">
                        {step.stamp}
                      </span>
                    </div>

                    <div className="relative flex h-10 w-10 items-center justify-center rounded-full border border-brand-ink/10 text-brand-orange group-hover:scale-110 transition-transform duration-300">
                      <Icon className="h-4 w-4" strokeWidth={1.8} />
                    </div>
                  </div>

                  {/* Perforated divider */}
                  <div className="relative my-1 border-t border-dashed border-brand-ink/15 mb-5">
                    <span className="absolute -left-9 -top-2 h-4 w-4 rounded-full bg-brand-bg-soft border border-brand-ink/10" />
                    <span className="absolute -right-9 -top-2 h-4 w-4 rounded-full bg-brand-bg-soft border border-brand-ink/10" />
                  </div>

                  <h3 className="font-serif-display font-normal text-brand-ink text-xl mb-2.5 leading-snug">
                    {step.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-brand-muted mb-6 flex-1">
                    {step.desc}
                  </p>

                  <Link
                    href={step.href}
                    className="inline-flex items-center justify-between rounded-xl px-4 py-2.5 text-xs font-semibold text-brand-ink bg-brand-bg-soft/70 hover:bg-brand-orange hover:text-white transition-colors"
                  >
                    <span>{step.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Bottom strip with rotating compass line-art */}
        <div className="mt-16 relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-6 px-7 py-9 sm:px-10 rounded-3xl border border-brand-ink/10 bg-brand-bg-soft shadow-neu-sm">
          <motion.div
            aria-hidden="true"
            animate={{ rotate: 360 }}
            transition={{ duration: 48, repeat: Infinity, ease: "linear" }}
            className="pointer-events-none absolute -right-10 -bottom-12 text-brand-orange/15"
          >
            <Compass className="h-44 w-44" strokeWidth={1} />
          </motion.div>

          <div className="relative max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-orange mb-1.5">
              Ready to go?
            </p>
            <h3 className="font-serif-display font-normal text-brand-ink text-xl sm:text-2xl mb-2 leading-tight">
              Start your first trip in under a minute.
            </h3>
            <p className="text-sm text-brand-muted">
              Create your workspace, invite your crew, and let TripTally handle the itinerary and the math.
            </p>
          </div>
          <Link
            href="/register"
            className="relative shrink-0 inline-flex items-center justify-center gap-2 rounded-full bg-brand-ink text-white px-7 py-3.5 text-sm font-semibold shadow-warm-bar hover:bg-brand-orange transition-colors"
          >
            <span>Create your first trip</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
