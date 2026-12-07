"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Compass, Plane, Sparkles } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

const DUST_MOTES = [
  { left: "12%", bottom: "10%", size: 5, duration: 4.5, delay: 0 },
  { left: "20%", bottom: "18%", size: 3.5, duration: 5.2, delay: 0.5 },
  { left: "28%", bottom: "8%", size: 6, duration: 4.1, delay: 1.1 },
  { left: "35%", bottom: "22%", size: 3, duration: 5.7, delay: 0.3 },
  { left: "42%", bottom: "13%", size: 4.5, duration: 4.6, delay: 1.6 },
  { left: "49%", bottom: "19%", size: 3, duration: 5.1, delay: 0.8 },
  { left: "56%", bottom: "9%", size: 5, duration: 4.3, delay: 1.4 },
  { left: "64%", bottom: "21%", size: 3.5, duration: 5.4, delay: 0.2 },
  { left: "71%", bottom: "12%", size: 4, duration: 4.7, delay: 1.9 },
  { left: "78%", bottom: "17%", size: 3, duration: 5.0, delay: 0.6 },
  { left: "85%", bottom: "10%", size: 4.5, duration: 4.4, delay: 1.2 },
];

const SKY_STAMPS = [
  { label: "BKK · 13.75°N", left: "8%", top: "14%", duration: 5.5, delay: 0 },
  { label: "TYO · 35.67°N", left: "22%", top: "4%", duration: 6.2, delay: 0.8 },
  { label: "LIS · 38.72°N", right: "10%", top: "12%", duration: 5.8, delay: 0.4 },
];

export default function FooterSection() {
  return (
    <footer className="relative overflow-hidden border-t border-brand-ink/10 bg-gradient-to-b from-[#fdfaf7] via-[#fbf1e8] to-[#f2d8c0] text-brand-ink">
      {/* Subtle airy sky glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-52 bg-gradient-to-b from-white/80 to-transparent"
      />

      {/* Clean & Airy Navigation Content */}
      <div className="relative z-10 mx-auto max-w-7xl px-[clamp(20px,5vw,64px)] pt-16 pb-6 sm:pt-20">
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-brand-ink/10 pb-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-ink/10 bg-white/75 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-muted backdrop-blur-sm">
            <Compass className="h-3.5 w-3.5 text-brand-orange" />
            <span>Global Group Travel Workspace</span>
          </div>

          <div className="inline-flex items-center gap-2 text-xs font-medium text-brand-muted">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-orange opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-orange" />
            </span>
            <span>Itineraries · Receipts · Multi-Currency Settlements</span>
          </div>
        </div>

        <div className="grid gap-10 md:grid-cols-4">
          <div>
            <Link href="/" aria-label="TripTally Home">
              <BrandLogo tone="dark" size="lg" />
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-brand-muted">
              Curated itineraries, collaborative trip planning, and effortless group expense splitting.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-orange">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Built for crews that roam</span>
            </div>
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

      {/* Cinematic Centered Horizon: Larger Horse, Designer Typography & Moving Parts */}
      <div className="relative mt-4 h-64 sm:h-80 md:h-[380px] w-full select-none pointer-events-none">
        {/* Large Designer Editorial Watermark Typography */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-3 sm:top-6 flex flex-col items-center justify-center text-center overflow-hidden"
        >
          <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.38em] text-brand-orange/75 mb-1">
            Roam Free · Split Fair
          </p>
          <span className="tracking-[-0.03em] text-brand-ink/[0.055] whitespace-nowrap leading-none text-[clamp(48px,9.5vw,142px)] flex items-baseline">
            <span className="font-sans font-light">Trip</span>
            <span className="font-serif-display italic font-normal text-brand-orange/[0.11]">Tally</span>
          </span>
        </div>

        {/* Slow-Rotating Orbital Compass Ring behind the horse */}
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 360 360"
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-64 w-64 sm:h-80 sm:w-80 text-brand-orange/20"
          animate={{ rotate: 360 }}
          transition={{ duration: 70, repeat: Infinity, ease: "linear" }}
        >
          <circle
            cx="180"
            cy="180"
            r="165"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="6 10"
          />
          <circle
            cx="180"
            cy="180"
            r="120"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="2 8"
          />
          <circle cx="180" cy="15" r="3.5" fill="#f39419" fillOpacity="0.55" />
        </motion.svg>

        {/* Animated Dashed Sky Route + Moving Plane */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 180"
          preserveAspectRatio="none"
          className="hidden sm:block absolute inset-x-0 top-0 w-full h-36 opacity-50"
          fill="none"
        >
          <motion.path
            d="M 40 130 Q 340 20, 620 85 T 1160 40"
            stroke="#d99b66"
            strokeWidth="1.5"
            strokeDasharray="6 8"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 2.2, ease: "easeInOut" }}
          />
        </svg>

        <motion.div
          aria-hidden="true"
          className="hidden sm:flex absolute top-8 items-center justify-center h-7 w-7 rounded-full bg-white/85 border border-brand-ink/10 text-brand-orange shadow-neu-sm"
          animate={{
            left: ["8%", "50%", "90%"],
            y: [18, -14, 6],
            opacity: [0, 1, 1, 0],
          }}
          transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
        >
          <Plane className="h-3.5 w-3.5 rotate-12" />
        </motion.div>

        {/* Floating Destination Coordinate Stamps */}
        {SKY_STAMPS.map((stamp) => (
          <motion.div
            key={stamp.label}
            aria-hidden="true"
            style={{
              left: stamp.left,
              right: stamp.right,
              top: stamp.top,
            }}
            animate={{ y: [0, -8, 0] }}
            transition={{
              duration: stamp.duration,
              delay: stamp.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="hidden md:inline-flex absolute items-center gap-1.5 rounded-full border border-brand-ink/10 bg-white/70 px-3 py-1 text-[10px] font-semibold tracking-[0.16em] text-brand-muted shadow-neu-sm backdrop-blur-sm"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-brand-orange" />
            <span>{stamp.label}</span>
          </motion.div>
        ))}

        {/* Soft trailing sand mist */}
        <motion.div
          aria-hidden="true"
          animate={{ opacity: [0.5, 0.78, 0.5], scaleX: [0.97, 1.03, 0.97] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-0 left-[8%] right-[8%] h-24 rounded-full bg-gradient-to-r from-transparent via-[#e8c6a6]/75 to-transparent blur-2xl"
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
            className="absolute rounded-full bg-[#d49f6e]/65 blur-[0.5px]"
            animate={{
              x: [0, -64],
              y: [0, -18],
              opacity: [0, 0.85, 0],
              scale: [0.7, 1.2, 0.5],
            }}
            transition={{
              duration: mote.duration,
              delay: mote.delay,
              repeat: Infinity,
              ease: "easeOut",
            }}
          />
        ))}

        {/* Centered Large Galloping Horse with Natural Dust Fade */}
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
          className="relative mx-auto h-full w-full max-w-[1040px] flex items-end justify-center px-4"
          style={{
            WebkitMaskImage:
              "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.65) 14%, black 32%, black 82%, transparent 100%)",
            maskImage:
              "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.65) 14%, black 32%, black 82%, transparent 100%)",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/footer-horse.png"
            alt="Cinematic galloping horse trailing desert dust"
            className="h-full w-auto max-w-full object-contain object-bottom drop-shadow-[0_14px_30px_rgba(110,60,50,0.12)]"
          />
        </motion.div>

        {/* Ground horizon fade */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#f0d5bc]/95 via-[#f0d5bc]/45 to-transparent"
        />
      </div>

      {/* Crisp Copyright Bar */}
      <div className="relative z-10 border-t border-brand-ink/10 bg-[#efd3b8]/70 backdrop-blur-[2px]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-[clamp(20px,5vw,64px)] py-5 text-xs text-brand-muted sm:flex-row">
          <p>&copy; 2026 TripTally. All rights reserved.</p>
          <p>Crafted for modern group travel.</p>
        </div>
      </div>
    </footer>
  );
}
