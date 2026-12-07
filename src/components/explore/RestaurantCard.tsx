'use client';

import { motion } from 'framer-motion';
import { Check, ChefHat } from 'lucide-react';
import { Restaurant } from '@/types';
import { useUnsplashImage } from '@/hooks/useUnsplashImage';
import Skeleton from '@/components/ui/Skeleton';

interface RestaurantCardProps {
  restaurant: Restaurant;
  index?: number;
}

const highlights = ['Authentic flavors', 'Chef recommendations', 'Local specialties'];

export default function RestaurantCard({ restaurant, index = 0 }: RestaurantCardProps) {
  const isEven = index % 2 === 0;
  const { image, loading } = useUnsplashImage(
    `${restaurant.name} restaurant food`,
    restaurant.image
  );

  return (
    <motion.article
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: index * 0.1 }}
      viewport={{ once: true }}
      className="mb-10"
    >
      <div
        className={`flex flex-col ${
          isEven ? 'md:flex-row' : 'md:flex-row-reverse'
        } items-center gap-8`}
      >
        <motion.div
          className="w-full md:w-1/2"
          whileHover={{ scale: 1.01 }}
          transition={{ duration: 0.3 }}
        >
          {loading ? (
            <Skeleton className="h-72 w-full rounded-3xl sm:h-80" />
          ) : (
            <img
              src={image?.url || restaurant.image}
              alt={image?.alt || restaurant.name}
              className="h-72 w-full rounded-3xl object-cover shadow-neu-lg sm:h-80"
              loading="lazy"
            />
          )}
        </motion.div>

        <div className="w-full md:w-1/2">
          <motion.div
            initial={{ opacity: 0, x: isEven ? 40 : -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: (index + 1) * 0.1 }}
            viewport={{ once: true }}
          >
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand-orange/25 bg-brand-orange/10 px-4 py-2">
              <ChefHat className="h-4 w-4 text-brand-accent-hover" />
              <span className="text-sm font-semibold text-brand-accent-hover">
                {restaurant.cuisine}
              </span>
            </div>

            <h3 className="mb-4 font-serif-display text-3xl text-brand-ink md:text-4xl">
              {restaurant.name}
            </h3>

            <p className="mb-6 text-base leading-relaxed text-brand-muted">
              {restaurant.description}
            </p>

            <ul className="mb-6 space-y-2.5">
              {highlights.map((highlight) => (
                <li key={highlight} className="flex items-center gap-2 text-sm text-brand-muted">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-orange/10 text-brand-accent-hover">
                    <Check className="h-3 w-3" />
                  </span>
                  {highlight}
                </li>
              ))}
            </ul>

            <a
              href={`https://www.google.com/search?q=${encodeURIComponent(
                restaurant.name + ' reservation'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-2 rounded-xl bg-brand-ink px-7 py-3 text-sm font-semibold text-white shadow-neu-sm transition-all duration-300 hover:bg-brand-ink/90 hover:shadow-neu"
            >
              Reserve Table
              <span className="transition-transform group-hover:translate-x-1" aria-hidden="true">
                →
              </span>
            </a>
          </motion.div>
        </div>
      </div>
    </motion.article>
  );
}
