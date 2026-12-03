"use client";

import { ReactNode } from "react";
import { motion } from "framer-motion";
import Button from "./Button";
import { Compass } from "lucide-react";

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionHref?: string;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  secondaryActionHref?: string;
  className?: string;
}

export default function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  actionHref,
  secondaryActionLabel,
  onSecondaryAction,
  secondaryActionHref,
  className = "",
}: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className={`rounded-2xl border border-dashed border-brand-ink/15 bg-white/75 p-10 sm:p-12 text-center backdrop-blur-md shadow-neu-sm ${className}`}
    >
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-bg-mid text-brand-ink">
        {icon || <Compass className="h-6 w-6 text-brand-orange" />}
      </div>
      <h3 className="font-serif-display text-xl font-normal text-brand-ink mb-1.5">{title}</h3>
      {description && (
        <p className="mx-auto max-w-sm text-xs sm:text-sm text-brand-muted mb-6 leading-relaxed">
          {description}
        </p>
      )}
      {(actionLabel || secondaryActionLabel) && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {actionLabel && (onAction || actionHref) && (
            <Button variant="primary" onClick={onAction} href={actionHref} className="text-xs py-2 px-4">
              {actionLabel}
            </Button>
          )}
          {secondaryActionLabel && (onSecondaryAction || secondaryActionHref) && (
            <Button
              variant="secondary"
              onClick={onSecondaryAction}
              href={secondaryActionHref}
              className="text-xs py-2 px-4"
            >
              {secondaryActionLabel}
            </Button>
          )}
        </div>
      )}
    </motion.div>
  );
}
