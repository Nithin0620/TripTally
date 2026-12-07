'use client';

import { motion } from 'framer-motion';
import MapBoxMap from '@/components/MapBoxMap';

export default function MapPage() {
  return (
    <main className="min-h-screen bg-brand-bg px-4 pb-5 pt-24 sm:px-6 lg:px-8">
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="mx-auto w-full max-w-7xl"
        aria-label="Interactive destination map"
      >
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-serif-display text-2xl text-brand-ink sm:text-3xl">
              Explore on the Map
            </h1>
            <p className="text-sm text-brand-muted">
              Hover a pin to preview a destination, then open its full guide.
            </p>
          </div>
        </div>

        <div className="h-[calc(100dvh-11rem)] min-h-[520px] w-full">
          <MapBoxMap />
        </div>
      </motion.section>
    </main>
  );
}
