"use client";

import { motion } from "framer-motion";

interface BrandLogoProps {
  tone?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: { box: "h-7 w-7", icon: "h-4 w-4", text: "text-[21px]", gap: "gap-2" },
  md: { box: "h-8 w-8", icon: "h-4.5 w-4.5", text: "text-[25px]", gap: "gap-2.5" },
  lg: { box: "h-9 w-9", icon: "h-5 w-5", text: "text-[30px]", gap: "gap-2.5" },
};

export default function BrandLogo({
  tone = "dark",
  size = "md",
  className = "",
}: BrandLogoProps) {
  const s = SIZE_MAP[size];
  const isLight = tone === "light";

  return (
    <span className={`inline-flex items-center ${s.gap} select-none group ${className}`}>
      {/* Custom Route-Tally Emblem */}
      <motion.span
        whileHover={{ rotate: -8, scale: 1.06 }}
        transition={{ type: "spring", stiffness: 360, damping: 20 }}
        className={`relative inline-flex ${s.box} items-center justify-center rounded-xl border transition-colors duration-300 ${
          isLight
            ? "border-white/25 bg-white/10 text-white backdrop-blur-sm"
            : "border-brand-ink/12 bg-white text-brand-ink shadow-neu-sm"
        }`}
      >
        <svg
          viewBox="0 0 28 28"
          fill="none"
          className={s.icon}
          aria-hidden="true"
        >
          {/* Curved travel route arc */}
          <path
            d="M5 20C6.5 11.5 13 7 22 6.5"
            stroke={isLight ? "#f7c325" : "#f39419"}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Tally ledger ticks */}
          <path
            d="M11 19.5V14.5M15.5 19.5V12M20 19.5V13.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.88"
          />
          {/* Destination waypoint dot */}
          <circle
            cx="22"
            cy="6.5"
            r="2.4"
            fill={isLight ? "#f7c325" : "#f39419"}
          />
        </svg>
      </motion.span>

      {/* Dual-Type Editorial Wordmark: Sans 'Trip' + Italic Serif 'Tally' */}
      <span className={`${s.text} leading-none tracking-[-0.03em] flex items-baseline`}>
        <span className={`font-light ${isLight ? "text-white" : "text-brand-ink"}`}>
          Trip
        </span>
        <span
          className={`font-serif-display italic font-normal ml-[1px] ${
            isLight ? "text-brand-star" : "text-brand-orange"
          }`}
        >
          Tally
        </span>
        <span
          className={`ml-0.5 inline-block h-1.5 w-1.5 rounded-full transition-transform duration-300 group-hover:scale-150 ${
            isLight ? "bg-brand-star" : "bg-brand-orange"
          }`}
          aria-hidden="true"
        />
      </span>
    </span>
  );
}
