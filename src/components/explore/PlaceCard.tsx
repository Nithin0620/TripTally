'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { ArrowRight, Leaf, MapPin, Sparkles } from 'lucide-react';
import { Place } from '@/types';
import { useUnsplashImage } from '@/hooks/useUnsplashImage';
import Skeleton from '@/components/ui/Skeleton';

interface PlaceCardProps {
  place: Place;
  isAI?: boolean;
}

export default function PlaceCard({ place, isAI = false }: PlaceCardProps) {
  const slug = place.name.toLowerCase().replace(/\s+/g, '-');
  const { image, loading } = useUnsplashImage(place.name, place.hero_image);

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      className="group flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-brand-ink/10 bg-white/95 shadow-neu-sm transition-all hover:border-brand-ink/20 hover:shadow-card-hover"
    >
      <Link href={`/explore/${slug}`} className="block h-full">
        <div className="relative h-48 overflow-hidden bg-brand-bg-mid">
          {loading ? (
            <Skeleton className="h-full w-full rounded-none" />
          ) : (
            <img
              src={image?.url || place.hero_image}
              alt={image?.alt || place.name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
            />
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-brand-ink/85 via-brand-ink/20 to-transparent" />

          {place.sustainability_score != null && (
            <div className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-brand-emerald/95 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-neu-sm backdrop-blur-md">
              <Leaf className="h-3 w-3" />
              <span>Eco {Math.round(place.sustainability_score)}</span>
            </div>
          )}

          {isAI && (
            <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-brand-star/95 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-brand-ink shadow-neu-sm backdrop-blur-md">
              <Sparkles className="h-3 w-3" />
              <span>AI Generated</span>
            </div>
          )}

          <div className="absolute inset-x-3 bottom-3 text-white">
            <h3 className="text-lg font-black leading-snug drop-shadow-sm transition-colors group-hover:text-brand-bg-soft">
              {place.name}
            </h3>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-brand-bg-soft/85">
              <MapPin className="h-3 w-3 text-brand-star" />
              <span>{place.state || place.category}</span>
            </p>
          </div>
        </div>

        <div className="p-4">
          <p className="mb-4 line-clamp-2 text-xs leading-relaxed text-brand-muted">
            {place.description}
          </p>

          <div className="flex items-center justify-between border-t border-brand-ink/8 pt-3 text-xs font-bold text-brand-accent-hover transition-colors group-hover:text-brand-ink">
            <span>Explore Travel Guide</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
