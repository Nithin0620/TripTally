"use client";

import LoadingSpinner from "./LoadingSpinner";
import Skeleton from "./Skeleton";

interface LoadingStateProps {
  variant?: "spinner" | "cards" | "inline";
  text?: string;
  count?: number;
  className?: string;
}

export default function LoadingState({
  variant = "spinner",
  text = "Loading...",
  count = 4,
  className = "",
}: LoadingStateProps) {
  if (variant === "cards") {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 ${className}`}
      >
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-brand-ink/10 bg-white/80 p-4 shadow-neu-sm space-y-3"
          >
            <Skeleton className="h-44 w-full rounded-xl" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        ))}
        <span className="sr-only">{text}</span>
      </div>
    );
  }

  if (variant === "inline") {
    return <LoadingSpinner size="sm" text={text} fullScreen={false} className={className} />;
  }

  return <LoadingSpinner size="md" text={text} fullScreen={false} className={className} />;
}
