'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Hotel, Loader2, Sparkles, Utensils } from 'lucide-react';
import AttractionsSection from '@/components/explore/AttractionsSection';
import ContentSection from '@/components/explore/ContentSection';
import HotelCard from '@/components/explore/HotelCard';
import PlaceHero from '@/components/explore/PlaceHero';
import RelatedDestinations from '@/components/explore/RelatedDestinations';
import RestaurantCard from '@/components/explore/RestaurantCard';
import TravelInfoSection from '@/components/explore/TravelInfoSection';
import TypewriterText from '@/components/explore/TypewriterText';
import ReviewsSection from '@/components/ratings/ReviewsSection';
import Button from '@/components/ui/Button';
import ErrorState from '@/components/ui/ErrorState';
import Skeleton from '@/components/ui/Skeleton';
import type { Place } from '@/types';

interface PlaceEditorialDetails {
  history: string;
  culture: string;
  topAttractions: Array<{
    name: string;
    description: string;
    image_placeholder: string;
  }>;
}

interface PlaceGenerationViewProps {
  placeName: string;
}

const GENERATION_STEPS = [
  'Researching destination overview, history & culture...',
  'Curating top attractions, hotels & local restaurants...',
  'Fetching real destination photography & coordinates...',
];

export default function PlaceGenerationView({ placeName }: PlaceGenerationViewProps) {
  const [status, setStatus] = useState<'generating' | 'ready' | 'error'>('generating');
  const [stepIndex, setStepIndex] = useState(0);
  const [place, setPlace] = useState<Place | null>(null);
  const [editorial, setEditorial] = useState<PlaceEditorialDetails | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (status !== 'generating') return;
    const timer = setInterval(() => {
      setStepIndex((prev) => (prev < GENERATION_STEPS.length - 1 ? prev + 1 : prev));
    }, 1800);
    return () => clearInterval(timer);
  }, [status]);

  useEffect(() => {
    let cancelled = false;

    const generate = async () => {
      setStatus('generating');
      setErrorMessage('');

      try {
        const response = await fetch('/api/explore/generate-place', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ placeName }),
        });

        const data = (await response.json()) as {
          success?: boolean;
          place?: Place | null;
          editorial?: PlaceEditorialDetails | null;
          error?: string;
        };

        if (!response.ok || !data.success || !data.place) {
          throw new Error(data.error || `Could not generate guide for ${placeName}`);
        }

        if (!cancelled) {
          setPlace(data.place);
          setEditorial(data.editorial ?? null);
          setStatus('ready');
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(
            err instanceof Error ? err.message : `Unable to generate details for ${placeName}`
          );
          setStatus('error');
        }
      }
    };

    void generate();

    return () => {
      cancelled = true;
    };
  }, [placeName]);

  if (status === 'error') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-brand-bg px-4 py-24">
        <div className="w-full max-w-2xl">
          <ErrorState
            title="Unable to generate destination"
            message={errorMessage}
            actionLabel="Back to Explore"
            actionHref="/explore"
          />
        </div>
      </main>
    );
  }

  if (status === 'generating' || !place) {
    return (
      <main className="min-h-screen bg-brand-bg pb-20 pt-28">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-brand-orange/25 bg-white/95 p-8 shadow-card-hover backdrop-blur-md sm:p-10">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-brand-orange/10 px-3.5 py-1.5 text-xs font-bold text-brand-accent-hover">
              <Sparkles className="h-4 w-4 animate-pulse" />
              <span>AI Travel Guide Generator</span>
            </div>

            <h1 className="font-serif-display text-3xl text-brand-ink sm:text-5xl">
              {placeName}
            </h1>
            <p className="mt-2 text-sm font-medium text-brand-muted">
              This destination isn&apos;t in our atlas yet — AI is generating live travel
              information and fetching real photos for you now.
            </p>

            <div className="mt-6 space-y-3 rounded-2xl border border-brand-ink/10 bg-brand-bg-soft/70 p-4">
              {GENERATION_STEPS.map((label, idx) => {
                const isDone = idx < stepIndex;
                const isActive = idx === stepIndex;
                return (
                  <div
                    key={label}
                    className={`flex items-center gap-3 text-xs font-semibold transition-opacity ${
                      idx <= stepIndex ? 'opacity-100' : 'opacity-45'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-emerald" />
                    ) : isActive ? (
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-brand-orange" />
                    ) : (
                      <span className="h-4 w-4 shrink-0 rounded-full border border-brand-ink/20" />
                    )}
                    <span className={isActive ? 'text-brand-ink' : 'text-brand-muted'}>
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 space-y-4">
              <Skeleton className="h-6 w-1/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <div className="grid gap-4 pt-2 sm:grid-cols-3">
                <Skeleton className="h-32 rounded-2xl" />
                <Skeleton className="h-32 rounded-2xl" />
                <Skeleton className="h-32 rounded-2xl" />
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const historyContent =
    editorial?.history ||
    `${place.name} carries a distinctive regional legacy shaped by its architecture, historic neighborhoods, and local heritage.`;
  const cultureContent =
    editorial?.culture ||
    `Daily life in ${place.name} blends regional traditions, seasonal festivals, and local culinary craft.`;
  const attractionsList =
    editorial?.topAttractions?.length
      ? editorial.topAttractions.map((item, idx) => ({
          ...item,
          image_placeholder:
            item.image_placeholder || place.gallery_images[idx] || place.hero_image,
        }))
      : place.gallery_images.slice(0, 5).map((img, idx) => ({
          name: `${place.name} Highlight ${idx + 1}`,
          description: `Notable landmark and scenic spot in ${place.name}.`,
          image_placeholder: img,
        }));

  return (
    <main className="min-h-screen bg-brand-bg text-brand-ink">
      <PlaceHero
        name={place.name}
        state={place.state}
        category={place.category}
        heroImage={place.hero_image}
        description={place.description}
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center gap-2.5 rounded-2xl border border-brand-orange/25 bg-brand-orange/10 px-4 py-3 text-xs font-semibold text-brand-accent-hover">
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>
            Generated live with AI for your search and saved to the TripTally atlas for instant
            future visits.
          </span>
        </div>

        <section className="py-10 md:py-16">
          <div className="max-w-3xl">
            <h2 className="mb-5 font-serif-display text-4xl text-brand-ink md:text-5xl">
              Discover the Magic
            </h2>
            <p className="text-base leading-relaxed text-brand-muted md:text-lg">
              <TypewriterText text={place.description} speedMs={14} chunkSize={5} />
            </p>
          </div>
        </section>

        <div className="space-y-10">
          <ContentSection
            title="History & Heritage"
            content={historyContent}
            imageUrl={place.gallery_images[0] || place.hero_image}
            imagePosition="left"
            index={0}
          />

          <ContentSection
            title="Culture & Traditions"
            content={cultureContent}
            imageUrl={place.gallery_images[1] || place.gallery_images[0] || place.hero_image}
            imagePosition="right"
            index={1}
          />

          <ContentSection
            title="Unique Experiences"
            content={`Explore ${place.name} at its best during ${place.best_time_to_visit || 'the ideal travel season'} with an average budget of ${place.avg_budget || 'flexible local rates'} over ${place.travel_duration || '2–4 days'}.`}
            imageUrl={place.gallery_images[2] || place.gallery_images[0] || place.hero_image}
            imagePosition="left"
            index={2}
          />
        </div>

        <AttractionsSection attractions={attractionsList} placeName={place.name} />

        <section className="py-16 md:py-20">
          <div className="mb-10">
            <div className="mb-3 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-orange/10 text-brand-accent-hover">
                <Hotel className="h-5 w-5" />
              </span>
              <h2 className="font-serif-display text-3xl text-brand-ink md:text-4xl">
                Best Hotels to Stay
              </h2>
            </div>
            <div className="h-1 w-12 rounded-full bg-gradient-to-r from-brand-orange to-transparent" />
          </div>
          <div className="space-y-10">
            {place.hotels.map((hotel, idx) => (
              <HotelCard key={idx} hotel={hotel} index={idx} />
            ))}
          </div>
        </section>

        <section className="py-16 md:py-20">
          <div className="mb-10">
            <div className="mb-3 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-orange/10 text-brand-accent-hover">
                <Utensils className="h-5 w-5" />
              </span>
              <h2 className="font-serif-display text-3xl text-brand-ink md:text-4xl">
                Best Restaurants
              </h2>
            </div>
            <div className="h-1 w-12 rounded-full bg-gradient-to-r from-brand-orange to-transparent" />
          </div>
          <div className="space-y-10">
            {place.restaurants.map((restaurant, idx) => (
              <RestaurantCard key={idx} restaurant={restaurant} index={idx} />
            ))}
          </div>
        </section>

        <TravelInfoSection
          budget={place.avg_budget}
          duration={place.travel_duration}
          bestTime={place.best_time_to_visit}
          sustainabilityScore={place.sustainability_score}
        />

        <section className="py-16 md:py-20">
          <ReviewsSection
            targetType="place"
            targetId={place.id}
            title={`Traveler Reviews for ${place.name}`}
          />
        </section>

        <section className="border-t border-brand-ink/10 py-16 md:py-24">
          <RelatedDestinations placeName={place.name} category={place.category} />
        </section>

        <section className="border-t border-brand-ink/10 py-16 text-center md:py-24">
          <h2 className="mb-4 font-serif-display text-3xl text-brand-ink md:text-5xl">
            Plan Your Trip to {place.name}
          </h2>
          <div className="flex flex-col justify-center gap-4 sm:flex-row">
            <Button variant="primary" href="/dashboard" className="px-8 py-4 text-base">
              Create Trip
            </Button>
            <Button variant="secondary" href="/explore" className="px-8 py-4 text-base">
              Explore More
            </Button>
          </div>
        </section>
      </div>
    </main>
  );
}
