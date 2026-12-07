"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { ChevronDown } from "lucide-react";

const faqItems = [
  {
    question: "How does TripTally calculate group settlements?",
    answer:
      "TripTally balances group expenses automatically by calculating who paid, who owes across equal, exact, percentage, or share splits, and the fewest transfers needed to settle up.",
  },
  {
    question: "Can I scan receipts and split in multiple currencies?",
    answer:
      "Yes. You can upload receipts for automatic extraction and log expenses in any currency with conversion rates applied cleanly to your trip ledger.",
  },
  {
    question: "How does the AI Trip Planner work?",
    answer:
      "Enter your destination, dates, group size, and interests to generate a structured day-by-day itinerary with area-grouped stops, weather context, and one-click saving into a live trip.",
  },
  {
    question: "Can I start from curated templates?",
    answer:
      "Absolutely. Pick from prebuilt expedition templates, customize stops and activities with your group in real time, and export to PDF, CSV, or calendar (.ics).",
  },
];

export default function FAQSection() {
  const [activeIndex, setActiveIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="relative overflow-hidden py-16 px-[clamp(20px,9.5vw,170px)]">
      {/* Subtle rotating line-art ring */}
      <motion.svg
        aria-hidden="true"
        viewBox="0 0 220 220"
        className="pointer-events-none absolute -left-20 top-10 h-56 w-56 text-brand-orange/15"
        animate={{ rotate: 360 }}
        transition={{ duration: 65, repeat: Infinity, ease: "linear" }}
      >
        <circle
          cx="110"
          cy="110"
          r="92"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeDasharray="5 8"
        />
        <circle
          cx="110"
          cy="110"
          r="62"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="2 6"
        />
      </motion.svg>

      <div className="relative mx-auto max-w-4xl">
        <div className="mb-10 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-orange">
            Answers
          </p>
          <h2
            className="mt-1 font-serif-display font-normal text-brand-ink"
            style={{ fontSize: "clamp(26px, 2.45vw, 36px)" }}
          >
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3.5">
          {faqItems.map((item, index) => {
            const isOpen = activeIndex === index;

            return (
              <article
                key={item.question}
                className={`relative rounded-2xl border transition-colors duration-300 p-5 shadow-neu-sm backdrop-blur-sm ${
                  isOpen
                    ? "border-brand-orange/40 bg-white"
                    : "border-brand-ink/10 bg-white/85 hover:bg-white"
                }`}
              >
                {isOpen && (
                  <motion.span
                    layoutId="faqActiveBar"
                    transition={{ type: "spring", stiffness: 360, damping: 32 }}
                    className="absolute left-0 top-4 bottom-4 w-1 rounded-r-full bg-brand-orange"
                  />
                )}

                <button
                  type="button"
                  onClick={() => setActiveIndex(isOpen ? null : index)}
                  className="flex w-full items-center justify-between gap-4 text-left pl-2"
                  aria-expanded={isOpen}
                >
                  <span className="text-sm sm:text-base font-semibold text-brand-ink">
                    {item.question}
                  </span>
                  <motion.span
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className={`shrink-0 transition-colors ${
                      isOpen ? "text-brand-orange" : "text-brand-muted"
                    }`}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </motion.span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden pl-2"
                    >
                      <p className="pt-3.5 text-sm leading-relaxed text-brand-muted">
                        {item.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
