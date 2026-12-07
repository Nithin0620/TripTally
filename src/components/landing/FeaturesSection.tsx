"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Check, MapPin, Receipt, RefreshCw, Sparkles, Users } from "lucide-react";

const ITINERARY_STOPS = [
  { time: "09:30", title: "Wat Arun Riverside Ferry", tag: "Sightseeing", cost: "$4" },
  { time: "12:15", title: "Or Tor Kor Market Lunch", tag: "Food", cost: "$14" },
  { time: "15:40", title: "Talad Noi Street Art Walk", tag: "Explore", cost: "Free" },
];

const CURRENCY_TICKS = [
  { pair: "USD → THB", rate: "34.82", sample: "$120 → ฿4,178" },
  { pair: "EUR → JPY", rate: "163.40", sample: "€85 → ¥13,889" },
  { pair: "GBP → USD", rate: "1.27", sample: "£60 → $76.20" },
  { pair: "USD → MXN", rate: "17.15", sample: "$90 → $1,543" },
  { pair: "AUD → IDR", rate: "10,420", sample: "A$50 → Rp521k" },
  { pair: "CAD → EUR", rate: "0.68", sample: "C$140 → €95.20" },
];

const RECEIPTS = [
  {
    merchant: "Thipsamai Pad Thai",
    date: "DEC 07",
    items: [
      { label: "Pad Thai Egg Wrap ×2", price: "฿240" },
      { label: "Fresh Orange Juice", price: "฿150" },
    ],
    total: "฿390 · $11.20",
  },
  {
    merchant: "JR East Tokyo Rail",
    date: "DEC 10",
    items: [
      { label: "Narita Express ×2", price: "¥6,140" },
      { label: "Suica Top-up", price: "¥2,000" },
    ],
    total: "¥8,140 · $53.80",
  },
  {
    merchant: "Alfama Rooftop",
    date: "DEC 14",
    items: [
      { label: "Tapas & Vinho Verde", price: "€42.00" },
      { label: "Pastéis de Nata ×4", price: "€6.80" },
    ],
    total: "€48.80 · $52.70",
  },
];

type SplitMode = "equal" | "percent" | "shares";

const SPLIT_WEIGHTS: Record<SplitMode, { name: string; pct: number; label: string; color: string }[]> = {
  equal: [
    { name: "Alex", pct: 33.4, label: "33.3%", color: "bg-brand-orange" },
    { name: "Maya", pct: 33.3, label: "33.3%", color: "bg-brand-star" },
    { name: "Sam", pct: 33.3, label: "33.3%", color: "bg-brand-ink" },
  ],
  percent: [
    { name: "Alex", pct: 45, label: "45%", color: "bg-brand-orange" },
    { name: "Maya", pct: 35, label: "35%", color: "bg-brand-star" },
    { name: "Sam", pct: 20, label: "20%", color: "bg-brand-ink" },
  ],
  shares: [
    { name: "Alex", pct: 50, label: "2 shares", color: "bg-brand-orange" },
    { name: "Maya", pct: 25, label: "1 share", color: "bg-brand-star" },
    { name: "Sam", pct: 25, label: "1 share", color: "bg-brand-ink" },
  ],
};

export default function FeaturesSection() {
  const [receiptIdx, setReceiptIdx] = useState(0);
  const [scanPulse, setScanPulse] = useState(0);
  const [splitMode, setSplitMode] = useState<SplitMode>("percent");
  const [billTotal, setBillTotal] = useState(120);

  const activeReceipt = RECEIPTS[receiptIdx];
  const splitRows = SPLIT_WEIGHTS[splitMode];

  const handleNextReceipt = () => {
    setReceiptIdx((prev) => (prev + 1) % RECEIPTS.length);
    setScanPulse((prev) => prev + 1);
  };

  return (
    <section id="features" className="py-20 px-[clamp(20px,9.5vw,170px)]">
      <div className="mx-auto max-w-6xl">
        <div className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-orange">
              Everything a group trip needs
            </p>
            <h2
              className="mt-1 font-serif-display font-normal text-brand-ink"
              style={{ fontSize: "clamp(28px, 3vw, 44px)", lineHeight: 1.12 }}
            >
              Plan it. Live it. Split it.
            </h2>
          </div>
          <p className="max-w-md text-sm sm:text-base text-brand-muted leading-relaxed">
            A shared workspace with moving parts that stay in sync—itineraries, receipts, chat, and balances.
          </p>
        </div>

        {/* Asymmetric Kinetic Bento */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* 1. AI Trip Planner — animated route line & staggered stops */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 relative overflow-hidden rounded-3xl border border-brand-ink/10 bg-white p-7 sm:p-8 shadow-neu-sm group flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-bg-soft px-3 py-1 text-[11px] font-semibold text-brand-orange">
                  <Sparkles className="h-3 w-3" />
                  AI Trip Planner
                </span>
                <h3 className="mt-3 font-serif-display text-2xl text-brand-ink leading-snug">
                  Area-grouped days, drawn on a live route
                </h3>
                <p className="mt-1.5 text-sm text-brand-muted max-w-md">
                  Generate a structured day-by-day plan with transit flow, estimated costs, and instant AI refinements.
                </p>
              </div>
              <Link
                href="/ai-planner"
                className="shrink-0 inline-flex h-10 w-10 items-center justify-center rounded-full border border-brand-ink/15 text-brand-ink transition-all duration-300 group-hover:bg-brand-orange group-hover:border-brand-orange group-hover:text-white group-hover:rotate-12"
                aria-label="Launch AI Planner"
              >
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Moving Route Timeline */}
            <div className="relative rounded-2xl border border-brand-ink/8 bg-brand-bg-soft/60 p-5 overflow-hidden">
              <svg
                className="pointer-events-none absolute left-[34px] top-7 h-[142px] w-4"
                viewBox="0 0 16 142"
                fill="none"
                aria-hidden="true"
              >
                <line
                  x1="8"
                  y1="4"
                  x2="8"
                  y2="138"
                  stroke="#e8cbb8"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
                <motion.line
                  x1="8"
                  y1="4"
                  x2="8"
                  y2="138"
                  stroke="#f39419"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.4, ease: "easeInOut" }}
                />
                <motion.circle
                  cx="8"
                  r="3.5"
                  fill="#f39419"
                  animate={{ cy: [6, 70, 134, 6] }}
                  transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
                />
              </svg>

              <div className="space-y-3">
                {ITINERARY_STOPS.map((stop, idx) => (
                  <motion.div
                    key={stop.title}
                    initial={{ opacity: 0, x: -12 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.45, delay: 0.15 + idx * 0.12 }}
                    whileHover={{ x: 4 }}
                    className="relative flex items-center justify-between gap-3 rounded-xl bg-white/95 px-4 py-2.5 pl-9 shadow-neu-sm border border-brand-ink/5"
                  >
                    <span className="absolute left-3 h-2.5 w-2.5 rounded-full bg-brand-orange ring-4 ring-brand-bg-soft" />
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-[11px] font-semibold tabular-nums text-brand-orange shrink-0">
                        {stop.time}
                      </span>
                      <span className="text-xs sm:text-sm font-medium text-brand-ink truncate">
                        {stop.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="hidden sm:inline-block rounded-full bg-brand-bg-soft px-2 py-0.5 text-[10px] font-medium text-brand-muted">
                        {stop.tag}
                      </span>
                      <span className="text-xs font-semibold text-brand-ink tabular-nums">
                        {stop.cost}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* 2. Receipt OCR — interactive multi-receipt laser scanner */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 relative overflow-hidden rounded-3xl border border-brand-ink/10 bg-white p-7 sm:p-8 shadow-neu-sm group flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-bg-soft px-3 py-1 text-[11px] font-semibold text-brand-ink">
                  <Receipt className="h-3 w-3 text-brand-orange" />
                  Receipt OCR
                </span>
                <h3 className="mt-3 font-serif-display text-2xl text-brand-ink leading-snug">
                  Snap &amp; extract in seconds
                </h3>
                <p className="mt-1.5 text-sm text-brand-muted">
                  Merchant, total, and currency parsed straight into your ledger.
                </p>
              </div>
              <button
                type="button"
                onClick={handleNextReceipt}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-brand-ink/15 bg-brand-bg-soft/70 px-3 py-1.5 text-[11px] font-semibold text-brand-ink hover:bg-brand-orange hover:border-brand-orange hover:text-white transition-colors"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Next</span>
              </button>
            </div>

            {/* Animated Receipt Scanner */}
            <div className="relative mx-auto w-full max-w-[300px] rounded-2xl border border-dashed border-brand-ink/20 bg-[#fdf9f6] p-4 shadow-neu-inset overflow-hidden">
              <motion.div
                key={scanPulse}
                aria-hidden="true"
                className="pointer-events-none absolute left-2 right-2 h-[2px] bg-gradient-to-r from-transparent via-brand-orange to-transparent shadow-[0_0_12px_2px_rgba(243,148,25,0.55)] z-10"
                animate={{ top: ["12%", "86%", "12%"] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
              />
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeReceipt.merchant}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="flex items-center justify-between border-b border-dashed border-brand-ink/15 pb-2 mb-2.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-brand-ink">
                      {activeReceipt.merchant}
                    </span>
                    <span className="text-[10px] font-medium text-brand-muted">
                      {activeReceipt.date}
                    </span>
                  </div>
                  <div className="space-y-1.5 text-xs text-brand-muted font-mono">
                    {activeReceipt.items.map((item) => (
                      <div key={item.label} className="flex justify-between gap-2">
                        <span className="truncate">{item.label}</span>
                        <span className="text-brand-ink font-semibold shrink-0">{item.price}</span>
                      </div>
                    ))}
                    <div className="flex justify-between border-t border-dashed border-brand-ink/15 pt-1.5 mt-1.5 text-brand-ink font-bold">
                      <span>Extracted</span>
                      <span className="text-brand-orange">{activeReceipt.total}</span>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>

          {/* 3. Group Expense Splitting — interactive total slider + split mode switcher */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.55, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 relative overflow-hidden rounded-3xl border border-brand-ink/10 bg-white p-7 sm:p-8 shadow-neu-sm group flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-bg-soft px-3 py-1 text-[11px] font-semibold text-brand-orange">
                  Interactive Split
                </span>
                <h3 className="mt-3 font-serif-display text-2xl text-brand-ink leading-snug">
                  Equal, exact, or by shares
                </h3>
                <p className="mt-1.5 text-sm text-brand-muted">
                  Drag the bill or switch modes—balances recalculate live.
                </p>
              </div>
              <Link
                href="/expenses"
                className="shrink-0 inline-flex h-10 w-10 items-center justify-center rounded-full border border-brand-ink/15 text-brand-ink transition-all duration-300 group-hover:bg-brand-orange group-hover:border-brand-orange group-hover:text-white group-hover:rotate-12"
                aria-label="Track Expenses"
              >
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="space-y-3 rounded-2xl border border-brand-ink/8 bg-brand-bg-soft/55 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-brand-ink tabular-nums">
                  Dinner · ${billTotal}.00
                </span>
                <div className="flex items-center gap-1 rounded-full bg-white p-0.5 border border-brand-ink/10">
                  {(["equal", "percent", "shares"] as SplitMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setSplitMode(mode)}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold capitalize transition-colors ${
                        splitMode === mode
                          ? "bg-brand-ink text-white"
                          : "text-brand-muted hover:text-brand-ink"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="range"
                min={60}
                max={300}
                step={15}
                value={billTotal}
                onChange={(e) => setBillTotal(Number(e.target.value))}
                aria-label="Simulate bill total"
                className="w-full accent-brand-orange cursor-pointer h-1.5 bg-white rounded-lg"
              />

              {splitRows.map((m) => {
                const dollarAmount = ((billTotal * m.pct) / 100).toFixed(2);
                return (
                  <div key={m.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-brand-ink">{m.name}</span>
                      <span className="tabular-nums text-brand-muted">
                        {m.label} · <strong className="text-brand-ink">${dollarAmount}</strong>
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white">
                      <motion.div
                        className={`h-full rounded-full ${m.color}`}
                        animate={{ width: `${m.pct}%` }}
                        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* 4. Real-Time Trip Chat & Presence — floating bubbles + typing indicator */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.55, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 relative overflow-hidden rounded-3xl border border-brand-ink/10 bg-white p-7 sm:p-8 shadow-neu-sm group flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-bg-soft px-3 py-1 text-[11px] font-semibold text-brand-ink">
                  <Users className="h-3 w-3 text-brand-orange" />
                  Real-Time Chat &amp; Presence
                </span>
                <h3 className="mt-3 font-serif-display text-2xl text-brand-ink leading-snug">
                  Coordinate in the same room as your itinerary
                </h3>
                <p className="mt-1.5 text-sm text-brand-muted max-w-md">
                  Live group chat with active presence, plus one-click settlement transfers when the trip wraps.
                </p>
              </div>
              <Link
                href="/dashboard"
                className="shrink-0 inline-flex h-10 w-10 items-center justify-center rounded-full border border-brand-ink/15 text-brand-ink transition-all duration-300 group-hover:bg-brand-ink group-hover:text-white group-hover:rotate-12"
                aria-label="Open Dashboard"
              >
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="relative rounded-2xl border border-brand-ink/8 bg-brand-bg-soft/60 p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-brand-ink/8">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                  </span>
                  <span className="text-[11px] font-semibold text-brand-ink">
                    3 members viewing Bangkok Trip
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  <Check className="h-3 w-3" /> Synced
                </span>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: 0.2 }}
                className="flex items-end gap-2.5"
              >
                <div className="h-7 w-7 rounded-full bg-brand-orange text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                  M
                </div>
                <div className="rounded-2xl rounded-bl-sm bg-white px-3.5 py-2 text-xs text-brand-ink shadow-neu-sm">
                  Moved the river ferry to 9:30 AM — works for everyone?
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: 0.35 }}
                className="flex items-end justify-end gap-2.5"
              >
                <div className="rounded-2xl rounded-br-sm bg-brand-ink px-3.5 py-2 text-xs text-white shadow-neu-sm">
                  Perfect! Just scanned the ferry tickets too.
                </div>
                <div className="h-7 w-7 rounded-full bg-brand-star text-brand-ink text-[11px] font-bold flex items-center justify-center shrink-0">
                  A
                </div>
              </motion.div>

              <div className="flex items-center gap-2 pl-9 pt-0.5">
                <div className="inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1.5 shadow-neu-sm">
                  {[0, 1, 2].map((dot) => (
                    <motion.span
                      key={dot}
                      className="h-1.5 w-1.5 rounded-full bg-brand-muted"
                      animate={{ y: [0, -3, 0], opacity: [0.4, 1, 0.4] }}
                      transition={{ duration: 0.9, repeat: Infinity, delay: dot * 0.16 }}
                    />
                  ))}
                </div>
                <span className="text-[11px] text-brand-light">Sam is typing…</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Multi-Currency Kinetic Marquee Strip */}
        <div className="mt-10 relative overflow-hidden rounded-[28px] bg-brand-ink px-6 py-9 sm:px-10 sm:py-11 text-white shadow-warm-bar">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-7">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium text-brand-star">
                <MapPin className="h-3 w-3" />
                Multi-currency engine
              </span>
              <h3 className="mt-2.5 font-serif-display font-normal text-2xl sm:text-3xl text-white">
                One base currency, any receipt on Earth
              </h3>
            </div>
            <Link
              href="/ai-planner"
              className="shrink-0 inline-flex items-center justify-center gap-2 rounded-full bg-brand-orange px-6 py-3 text-xs sm:text-sm font-semibold text-white shadow-glow-amber hover:bg-brand-accent-hover transition-colors"
            >
              <span>Start a trip</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="relative overflow-hidden py-1">
            <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-brand-ink to-transparent z-10" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-brand-ink to-transparent z-10" />
            <motion.div
              className="flex w-max gap-3.5"
              animate={{ x: ["0%", "-50%"] }}
              transition={{ duration: 24, repeat: Infinity, ease: "linear" }}
            >
              {[...CURRENCY_TICKS, ...CURRENCY_TICKS].map((tick, idx) => (
                <div
                  key={`${tick.pair}-${idx}`}
                  className="flex items-center gap-3 rounded-full border border-white/12 bg-white/8 px-4 py-2 backdrop-blur-sm shrink-0"
                >
                  <span className="text-xs font-bold text-brand-star">{tick.pair}</span>
                  <span className="text-[11px] text-white/60 tabular-nums">{tick.rate}</span>
                  <span className="h-3 w-px bg-white/15" />
                  <span className="text-xs font-medium text-white/90 tabular-nums">{tick.sample}</span>
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
