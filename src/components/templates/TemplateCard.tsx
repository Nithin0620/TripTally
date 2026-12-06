'use client';

import { ArrowRight, CalendarDays, Globe2, Lock, MapPin, Star, Wallet } from 'lucide-react';
import { Template } from '@/types';
import Button from '@/components/ui/Button';

interface TemplateCardProps {
  template: Template;
  onUse?: (template: Template) => void;
  onReviews?: (template: Template) => void;
}

export default function TemplateCard({ template, onUse, onReviews }: TemplateCardProps) {
  return (
    <article className="group flex h-full flex-col justify-between rounded-2xl border border-brand-ink/10 bg-white/95 p-5 shadow-neu-sm transition-all hover:-translate-y-0.5 hover:border-brand-ink/20 hover:shadow-card-hover">
      <div>
        <div className="mb-3 flex items-start justify-between gap-3">
          <h3 className="line-clamp-2 text-base font-bold leading-snug text-brand-ink transition-colors group-hover:text-brand-accent-hover">
            {template.title}
          </h3>
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              template.is_public
                ? 'border-brand-orange/25 bg-brand-orange/10 text-brand-accent-hover'
                : 'border-brand-ink/10 bg-brand-bg-soft text-brand-muted'
            }`}
          >
            {template.is_public ? (
              <>
                <Globe2 className="h-2.5 w-2.5" /> Public
              </>
            ) : (
              <>
                <Lock className="h-2.5 w-2.5" /> Private
              </>
            )}
          </span>
        </div>

        <div className="mb-6 space-y-2 text-xs font-medium text-brand-muted">
          {template.location && (
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-light" />
              <span className="truncate">{template.location}</span>
            </div>
          )}
          {template.days && (
            <div className="flex items-center gap-2">
              <CalendarDays className="h-3.5 w-3.5 shrink-0 text-brand-light" />
              <span>
                {template.days} {template.days === 1 ? 'Day' : 'Days'} Itinerary
              </span>
            </div>
          )}
          {template.budget_range && (
            <div className="flex items-center gap-2">
              <Wallet className="h-3.5 w-3.5 shrink-0 text-brand-emerald" />
              <span className="font-semibold text-brand-emerald">{template.budget_range}</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <Star className="h-3.5 w-3.5 shrink-0 fill-brand-star text-brand-star" />
            <span>
              {template.rating_count
                ? `${Number(template.rating_average || 0).toFixed(1)} · ${template.rating_count} ${
                    template.rating_count === 1 ? 'review' : 'reviews'
                  }`
                : 'No reviews yet'}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-brand-ink/8 pt-4">
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-brand-light">
            {new Date(template.created_at).toLocaleDateString(undefined, {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </span>
          {onReviews && (
            <button
              type="button"
              onClick={() => onReviews(template)}
              className="text-left text-[11px] font-semibold text-brand-muted transition-colors hover:text-brand-orange"
            >
              Read & write reviews
            </button>
          )}
        </div>
        <Button
          variant="secondary"
          onClick={() => (onUse ? onUse(template) : undefined)}
          href={onUse ? undefined : `/ai-planner?destination=${encodeURIComponent(template.location || template.title)}`}
          className="gap-1 px-3 py-1.5 text-xs"
        >
          <span>Use Blueprint</span>
          <ArrowRight className="h-3 w-3" />
        </Button>
      </div>
    </article>
  );
}
