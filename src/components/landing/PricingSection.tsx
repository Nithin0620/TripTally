"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Sparkles } from "lucide-react";

const PLANS = [
  {
    name: "Explorer",
    monthlyPrice: "$0",
    yearlyPrice: "$0",
    period: "forever",
    description: "Everything you need for solo trips and weekend getaways.",
    features: [
      "Up to 3 active collaborative trips",
      "Day-by-day itinerary & map view",
      "Basic expense splitting & balances",
      "ICS & CSV itinerary exports",
    ],
    ctaLabel: "Start Free",
    ctaHref: "/register",
    highlighted: false,
  },
  {
    name: "Group Pro",
    monthlyPrice: "$9",
    yearlyPrice: "$7",
    period: "per month",
    description: "Built for friend groups, multi-currency trips, and AI planning.",
    features: [
      "Unlimited trips & group members",
      "AI Itinerary Builder & refinements",
      "Receipt OCR & multi-currency conversion",
      "Real-time trip chat & presence",
    ],
    ctaLabel: "Try AI Planner",
    ctaHref: "/ai-planner",
    highlighted: true,
  },
  {
    name: "Expedition",
    monthlyPrice: "$19",
    yearlyPrice: "$15",
    period: "per month",
    description: "For frequent organizers, travel clubs, and custom templates.",
    features: [
      "Reusable custom trip blueprints",
      "Priority AI generation & caching",
      "Group settlement reminders",
      "Full data & GDPR export",
    ],
    ctaLabel: "Explore Templates",
    ctaHref: "/templates",
    highlighted: false,
  },
];

export default function PricingSection() {
  const [yearly, setYearly] = useState(true);

  return (
    <section id="pricing" className="py-16 px-[clamp(20px,9.5vw,170px)]">
      <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-orange">
            Simple Plans
          </p>
          <h2
            className="mt-1 font-serif-display font-normal text-brand-ink"
            style={{ fontSize: "clamp(26px, 2.45vw, 36px)" }}
          >
            Travel Together, Without Friction
          </h2>
        </div>

        {/* Interactive Sliding Billing Toggle */}
        <div className="inline-flex items-center gap-1 self-start md:self-auto rounded-full border border-brand-ink/10 bg-white p-1 shadow-neu-sm">
          <button
            type="button"
            onClick={() => setYearly(false)}
            className="relative rounded-full px-4 py-1.5 text-xs font-semibold transition-colors"
          >
            {!yearly && (
              <motion.span
                layoutId="billingCyclePill"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className="absolute inset-0 rounded-full bg-brand-ink"
              />
            )}
            <span className={`relative z-10 ${!yearly ? "text-white" : "text-brand-muted"}`}>
              Monthly
            </span>
          </button>

          <button
            type="button"
            onClick={() => setYearly(true)}
            className="relative inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors"
          >
            {yearly && (
              <motion.span
                layoutId="billingCyclePill"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className="absolute inset-0 rounded-full bg-brand-ink"
              />
            )}
            <span className={`relative z-10 ${yearly ? "text-white" : "text-brand-muted"}`}>
              Yearly
            </span>
            <span className="relative z-10 rounded-full bg-brand-orange/15 px-2 py-0.5 text-[10px] font-bold text-brand-orange">
              -20%
            </span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PLANS.map((plan, idx) => {
          const displayPrice = yearly ? plan.yearlyPrice : plan.monthlyPrice;
          return (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              whileHover={{ y: -6 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45, delay: idx * 0.08 }}
              className={`relative flex flex-col justify-between rounded-3xl p-6 sm:p-7 transition-shadow duration-300 ${
                plan.highlighted
                  ? "border-2 border-brand-orange bg-white shadow-warm-bar"
                  : "border border-brand-ink/10 bg-white/90 shadow-neu hover:bg-white hover:shadow-card"
              }`}
            >
              {plan.highlighted && (
                <motion.span
                  animate={{ y: [0, -2, 0] }}
                  transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute -top-3 right-6 inline-flex items-center gap-1 rounded-full bg-brand-orange px-3 py-1 text-[11px] font-semibold text-white shadow-sm"
                >
                  <Sparkles className="h-3 w-3" />
                  Most Popular
                </motion.span>
              )}

              <div>
                <h3 className="font-serif-display text-2xl font-normal text-brand-ink">
                  {plan.name}
                </h3>
                <div className="mt-3 flex items-baseline gap-1.5">
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={displayPrice}
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      transition={{ duration: 0.2 }}
                      className="text-3xl font-bold text-brand-ink tabular-nums"
                    >
                      {displayPrice}
                    </motion.span>
                  </AnimatePresence>
                  <span className="text-xs text-brand-muted">
                    / {plan.period}
                    {yearly && plan.monthlyPrice !== "$0" ? " (billed yearly)" : ""}
                  </span>
                </div>
                <p className="mt-2.5 text-sm text-brand-muted leading-relaxed">
                  {plan.description}
                </p>

                <ul className="mt-6 space-y-2.5">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5 text-sm text-brand-ink">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-orange" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href={plan.ctaHref}
                className={`mt-7 block rounded-xl py-3 text-center text-sm font-semibold transition-colors ${
                  plan.highlighted
                    ? "bg-brand-orange text-white hover:bg-brand-accent-hover"
                    : "border border-brand-ink/20 text-brand-ink hover:bg-brand-ink hover:text-white"
                }`}
              >
                {plan.ctaLabel}
              </Link>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
