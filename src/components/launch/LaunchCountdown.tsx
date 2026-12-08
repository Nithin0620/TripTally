"use client";

import { motion, useReducedMotion } from "framer-motion";

const UNITS = [
  { label: "Days", value: "00" },
  { label: "Hours", value: "00" },
  { label: "Minutes", value: "00" },
  { label: "Seconds", value: "00" },
];

export default function LaunchCountdown() {
  const reduce = useReducedMotion();

  return (
    <div className="mb-14">
      <div className="mb-4 flex items-center justify-center gap-2">
        <motion.span
          animate={reduce ? undefined : { rotate: [0, 14, -8, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          className="text-xl"
          aria-hidden="true"
        >
          🎉
        </motion.span>
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-orange">
          Launch countdown
        </p>
      </div>

      <div className="flex items-stretch justify-center gap-2.5 sm:gap-4">
        {UNITS.map((unit, i) => (
          <motion.div
            key={unit.label}
            initial={{ opacity: 0, y: 18, rotateX: -35, scale: 0.9 }}
            whileInView={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.6, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center"
            style={{ transformPerspective: 800 }}
          >
            <motion.div
              animate={
                reduce
                  ? undefined
                  : {
                      boxShadow: [
                        "0 10px 26px rgba(110,60,50,0.10)",
                        "0 14px 34px rgba(243,148,25,0.28)",
                        "0 10px 26px rgba(110,60,50,0.10)",
                      ],
                    }
              }
              transition={{ duration: 2.6, repeat: Infinity, delay: i * 0.2, ease: "easeInOut" }}
              className="relative flex h-[72px] w-[64px] items-center justify-center overflow-hidden rounded-2xl border border-brand-ink/10 bg-white/90 shadow-neu-sm backdrop-blur-sm sm:h-24 sm:w-20"
            >
              {/* Sheen sweep */}
              {!reduce && (
                <motion.span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 rotate-12 bg-gradient-to-r from-transparent via-white/80 to-transparent"
                  animate={{ x: ["0%", "320%"] }}
                  transition={{ duration: 2.8, repeat: Infinity, repeatDelay: 1.4, delay: i * 0.2, ease: "easeInOut" }}
                />
              )}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/70 to-transparent"
              />
              <motion.span
                animate={reduce ? undefined : { scale: [1, 1.06, 1] }}
                transition={{ duration: 2.6, repeat: Infinity, delay: i * 0.2, ease: "easeInOut" }}
                className="relative text-3xl font-bold tabular-nums text-brand-ink sm:text-5xl"
              >
                {unit.value}
              </motion.span>
              <span className="pointer-events-none absolute bottom-1.5 left-1/2 h-1 w-6 -translate-x-1/2 rounded-full bg-brand-orange/70" />
            </motion.div>
            <span className="mt-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-light sm:text-xs">
              {unit.label}
            </span>
          </motion.div>
        ))}
      </div>

      <p className="mt-5 inline-flex w-full items-center justify-center gap-1.5 text-sm font-semibold text-emerald-600">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
        </span>
        00 — the wait is over, we&apos;re live
      </p>
    </div>
  );
}
