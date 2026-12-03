"use client";

import Link from "next/link";
import { Check, Sparkles } from "lucide-react";

const PLANS = [
  {
    name: "Explorer",
    price: "$0",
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
    price: "$9",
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
    price: "$19",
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
  return (
    <section className="py-16 px-[clamp(20px,9.5vw,170px)]">
      <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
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
        <p className="max-w-sm text-sm text-brand-muted">
          Start free with your group and upgrade only when you want unlimited AI planning and receipt OCR.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PLANS.map((plan) => (
          <div
            key={plan.name}
            className={`relative flex flex-col justify-between rounded-2xl p-6 sm:p-7 transition-all duration-300 ${
              plan.highlighted
                ? "border-2 border-brand-orange bg-white shadow-warm-bar"
                : "border border-brand-ink/10 bg-white/85 shadow-neu hover:bg-white"
            }`}
          >
            {plan.highlighted && (
              <span className="absolute -top-3 right-6 inline-flex items-center gap-1 rounded-full bg-brand-orange px-3 py-1 text-[11px] font-semibold text-white shadow-sm">
                <Sparkles className="h-3 w-3" />
                Most Popular
              </span>
            )}

            <div>
              <h3 className="font-serif-display text-2xl font-normal text-brand-ink">
                {plan.name}
              </h3>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="text-3xl font-bold text-brand-ink">{plan.price}</span>
                <span className="text-xs text-brand-muted">/ {plan.period}</span>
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
          </div>
        ))}
      </div>
    </section>
  );
}
