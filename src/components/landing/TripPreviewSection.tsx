"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, CheckCircle2, MapPin, RotateCcw, Users } from "lucide-react";

type CityId = "bkk" | "cnx" | "hkt";

const CITIES: Record<
  CityId,
  {
    name: string;
    day: string;
    x: number;
    y: number;
    stops: { time: string; label: string; cost: string }[];
  }
> = {
  bkk: {
    name: "Bangkok",
    day: "Days 1–3",
    x: 68,
    y: 120,
    stops: [
      { time: "10:00", label: "Flight lands at BKK", cost: "Included" },
      { time: "14:00", label: "Wat Pho & Chao Phraya ferry", cost: "$12" },
      { time: "19:30", label: "Chinatown street food crawl", cost: "$24" },
    ],
  },
  cnx: {
    name: "Chiang Mai",
    day: "Days 4–6",
    x: 185,
    y: 44,
    stops: [
      { time: "08:30", label: "Doi Suthep sunrise drive", cost: "$18" },
      { time: "13:00", label: "Khao Soi lunch in Old City", cost: "$9" },
      { time: "18:00", label: "Night Bazaar & lantern walk", cost: "$15" },
    ],
  },
  hkt: {
    name: "Phuket",
    day: "Days 7–9",
    x: 312,
    y: 138,
    stops: [
      { time: "09:00", label: "Longtail boat to Koh Phi Phi", cost: "$45" },
      { time: "15:30", label: "Old Town heritage cafés", cost: "$11" },
      { time: "20:00", label: "Farewell beachside dinner", cost: "$64" },
    ],
  },
};

const TRANSFERS = [
  { from: "Maya", to: "Alex", amount: "$42.00" },
  { from: "Sam", to: "Alex", amount: "$18.00" },
];

export default function TripPreviewSection() {
  const [activeCity, setActiveCity] = useState<CityId>("bkk");
  const [settled, setSettled] = useState(false);

  const city = CITIES[activeCity];

  return (
    <section id="trip-preview" className="py-20 px-[clamp(20px,9.5vw,170px)]">
      <div className="mx-auto max-w-6xl">
        <div className="mb-12 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-orange">
              TripTally in action
            </p>
            <h2
              className="mt-1 font-serif-display font-normal text-brand-ink"
              style={{ fontSize: "clamp(28px, 3vw, 44px)", lineHeight: 1.12 }}
            >
              Touch the route. Settle the tab.
            </h2>
          </div>
          <Link
            href="/dashboard"
            className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold text-brand-ink border border-brand-ink/15 bg-white hover:bg-brand-orange hover:border-brand-orange hover:text-white transition-colors"
          >
            <span>Open dashboard</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Interactive Split Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Interactive Route Map + Itinerary Switcher */}
          <div className="lg:col-span-7 rounded-3xl border border-brand-ink/10 bg-white p-6 sm:p-8 shadow-neu-sm flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-orange">
                  Interactive Route Map
                </span>
                <h3 className="font-serif-display text-xl text-brand-ink">
                  Click a pin to inspect the day
                </h3>
              </div>
              <div className="flex items-center gap-1.5 rounded-full bg-brand-bg-soft p-1">
                {(Object.keys(CITIES) as CityId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveCity(id)}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                      activeCity === id
                        ? "bg-brand-ink text-white"
                        : "text-brand-muted hover:text-brand-ink"
                    }`}
                  >
                    {CITIES[id].name}
                  </button>
                ))}
              </div>
            </div>

            {/* Animated SVG Map Canvas */}
            <div className="relative rounded-2xl border border-brand-ink/8 bg-[#fdf7f2] p-4 mb-5 overflow-hidden">
              {/* Subtle topographic grid */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-35"
                style={{
                  backgroundImage:
                    "radial-gradient(#d8b8a4 1px, transparent 1px)",
                  backgroundSize: "18px 18px",
                }}
              />

              <svg
                viewBox="0 0 380 175"
                className="relative w-full h-40 overflow-visible"
                fill="none"
              >
                {/* Curved flight/train arcs */}
                <motion.path
                  d="M 68 120 Q 115 55, 185 44"
                  stroke="#e8cbb8"
                  strokeWidth="2"
                  strokeDasharray="5 5"
                />
                <motion.path
                  d="M 68 120 Q 115 55, 185 44"
                  stroke="#f39419"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.1, ease: "easeInOut" }}
                />

                <motion.path
                  d="M 185 44 Q 268 64, 312 138"
                  stroke="#e8cbb8"
                  strokeWidth="2"
                  strokeDasharray="5 5"
                />
                <motion.path
                  d="M 185 44 Q 268 64, 312 138"
                  stroke="#f39419"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.1, delay: 0.45, ease: "easeInOut" }}
                />

                {/* Clickable City Pins */}
                {(Object.keys(CITIES) as CityId[]).map((id) => {
                  const c = CITIES[id];
                  const isActive = activeCity === id;
                  return (
                    <g
                      key={id}
                      onClick={() => setActiveCity(id)}
                      className="cursor-pointer"
                    >
                      {isActive && (
                        <motion.circle
                          cx={c.x}
                          cy={c.y}
                          r="15"
                          fill="#f39419"
                          opacity={0.22}
                          animate={{ scale: [1, 1.35, 1], opacity: [0.28, 0.08, 0.28] }}
                          transition={{ duration: 2, repeat: Infinity }}
                        />
                      )}
                      <circle
                        cx={c.x}
                        cy={c.y}
                        r={isActive ? 8 : 6}
                        fill={isActive ? "#f39419" : "#1d1a1c"}
                        stroke="#ffffff"
                        strokeWidth="2.5"
                      />
                      <text
                        x={c.x}
                        y={c.y - 14}
                        textAnchor="middle"
                        className="fill-brand-ink text-[11px] font-semibold"
                      >
                        {c.name}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Active City Schedule */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeCity}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs text-brand-muted pb-1">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-brand-ink">
                    <MapPin className="h-3.5 w-3.5 text-brand-orange" />
                    {city.name}
                  </span>
                  <span className="font-medium">{city.day}</span>
                </div>
                {city.stops.map((stop) => (
                  <div
                    key={stop.label}
                    className="flex items-center justify-between rounded-xl border border-brand-ink/8 bg-brand-bg-soft/45 px-3.5 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-semibold text-brand-orange tabular-nums">
                        {stop.time}
                      </span>
                      <span className="text-brand-ink font-medium">{stop.label}</span>
                    </div>
                    <span className="font-semibold text-brand-muted tabular-nums">
                      {stop.cost}
                    </span>
                  </div>
                ))}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right: Interactive Settlement Simulator */}
          <div className="lg:col-span-5 rounded-3xl border border-brand-ink/10 bg-white p-6 sm:p-8 shadow-neu-sm flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3 mb-5">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-orange">
                    Smart Settlement
                  </span>
                  <h3 className="font-serif-display text-xl text-brand-ink">
                    Fewest transfers to zero out
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSettled((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    settled
                      ? "bg-emerald-600 text-white"
                      : "bg-brand-ink text-white hover:bg-brand-orange"
                  }`}
                >
                  {settled ? (
                    <>
                      <RotateCcw className="h-3 w-3" />
                      <span>Reset</span>
                    </>
                  ) : (
                    <span>Settle Up</span>
                  )}
                </button>
              </div>

              {/* Animated Transfer Lines */}
              <div className="space-y-3.5 rounded-2xl border border-brand-ink/8 bg-brand-bg-soft/55 p-4 mb-5">
                {TRANSFERS.map((t, idx) => (
                  <div
                    key={t.from}
                    className="rounded-xl bg-white p-3.5 border border-brand-ink/6 shadow-neu-sm"
                  >
                    <div className="flex items-center justify-between text-xs mb-2.5">
                      <span className="font-semibold text-brand-ink">{t.from}</span>
                      <span
                        className={`font-bold tabular-nums transition-colors ${
                          settled ? "text-emerald-600 line-through opacity-60" : "text-brand-orange"
                        }`}
                      >
                        {t.amount}
                      </span>
                      <span className="font-semibold text-brand-ink">{t.to}</span>
                    </div>

                    {/* Animated transfer track */}
                    <div className="relative h-1.5 w-full rounded-full bg-brand-bg-soft overflow-hidden">
                      <motion.div
                        className={`h-full rounded-full ${
                          settled ? "bg-emerald-500" : "bg-brand-orange"
                        }`}
                        initial={false}
                        animate={{ width: settled ? "100%" : "24%" }}
                        transition={{ duration: 0.65, delay: idx * 0.12, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Live Status Pill */}
            <div
              className={`flex items-center justify-between rounded-2xl px-4 py-3 text-xs font-semibold transition-colors ${
                settled
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : "bg-brand-bg-soft text-brand-ink border border-brand-ink/8"
              }`}
            >
              <div className="flex items-center gap-2">
                <CheckCircle2
                  className={`h-4 w-4 ${settled ? "text-emerald-600" : "text-brand-orange"}`}
                />
                <span>
                  {settled
                    ? "All group balances settled to $0.00"
                    : "2 transfers needed to settle $60.00"}
                </span>
              </div>
              <span className="tabular-nums opacity-75">
                {settled ? "Done" : "Pending"}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Group Banner with Animated Orbital Rings */}
        <div className="mt-12 relative overflow-hidden rounded-[30px] bg-brand-ink p-10 sm:p-14 shadow-warm-bar">
          <div
            className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1469854523082-cc61ee5d06bc?w=1600&q=80')] bg-cover bg-center opacity-20"
            aria-hidden="true"
          />
          <motion.svg
            aria-hidden="true"
            viewBox="0 0 240 240"
            className="pointer-events-none absolute -right-14 -top-14 h-64 w-64 text-white/10"
            animate={{ rotate: 360 }}
            transition={{ duration: 50, repeat: Infinity, ease: "linear" }}
          >
            <circle
              cx="120"
              cy="120"
              r="95"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeDasharray="6 8"
            />
            <circle
              cx="120"
              cy="120"
              r="65"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="3 6"
            />
          </motion.svg>

          <div className="relative mx-auto max-w-2xl text-center text-white">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-medium text-white/90 mb-4">
              <Users className="h-3.5 w-3.5 text-brand-orange" />
              Groups welcome
            </span>
            <h2 className="font-serif-display font-normal text-white text-2xl sm:text-3xl mb-4 leading-tight">
              Invite your crew, plan together
            </h2>
            <p className="text-sm text-white/85 max-w-lg mx-auto leading-relaxed mb-8">
              Share a trip link and let everyone add activities, log expenses, and chat in real time. No one plans alone.
            </p>
            <Link
              href="/register"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-white text-brand-ink px-8 py-3.5 text-sm font-semibold shadow-glow-amber hover:bg-brand-orange hover:text-white transition-colors"
            >
              <span>Create your first trip</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
