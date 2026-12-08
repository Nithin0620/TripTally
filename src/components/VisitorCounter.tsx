'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { visitor } from '@/services/visitor.service';
import { ConfettiBurst } from '@/components/launch/Confetti';

const ORBIT_DOTS = 6;

export default function VisitorCounter() {
  const reduce = useReducedMotion();
  const [count, setCount] = useState(0);
  const [display, setDisplay] = useState(0);
  const [loading, setLoading] = useState(true);
  const [landed, setLanded] = useState(false);

  useEffect(() => {
    let active = true;

    const initializeVisitor = async () => {
      try {
        if (typeof window === 'undefined') return;

        if (visitor.isNewVisitor()) {
          const newVisitorId = visitor.createVisitorId();
          if (newVisitorId) {
            await visitor.registerVisitor(newVisitorId);
          }
        }

        const totalCount = await visitor.getVisitorCount();
        if (active) setCount(totalCount);
      } catch {
        if (active) setCount(0);
      } finally {
        if (active) setLoading(false);
      }
    };

    initializeVisitor();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (loading) return;

    if (reduce || count === 0) {
      setDisplay(count);
      setLanded(true);
      return;
    }

    const duration = 2200;
    const start = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      setDisplay(Math.round(count * eased));

      if (t < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setDisplay(count);
        setLanded(true);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [loading, count, reduce]);

  const formatted = useMemo(
    () => new Intl.NumberFormat('en-US').format(display),
    [display]
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 text-brand-muted">
        <span className="h-2 w-2 animate-pulse rounded-full bg-brand-orange" />
        Counting explorers...
      </div>
    );
  }

  const isEmpty = count === 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.5 }}
      transition={{ duration: 0.6 }}
      className="relative mx-auto flex flex-col items-center"
    >
      {landed && !reduce && <ConfettiBurst count={48} />}

      <div className="relative inline-flex h-56 w-56 items-center justify-center sm:h-64 sm:w-64">
        <motion.div
          aria-hidden="true"
          className="absolute inset-0 rounded-full border border-dashed border-brand-orange/40"
          animate={reduce ? undefined : { rotate: 360 }}
          transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
        />

        <div className="absolute inset-3 rounded-full bg-brand-orange/15 blur-2xl" />

        <motion.div
          aria-hidden="true"
          className="absolute inset-0"
          animate={reduce ? undefined : { rotate: -360 }}
          transition={{ duration: 26, repeat: Infinity, ease: 'linear' }}
        >
          {Array.from({ length: ORBIT_DOTS }).map((_, i) => (
            <span
              key={i}
              className="absolute left-1/2 top-1/2 h-2 w-2 rounded-full shadow-[0_0_10px_rgba(243,148,25,0.9)]"
              style={{
                background: i % 2 === 0 ? '#f39419' : '#f7c325',
                transform: `translate(-50%, -50%) rotate(${(360 / ORBIT_DOTS) * i}deg) translateY(-104px)`,
                opacity: i % 2 === 0 ? 0.95 : 0.6,
              }}
            />
          ))}
        </motion.div>

        <div className="relative flex h-40 w-40 flex-col items-center justify-center rounded-full border border-brand-ink/10 bg-white shadow-[0_20px_60px_rgba(110,60,50,0.18)] sm:h-44 sm:w-44">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-700">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
            </span>
            Live
          </span>
          <span className="mt-1.5 text-4xl font-bold tabular-nums text-brand-ink sm:text-5xl">
            {formatted}
          </span>
          <span className="px-4 text-center text-[11px] font-medium leading-tight text-brand-muted">
            {isEmpty ? 'waiting for you' : 'explorers & counting'}
          </span>
        </div>
      </div>

      <p className="mt-6 max-w-sm text-center text-sm text-brand-muted">
        {isEmpty
          ? 'Be the first explorer to visit the new TripTally.'
          : 'Join the travellers already planning smarter, together.'}
      </p>
    </motion.div>
  );
}
