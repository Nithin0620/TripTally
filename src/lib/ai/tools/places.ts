import { searchPlacesByQuery } from '@/lib/places-db';
import { Place } from '@/types';
import { extractedPlaceSchema, type AIToolResult, type ExtractedPlace } from '../schemas';
import { safeToolError, toolFailure, toolSuccess, withToolCache } from './types';

export type WebPlaceFetcher = (query: string, limit: number) => Promise<ExtractedPlace[]>;

export interface FindPlacesOptions {
  limit?: number;
  webFallback?: boolean;
  fetchWebPlaces?: WebPlaceFetcher;
}

export function normalizePlaceName(name: string): string {
  return name
    .normalize('NFKD')
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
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
    { query, limit, webFallback },
    async () => {
      let dbPlaces: ExtractedPlace[] = [];
      try {
        dbPlaces = dedupeExtractedPlaces(
          (await searchPlacesByQuery(query)).map(fromDbPlace)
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
