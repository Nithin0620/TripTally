import { Suspense } from 'react';
import { Hotel, Sparkles, Utensils } from 'lucide-react';
import AttractionsSection from '@/components/explore/AttractionsSection';
import ContentSection from '@/components/explore/ContentSection';
import HotelCard from '@/components/explore/HotelCard';
import PlaceHero from '@/components/explore/PlaceHero';
import RelatedDestinations from '@/components/explore/RelatedDestinations';
import RestaurantCard from '@/components/explore/RestaurantCard';
import ReviewsSection from '@/components/ratings/ReviewsSection';
import TravelInfoSection from '@/components/explore/TravelInfoSection';
import Button from '@/components/ui/Button';
import ErrorState from '@/components/ui/ErrorState';
import Skeleton from '@/components/ui/Skeleton';
import { getSeasonScore } from '@/lib/ai/ranking';
import { getPlaceEditorialDetails } from '@/lib/ai/tools/explore';
import { getPlaceByName } from '@/lib/explore-db';
import { slugToPlaceName } from '@/services/explore.service';
import PlaceGenerationView from '@/components/explore/PlaceGenerationView';

interface PlaceDetailPageProps {
  params: {
    placename: string;
  };
}

function PlaceLoadingSkeleton() {
  return (
    <main className="min-h-screen bg-brand-bg">
      <div className="h-[520px] bg-brand-sand/55 animate-pulse" />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="space-y-12">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="grid items-center gap-8 md:grid-cols-2">
              <Skeleton className="h-72 w-full rounded-3xl" />
              <div className="space-y-4">
                <Skeleton className="h-10 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

function PlaceErrorState({ placeName }: { placeName: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-brand-bg px-4 py-24">
      <div className="w-full max-w-2xl">
        <ErrorState
          title="Unable to load destination"
          message={`We couldn't find or generate details for "${placeName}". Try searching for another destination or explore the map.`}
          actionLabel="Back to Explore"
          actionHref="/explore"
        />
        <div className="mt-4 text-center">
          <Button variant="secondary" href="/map" className="text-xs">
            View on Map
          </Button>
        </div>
      </div>
    </main>
  );
}

async function PlaceDetailContent({ placename }: { placename: string }) {
  const existingPlace = await getPlaceByName(placename);

  if (!existingPlace) {
    return <PlaceGenerationView placeName={slugToPlaceName(placename)} />;
  }

  const place = existingPlace;
  const seasonScore = place.season_scores ? getSeasonScore(place.season_scores) : null;
  const editorial = await getPlaceEditorialDetails(place.name);
  const isAiGenerated = place.source === 'ai';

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
            item.image_placeholder ||
            place.gallery_images[idx] ||
            place.hero_image,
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
        {isAiGenerated && (
          <div className="mb-6 flex items-center gap-2.5 rounded-2xl border border-brand-orange/25 bg-brand-orange/10 px-4 py-3 text-xs font-semibold text-brand-accent-hover">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>
              Generated with AI for your search and saved to the TripTally atlas. Details may vary — verify local timings before traveling.
            </span>
          </div>
        )}

        <section className="py-14 md:py-20 animate-fadeIn">
          <div className="max-w-3xl">
            <h2 className="mb-5 font-serif-display text-4xl text-brand-ink md:text-5xl">
              Discover the Magic
            </h2>
            <p className="text-base leading-relaxed text-brand-muted md:text-lg">
              {place.description}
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

        <AttractionsSection
          attractions={attractionsList}
          placeName={place.name}
        />

        <section className="py-16 md:py-20">
          <div className="mb-10 animate-fadeIn">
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
          <div className="mb-10 animate-fadeIn">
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
          seasonScore={seasonScore}
        />

        <section className="py-16 md:py-20">
          <ReviewsSection
            targetType="place"
            targetId={place.id}
            title={`Traveler Reviews for ${place.name}`}
          />
        </section>

        <section className="border-t border-brand-ink/10 py-16 md:py-24">
          <div className="mb-10 animate-fadeIn">
            <div className="mb-3 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-orange/10 text-brand-accent-hover">
                <Sparkles className="h-5 w-5" />
              </span>
              <h2 className="font-serif-display text-3xl text-brand-ink md:text-4xl">
                More Destinations to Explore
              </h2>
            </div>
            <p className="mb-4 text-base text-brand-muted">
              Discover other amazing places in the {place.category} category.
            </p>
            <div className="h-1 w-12 rounded-full bg-gradient-to-r from-brand-orange to-transparent" />
          </div>

          <RelatedDestinations placeName={place.name} category={place.category} />
        </section>

        <section className="animate-fadeIn border-t border-brand-ink/10 py-16 text-center md:py-24">
          <h2 className="mb-4 font-serif-display text-3xl text-brand-ink md:text-5xl">
            Plan Your Trip to {place.name}
          </h2>
          <p className="mx-auto mb-8 max-w-2xl text-base leading-relaxed text-brand-muted md:text-lg">
            Create a collaborative trip plan with friends, manage shared expenses, and make
            unforgettable memories together.
          </p>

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

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fadeIn {
          animation: fadeIn 0.6s ease-out forwards;
          opacity: 0;
        }

        .animate-fadeInUp {
          animation: fadeInUp 0.6s ease-out forwards;
          opacity: 0;
        }
      `}</style>
    </main>
  );
}

export default function PlaceDetailPage({ params }: PlaceDetailPageProps) {
  return (
    <Suspense fallback={<PlaceLoadingSkeleton />}>
      <PlaceDetailContent placename={params.placename} />
    </Suspense>
  );
}
