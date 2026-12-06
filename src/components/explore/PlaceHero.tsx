'use client';

import { motion } from 'framer-motion';
import { Camera, ChevronDown, MapPin } from 'lucide-react';
import { useUnsplashImage } from '@/hooks/useUnsplashImage';
import Skeleton from '@/components/ui/Skeleton';

interface PlaceHeroProps {
  name: string;
  state: string;
  category: string;
  heroImage: string;
  description: string;
}

export default function PlaceHero({
  name,
  state,
  category,
  heroImage,
  description,
}: PlaceHeroProps) {
  const { image, loading } = useUnsplashImage(name, heroImage);

  return (
    <section className="relative h-[85vh] min-h-[560px] w-full overflow-hidden">
      <motion.div
        className="absolute inset-0"
        initial={{ scale: 1.08 }}
        whileInView={{ scale: 1 }}
        transition={{ duration: 1, ease: 'easeOut' }}
        viewport={{ once: true }}
      >
        {loading ? (
          <Skeleton className="h-full w-full rounded-none bg-brand-ink/40" />
        ) : (
          <img
            src={image?.url || heroImage}
            alt={image?.alt || name}
            className="h-full w-full object-cover"
          />
        )}
      </motion.div>

      <div className="absolute inset-0 bg-gradient-to-t from-brand-ink/85 via-brand-ink/40 to-brand-ink/10" />
      <div className="absolute inset-0 bg-gradient-to-r from-brand-ink/60 via-transparent to-transparent" />

      <div className="absolute inset-0 flex flex-col justify-end">
        <motion.div
          className="mx-auto w-full max-w-7xl px-4 pb-14 sm:px-6 md:pb-20 lg:px-8 lg:pb-24"
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          viewport={{ once: true }}
        >
          <motion.div
            className="mb-4 inline-flex items-center rounded-full border border-brand-star/50 bg-brand-star/20 px-4 py-2 backdrop-blur-sm"
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            viewport={{ once: true }}
          >
            <span className="text-sm font-semibold text-brand-star">{category}</span>
          </motion.div>

          <motion.h1
            className="mb-4 font-serif-display text-4xl leading-[1.05] text-white sm:text-5xl md:text-6xl lg:text-7xl"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            viewport={{ once: true }}
          >
            {name}
          </motion.h1>

          <motion.div
            className="flex flex-col gap-3"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            viewport={{ once: true }}
          >
            <div className="flex items-center gap-2 text-brand-bg-soft/90">
              <MapPin className="h-4 w-4 text-brand-star" />
              <span className="text-sm font-medium md:text-base">{state}, India</span>
            </div>

            <p className="max-w-2xl text-sm leading-relaxed text-brand-bg-soft/85 line-clamp-3 md:text-base">
              {description}
            </p>
          </motion.div>
        </motion.div>
      </div>

      {image && image.photographer !== 'Unknown' && (
        <div className="absolute bottom-4 right-4 z-10">
          <a
            href={image.photographerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-ink/25 px-3 py-1.5 text-xs text-white/70 backdrop-blur-sm transition-colors hover:text-white"
          >
            <Camera className="h-3 w-3" />
            {image.photographer}
          </a>
        </div>
      )}

      <motion.div
        className="absolute bottom-5 left-1/2 hidden -translate-x-1/2 sm:block"
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <div className="flex flex-col items-center gap-1.5 text-white/50">
          <span className="text-[11px] font-medium uppercase tracking-wider">Scroll to explore</span>
          <ChevronDown className="h-5 w-5" />
        </div>
      </motion.div>
    </section>
  );
}
