"use client";

import { motion, useReducedMotion } from "framer-motion";

const FLOATING_OBJECTS = [
  { emoji: "✈️", left: "7%", top: "20%", size: 46, delay: 0, duration: 12, rotate: -14, dim: false },
  { emoji: "🌍", left: "83%", top: "15%", size: 54, delay: 1, duration: 15, rotate: 8, dim: true },
  { emoji: "🧭", left: "20%", top: "74%", size: 42, delay: 0.5, duration: 11, rotate: 12, dim: true },
  { emoji: "📍", left: "76%", top: "70%", size: 38, delay: 1.6, duration: 13, rotate: -8, dim: true },
  { emoji: "📸", left: "47%", top: "9%", size: 34, delay: 0.8, duration: 10, rotate: 12, dim: true },
  { emoji: "🎒", left: "10%", top: "48%", size: 36, delay: 2, duration: 16, rotate: -10, dim: true },
  { emoji: "⭐", left: "63%", top: "25%", size: 24, delay: 0.3, duration: 9, rotate: -12, dim: true },
  { emoji: "🎈", left: "89%", top: "46%", size: 34, delay: 1.2, duration: 17, rotate: 8, dim: true },
  { emoji: "🗺️", left: "34%", top: "82%", size: 36, delay: 1.8, duration: 14, rotate: 6, dim: true },
  { emoji: "🎉", left: "58%", top: "78%", size: 32, delay: 0.7, duration: 12, rotate: -6, dim: true },
];

export default function CelebrationBackdrop() {
  const reduce = useReducedMotion();

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Warm peach base */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#f7d9c6] via-[#fbe7da] to-[#fdf0e7]" />

      {/* Aurora glows */}
      <motion.div
        className="absolute -left-32 -top-32 h-[42rem] w-[42rem] rounded-full blur-[130px]"
        style={{
          background: "radial-gradient(circle, rgba(243,148,25,0.30) 0%, rgba(243,148,25,0) 70%)",
        }}
        animate={reduce ? undefined : { x: [0, 60, -20, 0], y: [0, 40, 10, 0], scale: [1, 1.12, 0.96, 1] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute -right-40 top-10 h-[40rem] w-[40rem] rounded-full blur-[140px]"
        style={{
          background: "radial-gradient(circle, rgba(247,195,37,0.32) 0%, rgba(247,195,37,0) 70%)",
        }}
        animate={reduce ? undefined : { x: [0, -50, 20, 0], y: [0, 60, -10, 0], scale: [1, 0.95, 1.1, 1] }}
        transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute bottom-[-18rem] left-1/3 h-[38rem] w-[38rem] rounded-full blur-[150px]"
        style={{
          background: "radial-gradient(circle, rgba(255,77,94,0.16) 0%, rgba(255,77,94,0) 70%)",
        }}
        animate={reduce ? undefined : { x: [0, 40, -30, 0], scale: [1, 1.15, 0.9, 1] }}
        transition={{ duration: 24, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Dotted texture */}
      <div
        className="absolute inset-0 opacity-[0.18]"
        style={{
          backgroundImage: "radial-gradient(rgba(29,26,28,0.55) 1px, transparent 1px)",
          backgroundSize: "26px 26px",
          maskImage: "radial-gradient(ellipse at center, black 18%, transparent 78%)",
          WebkitMaskImage: "radial-gradient(ellipse at center, black 18%, transparent 78%)",
        }}
      />

      {/* Slow rotating rings */}
      <motion.svg
        viewBox="0 0 400 400"
        className="absolute left-1/2 top-1/2 h-[80vmin] w-[80vmin] -translate-x-1/2 -translate-y-1/2 text-brand-ink/[0.07]"
        animate={reduce ? undefined : { rotate: 360 }}
        transition={{ duration: 120, repeat: Infinity, ease: "linear" }}
      >
        <circle cx="200" cy="200" r="196" fill="none" stroke="currentColor" strokeWidth="1" />
        <circle cx="200" cy="200" r="150" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="4 12" />
        <circle
          cx="200"
          cy="200"
          r="96"
          fill="none"
          stroke="#f39419"
          strokeOpacity="0.35"
          strokeWidth="1.2"
          strokeDasharray="2 10"
        />
      </motion.svg>

      {/* Floating travel objects */}
      {FLOATING_OBJECTS.map((obj, i) => (
        <motion.span
          key={i}
          className="absolute select-none"
          style={{
            left: obj.left,
            top: obj.top,
            fontSize: obj.size,
            lineHeight: 1,
            filter: obj.dim ? "blur(0.4px) saturate(0.9)" : "drop-shadow(0 10px 18px rgba(110,60,50,0.18))",
            opacity: obj.dim ? 0.38 : 0.7,
          }}
          animate={
            reduce
              ? { rotate: obj.rotate }
              : {
                  y: [0, -22, 8, 0],
                  x: [0, 10, -8, 0],
                  rotate: [obj.rotate, obj.rotate + 14, obj.rotate - 10, obj.rotate],
                }
          }
          transition={{ duration: obj.duration, repeat: Infinity, ease: "easeInOut", delay: obj.delay }}
        >
          {obj.emoji}
        </motion.span>
      ))}

      {/* Bottom fade into the next section */}
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[#fdf0e7]" />
    </div>
  );
}
