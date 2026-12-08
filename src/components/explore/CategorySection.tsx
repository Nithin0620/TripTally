'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Place } from '@/types';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import PlaceCard from './PlaceCard';

interface CategorySectionProps {
  category: string;
  places: Place[];
  hasMore?: boolean;
  onLoadMore?: (
    category: string,
    offset: number
  ) => Promise<{ places: Place[]; hasMore: boolean }>;
}

const categoryIcons: Record<string, string> = {
  Beaches: 'Coastal escapes',
  Mountains: 'High-altitude adventures',
  Cities: 'Urban explorations',
  Spiritual: 'Sacred journeys',
  Luxury: 'Premium stays',
};

export default function CategorySection({
  category,
  places,
  hasMore: initialHasMore = false,
  onLoadMore,
}: CategorySectionProps) {
  const [displayedPlaces, setDisplayedPlaces] = useState(places);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    setDisplayedPlaces(places);
    setHasMore(initialHasMore);
  }, [places, initialHasMore]);

  const handleLoadMore = async () => {
    if (!onLoadMore) return;

    setIsLoading(true);
    setLoadError('');

    try {
      const result = await onLoadMore(category, displayedPlaces.length);
      const newPlaces = result?.places || [];

      if (newPlaces.length > 0) {
        setDisplayedPlaces((previous) => {
          const existingIds = new Set(previous.map((p) => p.id));
          const uniqueNew = newPlaces.filter((p) => !existingIds.has(p.id));
          return [...previous, ...uniqueNew];
        });
      }

      setHasMore(result?.hasMore ?? false);
    } catch (error) {
      console.error('Failed to load more places:', error);
      setLoadError('We could not load more places right now.');
      setHasMore(false);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="py-1 md:py-2">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        viewport={{ once: true }}
        className="mb-8"
      >
        <h2 className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-serif-display text-3xl text-brand-ink md:text-4xl">
          {category}
          <span className="font-sans text-xs font-semibold uppercase tracking-wider text-brand-light">
            {categoryIcons[category] || 'Curated destinations'}
          </span>
        </h2>
        <div className="h-1 w-12 rounded-full bg-gradient-to-r from-brand-orange to-transparent" />
      </motion.div>

      {displayedPlaces.length === 0 ? (
        <EmptyState
          title={`No ${category.toLowerCase()} destinations yet`}
          description="We are curating more places for this collection. Try another category or search the atlas."
          actionLabel="Search destinations"
          actionHref="/explore"
        />
      ) : (
        <motion.div
          className="mb-8 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={{
            visible: { transition: { staggerChildren: 0.1 } },
            hidden: {},
          }}
        >
          <AnimatePresence mode="popLayout">
            {displayedPlaces.map((place) => (
              <motion.div
                key={place.id}
                variants={{
                  hidden: { opacity: 0, y: 20 },
                  visible: { opacity: 1, y: 0 },
                }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                layout
              >
                <PlaceCard place={place} isAI={place.id.startsWith('ai-')} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {loadError && (
        <div
          role="alert"
          className="mx-auto mb-4 flex max-w-md items-start justify-center gap-2 rounded-xl border border-rose-200/80 bg-rose-50/70 px-3.5 py-2.5 text-center text-xs font-medium text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {hasMore && onLoadMore && (
        <div className="flex justify-center">
          <Button
            variant="secondary"
            onClick={handleLoadMore}
            disabled={isLoading}
            className="gap-2 rounded-full px-7 py-3 text-sm"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading...</span>
              </>
            ) : (
              <>
                <span>See more {category}</span>
                <span aria-hidden="true">→</span>
              </>
            )}
          </Button>
        </div>
      )}
    </section>
  );
}
