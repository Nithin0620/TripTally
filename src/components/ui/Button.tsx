"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "amber";

interface ButtonProps {
  href?: string;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
  variant?: ButtonVariant;
  type?: "button" | "submit";
  disabled?: boolean;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-ink text-white font-semibold border border-brand-ink shadow-neu-sm hover:bg-brand-ink/90 hover:shadow-neu transition-all duration-200",
  amber:
    "bg-brand-orange text-white font-semibold border border-brand-orange shadow-glow-amber hover:bg-brand-accent-hover hover:border-brand-accent-hover transition-all duration-200",
  secondary:
    "bg-white border border-brand-ink/12 text-brand-ink font-semibold shadow-neu-sm hover:bg-brand-bg-soft hover:border-brand-ink/25 transition-all duration-200",
  outline:
    "border-[1.4px] border-brand-ink text-brand-ink bg-transparent hover:bg-brand-ink hover:text-white font-semibold transition-all duration-200",
  ghost:
    "text-brand-muted hover:text-brand-ink hover:bg-brand-ink/5 font-medium transition-all duration-200",
};

export default function Button({
  href,
  onClick,
  children,
  className = "",
  variant = "primary",
  type = "button",
  disabled = false,
}: ButtonProps) {
  const buttonClasses = `inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange/60 disabled:opacity-50 disabled:cursor-not-allowed ${variantStyles[variant]} ${className}`;

  if (href) {
    return (
      <Link href={href} className="inline-block">
        <motion.button
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.98 }}
          className={buttonClasses}
          type={type}
          disabled={disabled}
        >
          {children}
        </motion.button>
      </Link>
    );
  }

  return (
    <motion.button
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={buttonClasses}
      type={type}
      disabled={disabled}
    >
      {children}
    </motion.button>
  );
}
