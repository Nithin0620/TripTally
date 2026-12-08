import {
  NewPlace,
  normalizePlaceName,
  searchPlacesByQuery,
  type PlaceRankingContext,
} from '@/lib/places-db';
import { resolvePlaceImages, resolveSingleImage } from '@/lib/place-images';
import { Place } from '@/types';
import { extractedPlaceSchema, type AIToolResult, type ExtractedPlace } from '../schemas';
import { safeToolError, toolFailure, toolSuccess, withToolCache } from './types';

export { normalizePlaceName } from '@/lib/places-db';

export type WebPlaceFetcher = (query: string, limit: number) => Promise<ExtractedPlace[]>;

export interface FindPlacesOptions {
  limit?: number;
  webFallback?: boolean;
  fetchWebPlaces?: WebPlaceFetcher;
  rankingContext?: PlaceRankingContext;
}

const FALLBACK_PLACE_IMAGES = [
  'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&q=80',
  'https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=600&q=80',
  'https://images.unsplash.com/photo-1502632928485-d3a5aefccf4f?w=600&q=80',
  'https://images.unsplash.com/photo-1571508601155-1e6dff1e5744?w=400&q=80',
  'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=400&q=80',
  'https://images.unsplash.com/photo-1507238691854-56c1cbbb4b39?w=400&q=80',
  'https://images.unsplash.com/photo-1498855926480-d98e83099315?w=400&q=80',
  'https://images.unsplash.com/photo-1504674900150-2b5e1c6b0c0e?w=400&q=80',
  'https://images.unsplash.com/photo-1550632066-e89685900b29?w=400&q=80',
];

function imageAt(images: string[], index: number): string {
  if (images.length) {
    return images[index % images.length] ?? '';
  }
  return FALLBACK_PLACE_IMAGES[index % FALLBACK_PLACE_IMAGES.length] ?? '';
}

export async function enrichPlaceWithImages(place: NewPlace): Promise<NewPlace> {
  const resolved = await resolvePlaceImages(place.name, 8);
  const images = resolved.images.filter(Boolean);

  const [hotelImages, restaurantImages] = await Promise.all([
    Promise.all(
      place.hotels.map(async (hotel, index) => {
        if (hotel.image) return hotel.image;
        const found = await resolveSingleImage(`${hotel.name} ${place.name} hotel`);
        return found || imageAt(images, index + 2);
      })
    ),
    Promise.all(
      place.restaurants.map(async (restaurant, index) => {
        if (restaurant.image) return restaurant.image;
        const found = await resolveSingleImage(`${restaurant.name} ${place.name} restaurant`);
        return found || imageAt(images, index + 4);
      })
    ),
  ]);

  return {
    ...place,
    hero_image: imageAt(images, 0),
    gallery_images: Array.from({ length: 5 }, (_, index) => imageAt(images, index + 1)),
    hotels: place.hotels.map((hotel, index) => ({
      ...hotel,
      image: hotelImages[index] || imageAt(images, index + 2),
    })),
    restaurants: place.restaurants.map((restaurant, index) => ({
      ...restaurant,
      image: restaurantImages[index] || imageAt(images, index + 4),
    })),
  };
}

export function dedupeExtractedPlaces(places: ExtractedPlace[]): ExtractedPlace[] {
  const seen = new Set<string>();
  return places.filter((place) => {
    const key = normalizePlaceName(place.name);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function fromDbPlace(place: Place): ExtractedPlace {
  const parsed = extractedPlaceSchema.safeParse({
    name: place.name,
    area: place.state || '',
    duration_minutes: 120,
    description: place.description || '',
  });
  return parsed.success
    ? parsed.data
    : {
        name: place.name,
        area: place.state || '',
        duration_minutes: 120,
        description: place.description || '',
      };
}

export async function fetchWikipediaPlaces(query: string, limit: number): Promise<ExtractedPlace[]> {
  const url = new URL('https://en.wikipedia.org/w/api.php');
  url.searchParams.set('action', 'query');
  url.searchParams.set('generator', 'search');
  url.searchParams.set('gsrsearch', query);
  url.searchParams.set('gsrlimit', String(limit));
  url.searchParams.set('prop', 'extracts|pageimages');
  url.searchParams.set('exintro', '1');
  url.searchParams.set('explaintext', '1');
  url.searchParams.set('pithumbsize', '600');
  url.searchParams.set('format', 'json');
  url.searchParams.set('origin', '*');

  const response = await fetch(url, {
    headers: { 'User-Agent': 'TripTally/1.0 (AI itinerary planner)' },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return [];

  const payload = (await response.json()) as {
    query?: {
      pages?: Record<
        string,
        { title?: string; extract?: string; thumbnail?: { source?: string } }
      >;
    };
  };

  return Object.values(payload.query?.pages ?? {})
    .map((page) =>
      extractedPlaceSchema.parse({
        name: page.title || '',
        area: '',
        duration_minutes: 120,
        description: (page.extract || '').slice(0, 300),
      })
    )
    .filter((place) => place.name.length > 0);
}

export async function findPlaces(
  query: string,
  options: FindPlacesOptions = {}
): Promise<AIToolResult<ExtractedPlace[]>> {
  const limit = Math.max(1, Math.min(options.limit ?? 8, 30));
  const webFallback = options.webFallback ?? true;

  return withToolCache(
    'places',
    { query, limit, webFallback, rankingContext: options.rankingContext },
    async () => {
      let dbPlaces: ExtractedPlace[] = [];
      try {
        dbPlaces = dedupeExtractedPlaces(
          (await searchPlacesByQuery(query, options.rankingContext)).map(fromDbPlace)
        ).slice(0, limit);
      } catch {
        dbPlaces = [];
      }

      if (dbPlaces.length) {
        return toolSuccess(dbPlaces, 'database');
      }

      if (!webFallback) {
        return toolSuccess([], 'database');
      }

      try {
        const fetcher = options.fetchWebPlaces ?? fetchWikipediaPlaces;
        const webPlaces = dedupeExtractedPlaces(await fetcher(query, limit)).slice(0, limit);
        return toolSuccess(webPlaces, 'web');
      } catch (error) {
        return toolFailure<ExtractedPlace[]>(
          safeToolError(error, 'Place lookup failed'),
          'places'
        );
      }
    },
    1800
  );
}
