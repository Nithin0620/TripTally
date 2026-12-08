"use client";

import { useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

const LIVE_URL = "https://triptally.ssh.net.in";

const ITINERARY_STOPS = [
  { time: "09:30", title: "Wat Arun Riverside Ferry", tag: "Sightseeing", cost: "$4" },
  { time: "12:15", title: "Or Tor Kor Market Lunch", tag: "Food", cost: "$14" },
  { time: "15:40", title: "Talad Noi Street Art Walk", tag: "Explore", cost: "Free" },
];

const RECEIPT_ITEMS = [
  { label: "Pad Thai Egg Wrap ×2", price: "฿240" },
  { label: "Fresh Orange Juice", price: "฿150" },
];

const CURRENCY_TICKS = [
  { pair: "USD → THB", sample: "$120 → ฿4,178" },
  { pair: "EUR → JPY", sample: "€85 → ¥13,889" },
  { pair: "GBP → MXN", sample: "£60 → $1,543" },
];

const EXTRAS = [
  "Real-time notifications",
  "Group invitations & join by link",
  "Shared budgets",
  "Settlement transfers",
  "Profile & preferences",
  "Cross-device sync",
];

type SplitMode = "equal" | "percent" | "shares";

const SPLITS: Record<SplitMode, { name: string; pct: number; label: string; color: string }[]> = {
  equal: [
    { name: "Alex", pct: 33.3, label: "33.3%", color: "bg-brand-orange" },
    { name: "Maya", pct: 33.3, label: "33.3%", color: "bg-brand-star" },
    { name: "Sam", pct: 33.4, label: "33.3%", color: "bg-brand-ink" },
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

type IconName = "sparkles" | "receipt" | "users" | "wallet" | "globe" | "pin" | "grid" | "arrow" | "check";

function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    className,
    "aria-hidden": true as const,
  };
  switch (name) {
    case "sparkles":
      return (
        <svg {...common}>
          <path d="M12 3l1.7 4.6L18 9.3l-4.3 1.7L12 15.6l-1.7-4.6L6 9.3l4.3-1.7L12 3z" fill="currentColor" />
          <path d="M18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" fill="currentColor" opacity="0.6" />
        </svg>
      );
    case "receipt":
      return (
        <svg {...common}>
          <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M9 8h6M9 12h6M9 16h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "users":
      return (
        <svg {...common}>
          <circle cx="9" cy="8" r="3" stroke="currentColor" strokeWidth="1.8" />
          <path d="M3.5 19a5.5 5.5 0 0 1 11 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M16 5.5a3 3 0 0 1 0 5.8M17 14a5 5 0 0 1 4 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "wallet":
      return (
        <svg {...common}>
          <rect x="3" y="6" width="18" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="M3 9.5h18" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="16.5" cy="14" r="1.3" fill="currentColor" />
        </svg>
      );
    case "globe":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
          <path d="M3 12h18M12 3c2.6 2.6 4 5.7 4 9s-1.4 6.4-4 9c-2.6-2.6-4-5.7-4-9s1.4-6.4 4-9z" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      );
    case "pin":
      return (
        <svg {...common}>
          <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="12" cy="10" r="2.4" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      );
    case "grid":
      return (
        <svg {...common}>
          <rect x="4" y="4" width="7" height="7" rx="1.6" stroke="currentColor" strokeWidth="1.8" />
          <rect x="13" y="4" width="7" height="7" rx="1.6" stroke="currentColor" strokeWidth="1.8" />
          <rect x="4" y="13" width="7" height="7" rx="1.6" stroke="currentColor" strokeWidth="1.8" />
          <rect x="13" y="13" width="7" height="7" rx="1.6" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      );
    case "arrow":
      return (
        <svg {...common}>
          <path d="M7 17L17 7M9 7h8v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "check":
      return (
        <svg {...common}>
          <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      return null;
  }
}

function Badge({ icon, children, tone = "orange" }: { icon: IconName; children: ReactNode; tone?: "orange" | "ink" }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${
        tone === "orange" ? "bg-brand-bg-soft text-brand-orange" : "bg-brand-bg-soft text-brand-ink"
      }`}
    >
      <Icon name={icon} className="h-3.5 w-3.5" />
      {children}
    </span>
  );
}

function CardLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="shrink-0 inline-flex h-10 w-10 items-center justify-center rounded-full border border-brand-ink/15 text-brand-ink transition-all duration-300 hover:rotate-12 hover:border-brand-orange hover:bg-brand-orange hover:text-white"
    >
      <Icon name="arrow" className="h-4 w-4" />
    </a>
  );
}

export default function Features() {
  const reduce = useReducedMotion();
  const [splitMode, setSplitMode] = useState<SplitMode>("percent");
  const rows = SPLITS[splitMode];

  return (
    <section id="features" className="relative px-5 py-20 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-orange">
              Everything a group trip needs
            </p>
            <h2 className="mt-1 font-serif-display text-3xl font-normal text-brand-ink sm:text-4xl md:text-5xl" style={{ lineHeight: 1.1 }}>
              Plan it. Live it. Split it.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-brand-muted sm:text-base">
            One shared workspace with moving parts that stay in sync — itineraries, receipts, chat,
            maps and balances.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* AI Trip Planner */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-brand-ink/10 bg-white p-6 shadow-neu-sm transition-shadow duration-300 hover:shadow-neu-lg sm:p-8 lg:col-span-2"
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <Badge icon="sparkles">AI Trip Planner</Badge>
                <h3 className="mt-3 font-serif-display text-2xl leading-snug text-brand-ink">
                  Day-by-day itineraries, drawn on a live route
                </h3>
                <p className="mt-1.5 max-w-md text-sm text-brand-muted">
                  Generate a structured plan with transit flow, estimated costs and instant AI
                  refinements.
                </p>
              </div>
              <CardLink href={`${LIVE_URL}/ai-planner`} label="Open AI Planner" />
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-brand-ink/10 bg-brand-bg-soft/60 p-5">
              <svg className="pointer-events-none absolute left-[34px] top-7 h-[142px] w-4" viewBox="0 0 16 142" fill="none" aria-hidden="true">
                <line x1="8" y1="4" x2="8" y2="138" stroke="#e8cbb8" strokeWidth="2" strokeDasharray="4 4" />
                <motion.line
                  x1="8" y1="4" x2="8" y2="138" stroke="#f39419" strokeWidth="2.5" strokeLinecap="round"
                  initial={{ pathLength: 0 }} whileInView={{ pathLength: 1 }} viewport={{ once: true }}
                  transition={{ duration: 1.4, ease: "easeInOut" }}
                />
                <motion.circle
                  cx="8" r="3.5" fill="#f39419"
                  animate={reduce ? undefined : { cy: [6, 70, 134, 6] }}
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
                    className="relative flex items-center justify-between gap-3 rounded-xl border border-brand-ink/5 bg-white/95 px-4 py-2.5 pl-9 shadow-neu-sm"
                  >
                    <span className="absolute left-3 h-2.5 w-2.5 rounded-full bg-brand-orange ring-4 ring-brand-bg-soft" />
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="shrink-0 text-[11px] font-semibold tabular-nums text-brand-orange">{stop.time}</span>
                      <span className="truncate text-xs font-medium text-brand-ink sm:text-sm">{stop.title}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="hidden rounded-full bg-brand-bg-soft px-2 py-0.5 text-[10px] font-medium text-brand-muted sm:inline-block">{stop.tag}</span>
                      <span className="text-xs font-semibold tabular-nums text-brand-ink">{stop.cost}</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Receipt OCR */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-brand-ink/10 bg-white p-6 shadow-neu-sm transition-shadow duration-300 hover:shadow-neu-lg sm:p-8"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <Badge icon="receipt" tone="ink">Receipt OCR</Badge>
                <h3 className="mt-3 font-serif-display text-2xl leading-snug text-brand-ink">Snap &amp; extract in seconds</h3>
                <p className="mt-1.5 text-sm text-brand-muted">Merchant, total and currency parsed straight into your ledger.</p>
              </div>
            </div>

            <div className="relative mx-auto mt-5 w-full max-w-[280px] overflow-hidden rounded-2xl border border-dashed border-brand-ink/20 bg-[#fdf9f6] p-4">
              {!reduce && (
                <motion.div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-2 right-2 z-10 h-[2px] bg-gradient-to-r from-transparent via-brand-orange to-transparent shadow-[0_0_12px_2px_rgba(243,148,25,0.55)]"
                  animate={{ top: ["12%", "86%", "12%"] }}
                  transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
                />
              )}
              <div className="mb-2.5 flex items-center justify-between border-b border-dashed border-brand-ink/15 pb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-brand-ink">Thipsamai Pad Thai</span>
                <span className="text-[10px] font-medium text-brand-muted">DEC 07</span>
              </div>
              <div className="space-y-1.5 font-mono text-xs text-brand-muted">
                {RECEIPT_ITEMS.map((item) => (
                  <div key={item.label} className="flex justify-between gap-2">
                    <span className="truncate">{item.label}</span>
                    <span className="shrink-0 font-semibold text-brand-ink">{item.price}</span>
                  </div>
                ))}
                <div className="mt-1.5 flex justify-between border-t border-dashed border-brand-ink/15 pt-1.5 font-bold text-brand-ink">
                  <span>Extracted</span>
                  <span className="text-brand-orange">฿390 · $11.20</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Expense splitting */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.55, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-brand-ink/10 bg-white p-6 shadow-neu-sm transition-shadow duration-300 hover:shadow-neu-lg sm:p-8"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <Badge icon="wallet">Split expenses</Badge>
                <h3 className="mt-3 font-serif-display text-2xl leading-snug text-brand-ink">Equal, exact or by shares</h3>
                <p className="mt-1.5 text-sm text-brand-muted">Switch modes and balances recalculate live.</p>
              </div>
              <CardLink href={`${LIVE_URL}/expenses`} label="Track expenses" />
            </div>

            <div className="mt-5 space-y-3 rounded-2xl border border-brand-ink/10 bg-brand-bg-soft/55 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold tabular-nums text-brand-ink">Dinner · $120.00</span>
                <div className="flex items-center gap-1 rounded-full border border-brand-ink/10 bg-white p-0.5">
                  {(["equal", "percent", "shares"] as SplitMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setSplitMode(mode)}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold capitalize transition-colors ${
                        splitMode === mode ? "bg-brand-ink text-white" : "text-brand-muted hover:text-brand-ink"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
              {rows.map((m) => (
                <div key={m.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-brand-ink">{m.name}</span>
                    <span className="tabular-nums text-brand-muted">
                      {m.label} · <strong className="text-brand-ink">${((120 * m.pct) / 100).toFixed(2)}</strong>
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
              ))}
            </div>
          </motion.div>

          {/* Real-time collaboration */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.55, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-brand-ink/10 bg-white p-6 shadow-neu-sm transition-shadow duration-300 hover:shadow-neu-lg sm:p-8 lg:col-span-2"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <Badge icon="users" tone="ink">Real-time chat &amp; presence</Badge>
                <h3 className="mt-3 font-serif-display text-2xl leading-snug text-brand-ink">Coordinate in the same room as your itinerary</h3>
                <p className="mt-1.5 max-w-md text-sm text-brand-muted">
                  Live group chat with active presence, plus one-click settlement transfers when the trip wraps.
                </p>
              </div>
              <CardLink href={`${LIVE_URL}/dashboard`} label="Open dashboard" />
            </div>

            <div className="relative space-y-2.5 rounded-2xl border border-brand-ink/10 bg-brand-bg-soft/60 p-4 sm:p-5">
              <div className="flex items-center justify-between border-b border-brand-ink/10 pb-2">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  </span>
                  <span className="text-[11px] font-semibold text-brand-ink">3 members viewing Bangkok Trip</span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                  <Icon name="check" className="h-3 w-3" /> Synced
                </span>
              </div>
              <div className="flex items-end gap-2.5">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-orange text-[11px] font-bold text-white">M</div>
                <div className="rounded-2xl rounded-bl-sm bg-white px-3.5 py-2 text-xs text-brand-ink shadow-neu-sm">
                  Moved the river ferry to 9:30 AM — works for everyone?
                </div>
              </div>
              <div className="flex items-end justify-end gap-2.5">
                <div className="rounded-2xl rounded-br-sm bg-brand-ink px-3.5 py-2 text-xs text-white shadow-neu-sm">
                  Perfect! Just scanned the ferry tickets too.
                </div>
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-star text-[11px] font-bold text-brand-ink">A</div>
              </div>
              <div className="flex items-center gap-2 pl-9 pt-0.5">
                <div className="inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1.5 shadow-neu-sm">
                  {[0, 1, 2].map((dot) => (
                    <motion.span
                      key={dot}
                      className="h-1.5 w-1.5 rounded-full bg-brand-muted"
                      animate={reduce ? undefined : { y: [0, -3, 0], opacity: [0.4, 1, 0.4] }}
                      transition={{ duration: 0.9, repeat: Infinity, delay: dot * 0.16 }}
                    />
                  ))}
                </div>
                <span className="text-[11px] text-brand-light">Sam is typing…</span>
              </div>
            </div>
          </motion.div>

          {/* Multi-currency */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.55, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-brand-ink/10 bg-white p-6 shadow-neu-sm transition-shadow duration-300 hover:shadow-neu-lg sm:p-8"
          >
            <div>
              <Badge icon="globe">Multi-currency</Badge>
              <h3 className="mt-3 font-serif-display text-2xl leading-snug text-brand-ink">One base currency, any receipt on Earth</h3>
              <p className="mt-1.5 text-sm text-brand-muted">Live rates keep every split fair, wherever you are.</p>
            </div>
            <div className="mt-5 space-y-2">
              {CURRENCY_TICKS.map((tick) => (
                <div key={tick.pair} className="flex items-center justify-between rounded-xl border border-brand-ink/10 bg-brand-bg-soft/60 px-3 py-2">
                  <span className="text-[11px] font-bold text-brand-orange">{tick.pair}</span>
                  <span className="text-[11px] font-medium tabular-nums text-brand-ink">{tick.sample}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Explore & maps */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.55, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-brand-ink/10 bg-white p-6 shadow-neu-sm transition-shadow duration-300 hover:shadow-neu-lg sm:p-8"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <Badge icon="pin" tone="ink">Explore &amp; maps</Badge>
                <h3 className="mt-3 font-serif-display text-2xl leading-snug text-brand-ink">Curated places, live maps</h3>
                <p className="mt-1.5 text-sm text-brand-muted">Discover stays and pin them straight onto your route.</p>
              </div>
              <CardLink href={`${LIVE_URL}/explore`} label="Explore destinations" />
            </div>
            <div className="relative mt-5 h-32 overflow-hidden rounded-2xl border border-brand-ink/10 bg-gradient-to-br from-brand-bg-soft to-brand-bg/70">
              <div
                className="absolute inset-0 opacity-40"
                style={{
                  backgroundImage: "radial-gradient(rgba(29,26,28,0.25) 1px, transparent 1px)",
                  backgroundSize: "16px 16px",
                }}
              />
              {[
                { left: "24%", top: "34%" },
                { left: "58%", top: "22%" },
                { left: "72%", top: "62%" },
              ].map((pin, i) => (
                <span key={i} className="absolute" style={{ left: pin.left, top: pin.top }}>
                  <span className="absolute -inset-2 animate-ping rounded-full bg-brand-orange/30" style={{ animationDelay: `${i * 0.5}s` }} />
                  <span className="relative block h-3 w-3 rounded-full border-2 border-white bg-brand-orange shadow" />
                </span>
              ))}
            </div>
          </motion.div>

          {/* Templates & dashboard */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.55, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-brand-ink/10 bg-white p-6 shadow-neu-sm transition-shadow duration-300 hover:shadow-neu-lg sm:p-8"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <Badge icon="grid">Templates &amp; dashboard</Badge>
                <h3 className="mt-3 font-serif-display text-2xl leading-snug text-brand-ink">Start from a plan that already works</h3>
                <p className="mt-1.5 text-sm text-brand-muted">Kick off from ready-made trips and track everything in one dashboard.</p>
              </div>
              <CardLink href={`${LIVE_URL}/templates`} label="Browse templates" />
            </div>
            <div className="mt-5 space-y-2 rounded-2xl border border-brand-ink/10 bg-brand-bg-soft/55 p-4">
              {["Budget tracker", "Day plan", "Group roster"].map((item, i) => (
                <div key={item} className="flex items-center justify-between rounded-xl bg-white px-3 py-2 shadow-neu-sm">
                  <span className="flex items-center gap-2 text-xs font-medium text-brand-ink">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white">
                      <Icon name="check" className="h-2.5 w-2.5" />
                    </span>
                    {item}
                  </span>
                  <motion.span
                    className="h-1.5 rounded-full bg-brand-orange/70"
                    initial={{ width: 8 }}
                    whileInView={{ width: [8, 46, 30] }}
                    viewport={{ once: true }}
                    transition={{ duration: 1.2, delay: i * 0.12, ease: "easeInOut" }}
                  />
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Also included */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
          {EXTRAS.map((extra) => (
            <span
              key={extra}
              className="inline-flex items-center gap-1.5 rounded-full border border-brand-ink/10 bg-white/70 px-3.5 py-1.5 text-xs font-medium text-brand-muted shadow-neu-sm backdrop-blur-sm"
            >
              <Icon name="check" className="h-3 w-3 text-brand-orange" />
              {extra}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
