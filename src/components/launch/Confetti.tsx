"use client";

import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";

const PALETTE = ["#f39419", "#f7c325", "#ff4d5e", "#1d1a1c", "#ffffff", "#e8cbb8"];

// Deterministic PRNG so server & client markup match (no hydration mismatch).
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface RainParticle {
  id: number;
  left: number;
  size: number;
  delay: number;
  duration: number;
  color: string;
  round: boolean;
  sway: number;
  spin: number;
  opacity: number;
}

export function ConfettiRain({ count = 40, seed = 7 }: { count?: number; seed?: number }) {
  const reduce = useReducedMotion();

  const particles = useMemo<RainParticle[]>(() => {
    const rand = mulberry32(seed);
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      left: rand() * 100,
      size: 6 + rand() * 9,
      delay: rand() * 6,
      duration: 6 + rand() * 7,
      color: PALETTE[Math.floor(rand() * PALETTE.length)],
      round: rand() > 0.6,
      sway: (rand() - 0.5) * 140,
      spin: (rand() - 0.5) * 900,
      opacity: 0.5 + rand() * 0.5,
    }));
  }, [count, seed]);

  if (reduce) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {particles.map((p) => (
        <motion.span
          key={p.id}
          className="absolute top-[-12vh] block"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.round ? p.size : p.size * 0.5,
            backgroundColor: p.color,
            borderRadius: p.round ? "9999px" : "2px",
            opacity: p.opacity,
          }}
          animate={{
            y: ["0vh", "124vh"],
            x: [0, p.sway, p.sway * 0.4, 0],
            rotate: [0, p.spin],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: "linear",
            x: { duration: p.duration, delay: p.delay, repeat: Infinity, ease: "easeInOut" },
          }}
        />
      ))}
    </div>
  );
}

interface BurstParticle {
  id: number;
  angle: number;
  distance: number;
  size: number;
  color: string;
  round: boolean;
  spin: number;
}

export function ConfettiBurst({
  count = 60,
  className = "",
}: {
  count?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();

  const particles = useMemo<BurstParticle[]>(() => {
    const rand = mulberry32(2026);
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      angle: rand() * Math.PI * 2,
      distance: 120 + rand() * 360,
      size: 7 + rand() * 10,
      color: PALETTE[Math.floor(rand() * PALETTE.length)],
      round: rand() > 0.55,
      spin: (rand() - 0.5) * 1080,
    }));
  }, [count]);

  if (reduce) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute left-1/2 top-1/2 z-20 ${className}`}
    >
      {particles.map((p) => {
        const x = Math.cos(p.angle) * p.distance;
        const y = Math.sin(p.angle) * p.distance - 60;
        return (
          <motion.span
            key={p.id}
            className="absolute block"
            style={{
              width: p.size,
              height: p.round ? p.size : p.size * 0.55,
              backgroundColor: p.color,
              borderRadius: p.round ? "9999px" : "2px",
            }}
            initial={{ x: 0, y: 0, scale: 0.2, opacity: 0, rotate: 0 }}
            animate={{ x, y, scale: [0.2, 1, 0.9], opacity: [0, 1, 0], rotate: p.spin }}
            transition={{ duration: 1.9, delay: 0.15 + (p.id % 8) * 0.04, ease: [0.16, 1, 0.3, 1] }}
          />
        );
      })}
    </div>
  );
}
