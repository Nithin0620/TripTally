"use client";

import Link from "next/link";
import { motion } from "framer-motion";

const DUST_MOTES = [
  { left: "14%", bottom: "14%", size: 4, duration: 4.8, delay: 0 },
  { left: "24%", bottom: "20%", size: 3, duration: 5.4, delay: 0.7 },
  { left: "34%", bottom: "11%", size: 5, duration: 4.2, delay: 1.3 },
  { left: "44%", bottom: "24%", size: 3, duration: 5.8, delay: 0.4 },
  { left: "53%", bottom: "15%", size: 4, duration: 4.6, delay: 1.8 },
  { left: "62%", bottom: "19%", size: 2.5, duration: 5.1, delay: 0.9 },
  { left: "72%", bottom: "12%", size: 4, duration: 4.4, delay: 1.5 },
  { left: "82%", bottom: "22%", size: 3, duration: 5.2, delay: 0.2 },
];

export default function FooterSection() {
  return (
    <footer className="relative overflow-hidden border-t border-brand-ink/10 bg-gradient-to-b from-[#fdfaf7] via-[#fbf1e8] to-[#f4decb] text-brand-ink">
      {/* Subtle airy sky glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-white/75 to-transparent"
      />

      {/* Clean & Airy Navigation Content */}
      <div className="relative z-10 mx-auto max-w-7xl px-[clamp(20px,5vw,64px)] pt-16 pb-10 sm:pt-20">
        <div className="grid gap-10 md:grid-cols-4">
          <div>
            <Link href="/" className="font-serif-display text-2xl font-normal text-brand-ink">
              TripTally
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-brand-muted">
              Curated itineraries, collaborative trip planning, and effortless group expense splitting.
            </p>
          </div>

          <div>
            <h4 className="mb-4 text-xs font-semibold uppercase tracking-wider text-brand-ink">
              Product
            </h4>
            <div className="space-y-2.5">
              <Link href="/dashboard" className="block text-sm text-brand-muted transition hover:text-brand-ink">
                Dashboard
              </Link>
              <Link href="/explore" className="block text-sm text-brand-muted transition hover:text-brand-ink">
                Explore Places
              </Link>
              <Link href="/ai-planner" className="block text-sm text-brand-muted transition hover:text-brand-ink">
                AI Trip Planner
              </Link>
              <Link href="/templates" className="block text-sm text-brand-muted transition hover:text-brand-ink">
                Templates
              </Link>
            </div>
          </div>

          <div>
            <h4 className="mb-4 text-xs font-semibold uppercase tracking-wider text-brand-ink">
              Navigation
            </h4>
            <div className="space-y-2.5">
              <Link href="/map" className="block text-sm text-brand-muted transition hover:text-brand-ink">
                Interactive Map
              </Link>
              <Link href="/profile" className="block text-sm text-brand-muted transition hover:text-brand-ink">
                Profile &amp; Settings
              </Link>
              <Link href="/login" className="block text-sm text-brand-muted transition hover:text-brand-ink">
                Sign In
              </Link>
            </div>
          </div>

          <div>
            <h4 className="mb-4 text-xs font-semibold uppercase tracking-wider text-brand-ink">
              Support
            </h4>
            <div className="space-y-2.5">
              <Link href="/register" className="block text-sm text-brand-muted transition hover:text-brand-ink">
                Create Account
              </Link>
              <Link href="/forgot-password" className="block text-sm text-brand-muted transition hover:text-brand-ink">
                Reset Password
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Cinematic Horizon: Galloping Horse & Natural Dust Fade */}
      <div className="relative h-36 sm:h-48 md:h-56 w-full select-none pointer-events-none">
        {/* Soft trailing sand mist */}
        <motion.div
          aria-hidden="true"
          animate={{ opacity: [0.45, 0.7, 0.45], x: [0, -14, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-0 left-[10%] right-[12%] h-20 rounded-full bg-gradient-to-r from-transparent via-[#ebd0b5]/65 to-transparent blur-2xl"
        />

        {/* Drifting sand & dust particles */}
        {DUST_MOTES.map((mote, idx) => (
          <motion.span
            key={idx}
            aria-hidden="true"
            style={{
              left: mote.left,
              bottom: mote.bottom,
              width: mote.size,
              height: mote.size,
            }}
            className="absolute rounded-full bg-[#d8a97c]/55 blur-[0.5px]"
            animate={{
              x: [0, -48],
              y: [0, -14],
              opacity: [0, 0.75, 0],
              scale: [0.7, 1.15, 0.6],
            }}
            transition={{
              duration: mote.duration,
              delay: mote.delay,
              repeat: Infinity,
              ease: "easeOut",
            }}
          />
        ))}

        {/* Galloping Horse anchored at the bottom with natural edge dust fade */}
        <motion.div
          initial={{ opacity: 0, x: 28 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="absolute inset-y-0 right-0 w-[92%] sm:w-[74%] md:w-[62%] max-w-[780px] flex items-end justify-end"
          style={{
            WebkitMaskImage:
              "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.55) 18%, black 38%, black 95%, transparent 100%)",
            maskImage:
              "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.55) 18%, black 38%, black 95%, transparent 100%)",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/footer-horse.png"
            alt="Cinematic galloping horse trailing desert dust"
            className="h-full w-auto object-contain object-right-bottom drop-shadow-[0_10px_24px_rgba(110,60,50,0.10)]"
          />
        </motion.div>

        {/* Ground horizon fade */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#f2dac3]/90 via-[#f2dac3]/35 to-transparent"
        />
      </div>

      {/* Crisp Copyright Bar */}
      <div className="relative z-10 border-t border-brand-ink/10 bg-[#f2dac3]/60 backdrop-blur-[2px]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-[clamp(20px,5vw,64px)] py-5 text-xs text-brand-muted sm:flex-row">
          <p>&copy; 2026 TripTally. All rights reserved.</p>
          <p>Crafted for modern group travel.</p>
        </div>
      </div>
    </footer>
  );
}
