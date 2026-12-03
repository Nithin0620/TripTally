"use client";

import { motion } from "framer-motion";
import { AlertTriangle, RefreshCw } from "lucide-react";
import Button from "./Button";

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
  actionLabel?: string;
  actionHref?: string;
  className?: string;
}

export default function ErrorState({
  title = "Something went wrong",
  message = "We couldn't load this right now. Please try again.",
  onRetry,
  retryLabel = "Try again",
  actionLabel,
  actionHref,
  className = "",
}: ErrorStateProps) {
  return (
    <motion.div
      role="alert"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className={`rounded-2xl border border-rose-200/80 bg-white/85 p-8 sm:p-10 text-center backdrop-blur-md shadow-neu ${className}`}
    >
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-brand-heart">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h3 className="font-serif-display text-xl font-normal text-brand-ink mb-1.5">{title}</h3>
      <p className="mx-auto max-w-md text-xs sm:text-sm text-brand-muted mb-6 leading-relaxed">
        {message}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        {onRetry && (
          <Button variant="primary" onClick={onRetry} className="text-xs py-2 px-4 gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" />
            {retryLabel}
          </Button>
        )}
        {actionLabel && actionHref && (
          <Button variant="secondary" href={actionHref} className="text-xs py-2 px-4">
            {actionLabel}
          </Button>
        )}
      </div>
    </motion.div>
  );
}
