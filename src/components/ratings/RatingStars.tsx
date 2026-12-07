'use client';

import { Star } from 'lucide-react';

interface RatingStarsProps {
  value: number;
  onChange?: (value: number) => void;
  size?: number;
  showValue?: boolean;
  className?: string;
}

export default function RatingStars({
  value,
  onChange,
  size = 16,
  showValue = false,
  className = '',
}: RatingStarsProps) {
  const rounded = Math.round(value);
  const interactive = typeof onChange === 'function';

  return (
    <div className={`inline-flex items-center gap-1 ${className}`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= rounded;
        const icon = (
          <Star
            width={size}
            height={size}
            className={filled ? 'fill-brand-star text-brand-star' : 'text-brand-light'}
          />
        );

        if (!interactive) {
          return <span key={star}>{icon}</span>;
        }

        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange?.(star)}
            className="rounded-md p-0.5 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange"
            aria-label={`Rate ${star} out of 5`}
            aria-pressed={filled}
          >
            {icon}
          </button>
        );
      })}
      {showValue && (
        <span className="ml-1 text-xs font-bold text-brand-ink">
          {value > 0 ? value.toFixed(1) : 'New'}
        </span>
      )}
    </div>
  );
}
