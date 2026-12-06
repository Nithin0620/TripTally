'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, MapPin } from 'lucide-react';
import Button from '@/components/ui/Button';
import ErrorState from '@/components/ui/ErrorState';
import LoadingState from '@/components/ui/LoadingState';

interface PlaceDetailPageProps {
  params: {
    placename: string;
  };
}

interface FamousPlace {
  name: string;
  description: string;
  coordinates: [number, number];
}

export default function PlaceDetailPage({ params }: PlaceDetailPageProps) {
  const [place, setPlace] = useState<FamousPlace | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const loadPlace = async () => {
      try {
        const response = await fetch('/api/explore/famous-places', { cache: 'no-store' });
        if (!response.ok) {
          setError(true);
          return;
        }

        const data = await response.json();
        const places = (data.places || []) as FamousPlace[];

        const slug = decodeURIComponent(params.placename);
        const foundPlace = places.find((candidate) => {
          const placeSlug = candidate.name
            .toLowerCase()
            .replace(/[^a-z0-9\s-]/g, '')
            .replace(/\s+/g, '-');
          return placeSlug === slug;
        });

        if (foundPlace) {
          setPlace(foundPlace);
        } else {
          setError(true);
        }
      } catch (loadError) {
        console.error('Error loading place:', loadError);
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    void loadPlace();
  }, [params.placename]);

  if (loading) {
    return (
      <main className="min-h-screen bg-brand-bg px-4 pb-10 pt-24 sm:px-6 lg:px-8">
        <LoadingState text="Loading place details..." className="mx-auto max-w-4xl" />
      </main>
    );
  }

  if (error || !place) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-brand-bg px-4 py-24">
        <div className="w-full max-w-2xl">
          <ErrorState
            title="Place not found"
            message="The destination you're looking for doesn't exist or may have moved."
            actionLabel="Explore all destinations"
            actionHref="/explore"
          />
          <div className="mt-4 text-center">
            <Button variant="secondary" href="/map" className="text-xs">
              Back to Map
            </Button>
          </div>
        </div>
      </main>
    );
  }

  const [longitude, latitude] = place.coordinates;

  return (
    <main className="min-h-screen bg-brand-bg px-4 pb-16 pt-24 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="mb-8"
        >
          <Link
            href="/map"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-muted transition-colors hover:text-brand-ink"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Map
          </Link>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-12"
        >
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-brand-orange/25 bg-brand-orange/10 px-3.5 py-1 text-xs font-bold text-brand-accent-hover">
            <MapPin className="h-3.5 w-3.5" />
            <span>Destination Guide</span>
          </div>
          <h1 className="mb-4 font-serif-display text-4xl text-brand-ink sm:text-5xl md:text-6xl">
            {place.name}
          </h1>
          <p className="text-lg leading-relaxed text-brand-muted">{place.description}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mb-12 grid gap-6 md:grid-cols-2"
        >
          <div className="rounded-2xl border border-brand-ink/10 bg-white/90 p-6 shadow-neu backdrop-blur-md">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-brand-muted">
              Location Coordinates
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-medium text-brand-light">Latitude</p>
                <p className="mt-1 text-lg font-semibold text-brand-ink">
                  {latitude.toFixed(4)}°N
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-brand-light">Longitude</p>
                <p className="mt-1 text-lg font-semibold text-brand-ink">
                  {longitude.toFixed(4)}°E
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-brand-ink/10 bg-white/90 p-6 shadow-neu backdrop-blur-md">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-brand-muted">
              Quick Info
            </h2>
            <div className="space-y-3">
              <div>
                <p className="text-xs font-medium text-brand-light">Destination</p>
                <p className="text-base font-semibold text-brand-ink">{place.name}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-brand-light">Type</p>
                <p className="text-base text-brand-ink">Tourist Destination</p>
              </div>
              <div>
                <p className="text-xs font-medium text-brand-light">Region</p>
                <p className="text-base text-brand-ink">India</p>
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="mb-12 rounded-2xl border border-brand-ink/10 bg-white/90 p-6 shadow-neu backdrop-blur-md sm:p-8"
        >
          <h2 className="mb-4 font-serif-display text-2xl text-brand-ink">View on Map</h2>
          <div className="flex h-64 items-center justify-center rounded-2xl bg-brand-bg-mid/70 text-center">
            <p className="max-w-sm px-4 text-sm text-brand-muted">
              <Link
                href="/map"
                className="font-semibold text-brand-accent-hover underline-offset-2 hover:underline"
              >
                Open the full map
              </Link>{' '}
              to explore this location and nearby destinations.
            </p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.6 }}
          className="text-center"
        >
          <h2 className="mb-6 font-serif-display text-3xl text-brand-ink">
            Explore More Destinations
          </h2>
          <div className="flex flex-wrap justify-center gap-4">
            <Button variant="primary" href="/map" className="px-8 py-4 text-base">
              Back to Map
            </Button>
            <Button variant="secondary" href="/explore" className="px-8 py-4 text-base">
              Explore More
            </Button>
          </div>
        </motion.div>
      </div>
    </main>
  );
}
