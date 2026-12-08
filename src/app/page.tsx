'use client';

import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import BrandLogo from '@/components/BrandLogo';
import Features from '@/components/launch/Features';
import CelebrationBackdrop from '@/components/launch/CelebrationBackdrop';
import { ConfettiBurst, ConfettiRain } from '@/components/launch/Confetti';
import LaunchCountdown from '@/components/launch/LaunchCountdown';
import VisitorCounter from '@/components/VisitorCounter';

const LIVE_URL = 'https://triptally.ssh.net.in';
const AI_PLANNER_URL = `${LIVE_URL}/ai-planner`;
const EXPLORE_URL = `${LIVE_URL}/explore`;

const HIGHLIGHTS = ['AI itineraries', 'Split expenses', 'Group budgets', 'Live maps'];

const TICKER = [
  'NOW LIVE',
  'AI ITINERARIES',
  'SPLIT EXPENSES',
  'GROUP BUDGETS',
  'SHARED TRIP PLANS',
  'TRAVEL SMARTER',
];

function ArrowIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ExternalIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M14 4h6v6M20 4l-8 8M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CopyIcon({ copied, className = '' }: { copied: boolean; className?: string }) {
  if (copied) {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="9" y="9" width="11" height="11" rx="2" stroke="currentColor" strokeWidth="2" />
      <path d="M5 15V5a1 1 0 0 1 1-1h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function ShareRow() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(LIVE_URL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const shareText = encodeURIComponent('TripTally is live! Plan together, spend smarter, travel further.');
  const shareUrl = encodeURIComponent(LIVE_URL);
  const pill =
    'inline-flex items-center gap-2 rounded-full border border-brand-ink/12 bg-white/80 px-4 py-2 text-sm font-medium text-brand-ink shadow-neu-sm backdrop-blur-sm transition hover:border-brand-orange/50 hover:bg-white';

  return (
    <div className="mt-10 flex flex-col items-center gap-3">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-light">Share the launch</p>
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button type="button" onClick={copy} className={pill}>
          <CopyIcon copied={copied} className="h-4 w-4 text-brand-orange" />
          {copied ? 'Link copied' : 'Copy link'}
        </button>
        <a href={`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`} target="_blank" rel="noopener noreferrer" className={pill}>
          X
        </a>
        <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`} target="_blank" rel="noopener noreferrer" className={pill}>
          LinkedIn
        </a>
        <a href={`https://wa.me/?text=${shareText}%20${shareUrl}`} target="_blank" rel="noopener noreferrer" className={pill}>
          WhatsApp
        </a>
      </div>
    </div>
  );
}

export default function Home() {
  const reduce = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <main id="top" className="relative min-h-screen overflow-hidden text-brand-ink">
      {/* Fixed header — main-site navbar branding */}
      <header
        className={`fixed inset-x-0 top-0 z-50 h-[74px] transition-all duration-500 ${
          scrolled
            ? 'border-b border-brand-ink/10 bg-[#f7d9c6]/86 backdrop-blur-[14px]'
            : 'border-b border-transparent bg-transparent'
        }`}
      >
        <div className="mx-auto flex h-full w-full items-center justify-between px-5 sm:px-8 lg:px-[clamp(20px,9.5vw,170px)]">
          <a href="#top" aria-label="TripTally home" className="transition-opacity hover:opacity-90">
            <BrandLogo tone="dark" size="md" />
          </a>

          <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
            <a href="#features" className="group relative py-1 text-sm font-medium text-brand-ink/80 transition hover:text-brand-ink">
              Features
              <span className="absolute bottom-0 left-0 h-[1.5px] w-full origin-right scale-x-0 bg-brand-ink transition-transform duration-300 ease-out group-hover:origin-left group-hover:scale-x-100" />
            </a>
            <a href="#community" className="group relative py-1 text-sm font-medium text-brand-ink/80 transition hover:text-brand-ink">
              Community
              <span className="absolute bottom-0 left-0 h-[1.5px] w-full origin-right scale-x-0 bg-brand-ink transition-transform duration-300 ease-out group-hover:origin-left group-hover:scale-x-100" />
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-brand-muted sm:inline-flex">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              Live
            </span>
            <a
              href={LIVE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1.5 rounded-full bg-brand-ink px-5 py-2.5 text-sm font-bold text-[#fdf0e7] shadow-neu-sm transition hover:bg-brand-orange hover:text-white"
            >
              Enter TripTally
              <ExternalIcon className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 pb-20 pt-28 sm:px-8">
        <CelebrationBackdrop />
        <ConfettiRain count={36} />

        <div className="relative z-10 mx-auto max-w-3xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-orange/40 bg-white/70 px-4 py-1.5 text-xs font-semibold text-brand-orange shadow-neu-sm backdrop-blur-sm"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-orange opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-orange" />
            </span>
            Now live · triptally.ssh.net.in
          </motion.div>

          <div className="relative">
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <ConfettiBurst count={64} />
            </div>
            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="text-4xl font-bold leading-[1.04] tracking-tight text-brand-ink sm:text-6xl md:text-7xl"
            >
              TripTally is
              <span className="relative ml-3 inline-block font-serif-display font-normal italic text-brand-orange">
                now live
                <svg viewBox="0 0 220 14" className="absolute -bottom-1 left-0 h-3 w-full text-brand-orange/50" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M2 9C50 3 120 2 218 6" stroke="currentColor" strokeWidth="4" strokeLinecap="round" fill="none" />
                </svg>
              </span>
            </motion.h1>
          </div>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-brand-muted sm:text-lg"
          >
            Your group trips just got a whole lot smarter. AI itineraries, shared budgets and
            one-tap expense splitting — all in one place, ready when you are.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
          >
            <a
              href={AI_PLANNER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-ink px-7 py-3.5 text-base font-bold text-[#fdf0e7] shadow-neu transition hover:bg-brand-orange hover:text-white sm:w-auto"
            >
              Start planning free
              <ArrowIcon className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </a>
            <a
              href={EXPLORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-brand-ink/20 bg-white/70 px-7 py-3.5 text-base font-semibold text-brand-ink shadow-neu-sm backdrop-blur-sm transition hover:border-brand-orange/50 hover:bg-white sm:w-auto"
            >
              Explore destinations
              <ExternalIcon className="h-4 w-4" />
            </a>
          </motion.div>

          <motion.ul
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.4 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-2"
          >
            {HIGHLIGHTS.map((item) => (
              <li
                key={item}
                className="inline-flex items-center gap-1.5 rounded-full border border-brand-ink/10 bg-white/60 px-3.5 py-1.5 text-xs font-medium text-brand-muted backdrop-blur-sm"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-brand-orange" />
                {item}
              </li>
            ))}
          </motion.ul>
        </div>

        <motion.div
          animate={reduce ? undefined : { y: [0, 8, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2 text-brand-ink/40"
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6">
            <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </motion.div>
      </section>

      {/* Ticker */}
      <div className="relative overflow-hidden border-y border-brand-ink/10 bg-brand-ink py-3">
        <motion.div
          className="flex w-max items-center gap-8 whitespace-nowrap"
          animate={reduce ? undefined : { x: ['0%', '-50%'] }}
          transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
        >
          {[0, 1].map((copy) => (
            <div key={copy} className="flex items-center gap-8" aria-hidden={copy === 1}>
              {TICKER.map((word) => (
                <span key={`${copy}-${word}`} className="flex items-center gap-8 text-sm font-bold uppercase tracking-[0.18em] text-brand-star">
                  {word}
                  <span className="text-brand-orange">✦</span>
                </span>
              ))}
            </div>
          ))}
        </motion.div>
      </div>

      {/* Features */}
      <div className="border-b border-brand-ink/5 bg-[#fdf0e7]/70">
        <Features />
      </div>

      {/* Community */}
      <section id="community" className="relative overflow-hidden px-5 py-24 sm:px-8">
        <div
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 20%, rgba(243,148,25,0.10) 0%, transparent 42%), radial-gradient(circle at 80% 80%, rgba(247,195,37,0.12) 0%, transparent 42%)',
          }}
        />
        <div className="relative mx-auto max-w-4xl text-center">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.5 }}
            className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-brand-orange"
          >
            The wait is over
          </motion.p>
          <motion.h2
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.5 }}
            className="text-3xl font-bold tracking-tight text-brand-ink sm:text-5xl"
          >
            Welcome to the <span className="font-serif-display font-normal italic text-brand-orange">community</span>
          </motion.h2>
          <p className="mx-auto mt-4 max-w-lg text-sm text-brand-muted sm:text-base">
            TripTally is officially out of the gate. Here is the launch, in numbers.
          </p>

          <div className="mt-14">
            <LaunchCountdown />
          </div>

          <VisitorCounter />

          <ShareRow />
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative overflow-hidden px-5 pb-24 sm:px-8">
        <div className="mx-auto max-w-5xl">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="relative overflow-hidden rounded-[2rem] bg-brand-ink px-6 py-14 text-center text-[#fdf0e7] shadow-warm-bar sm:px-12"
          >
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.14]"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 15% 20%, rgba(247,195,37,0.9) 0%, transparent 35%), radial-gradient(circle at 85% 80%, rgba(243,148,25,0.9) 0%, transparent 35%)',
              }}
            />
            <div className="relative">
              <h2 className="font-serif-display text-3xl font-normal sm:text-5xl">
                Your next trip <span className="italic text-brand-star">starts now.</span>
              </h2>
              <p className="mx-auto mt-4 max-w-lg text-sm font-medium text-white/60 sm:text-base">
                Bring the group — we&apos;ll handle the plans, the budgets and the bill splitting.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <a
                  href={AI_PLANNER_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center justify-center gap-2 rounded-full bg-brand-orange px-7 py-3.5 text-base font-bold text-white shadow-glow-amber transition hover:bg-brand-accent-hover"
                >
                  Start planning free
                  <ArrowIcon className="h-5 w-5 transition-transform group-hover:translate-x-1" />
                </a>
                <a
                  href={EXPLORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 px-7 py-3.5 text-base font-semibold text-white/90 transition hover:border-brand-star hover:text-brand-star"
                >
                  Explore destinations
                </a>
              </div>
              <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-white/40">
                {LIVE_URL.replace('https://', '')}
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-brand-ink/10 px-5 py-8 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 text-sm text-brand-muted sm:flex-row">
          <span className="inline-flex items-center gap-2">
            <BrandLogo tone="dark" size="sm" />
            <span className="hidden sm:inline">· Plan together, travel further.</span>
          </span>
          <a
            href={LIVE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="transition hover:text-brand-orange"
          >
            {LIVE_URL.replace('https://', '')}
          </a>
        </div>
      </footer>
    </main>
  );
}
