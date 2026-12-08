import { getExplorePlaceData, type ExplorePlaceData } from '@/lib/explore';
import {
  dedupePlacesByNormalizedName,
  getPlaceByNormalizedName,
  normalizePlaceName,
  persistPlaceWithDedupe,
  searchPlacesByQuery,
} from '@/lib/places-db';
import type { Place } from '@/types';
import {
  determineCategory,
  generatePlaceContent,
  generatePlaceWithAI,
  generatePlacesForCategory,
  transformGeneratedPlaceToDBFormat,
  type GeneratedPlaceData,
} from '../place-generation';
import { getCollaborativePlaceScores } from '../persistence';
import { isAIConfigured } from '../provider';
import { rankPlaces, type PlaceRankingContext } from '../ranking';
import type { AIToolResult, GeneratedPlace, PlaceGuide } from '../schemas';
import { enrichPlaceWithImages } from './places';
import { resolveSingleImage } from '@/lib/place-images';
import { safeToolError, toolResult, toolSuccess, withToolCache } from './types';

export async function getExploreData(
  placeNameOrSlug: string
): Promise<ExplorePlaceData | null> {
  try {
    return await withToolCache(
      'explore.data',
      placeNameOrSlug,
      async () => toolSuccess(await getExplorePlaceData(placeNameOrSlug), 'explore')
    ).then((result) => result.data);
  } catch {
    return null;
  }
}

export async function generateCategoryPlaces(
  category: string
): Promise<AIToolResult<GeneratedPlaceData[]>> {
  return withToolCache(
    'explore.category',
    category,
    async () => {
      try {
        return toolSuccess(await generatePlacesForCategory(category), 'ai');
      } catch (error) {
        return toolResult<GeneratedPlaceData[]>([], 'ai', {
          error: safeToolError(error, 'Place generation failed'),
        });
      }
    },
    3600
  );
}

export async function generateSearchedPlace(
  searchQuery: string,
  category?: string
): Promise<AIToolResult<GeneratedPlaceData | null>> {
  return withToolCache(
    'explore.search',
    { searchQuery, category },
    async () => {
      try {
        const place = await generatePlaceWithAI(searchQuery, category);
        if (!place) {
          return toolResult<GeneratedPlaceData | null>(null, 'ai', {
            error: 'Place generation unavailable',
          });
        }
        return toolSuccess(place, 'ai');
      } catch (error) {
        return toolResult<GeneratedPlaceData | null>(null, 'ai', {
          error: safeToolError(error, 'Place generation failed'),
        });
      }
    },
    3600
  );
}

export async function getOrCreateCategoryPlaces(
  category: string,
  rankingContext?: PlaceRankingContext
): Promise<AIToolResult<Place[]>> {
  return withToolCache(
    'explore.category.places',
    { category, rankingContext },
    async () => {
      try {
        if (!isAIConfigured()) {
          return toolResult<Place[]>([], 'ai', { error: 'AI provider not configured' });
        }

        const generated = await generateCategoryPlaces(category);
        if (generated.error || !generated.data.length) {
          return toolResult<Place[]>([], 'ai', {
            error: generated.error ?? 'No places generated',
          });
        }

        const records = dedupePlacesByNormalizedName(
          generated.data.map((place) => transformGeneratedPlaceToDBFormat(place))
        );
        const places: Place[] = [];

        for (const record of records) {
          const enriched = await enrichPlaceWithImages(record);
          const persisted = await persistPlaceWithDedupe(enriched);
          places.push(persisted.place);
        }

        const deduped = dedupePlacesByNormalizedName(places);
        const interactionScores = rankingContext?.userId
          ? await getCollaborativePlaceScores(
              rankingContext.userId,
              deduped.map((place) => place.name)
            )
          : {};
        const ranked = rankPlaces(deduped, {
          interactionScores,
          travelDate: rankingContext?.travelDate,
        });
        return toolSuccess(ranked, ranked.length ? 'database' : 'ai');
      } catch (error) {
        return toolResult<Place[]>([], 'ai', {
          error: safeToolError(error, 'Category place generation failed'),
        });
      }
    },
    3600
  );
}

export async function getOrCreateSearchedPlace(
  query: string,
  category?: string,
  rankingContext?: PlaceRankingContext
): Promise<AIToolResult<Place[]>> {
  const normalizedQuery = normalizePlaceName(query);

  return withToolCache(
    'explore.search.place',
    { query: normalizedQuery, category, rankingContext },
    async () => {
      try {
        const dbPlaces = dedupePlacesByNormalizedName(
          await searchPlacesByQuery(query, rankingContext)
        ).slice(0, 8);
        if (dbPlaces.length) {
          return toolSuccess(dbPlaces, 'database', true);
        }

        if (!isAIConfigured()) {
          return toolSuccess([], 'database', true);
        }

        const generated = await generateSearchedPlace(query, category);
        if (generated.error || !generated.data) {
          return toolResult<Place[]>([], 'ai', {
            error: generated.error ?? 'Place generation unavailable',
          });
        }

        const record = transformGeneratedPlaceToDBFormat(generated.data);
        const enriched = await enrichPlaceWithImages(record);
        const persisted = await persistPlaceWithDedupe(enriched);
        return toolSuccess([persisted.place], persisted.cached ? 'database' : 'ai', persisted.cached);
      } catch (error) {
        return toolResult<Place[]>([], 'ai', {
          error: safeToolError(error, 'Place search failed'),
        });
      }
    },
    1800
  );
}

function buildGeneratedPlaceFromGuide(
  placeName: string,
  guide: PlaceGuide
): GeneratedPlace {
  return {
    name: placeName,
    description: guide.introduction,
    category: determineCategory(placeName, guide.introduction),
    state: guide.state,
    best_time_to_visit: guide.best_time_to_visit,
    avg_budget: guide.estimated_budget,
    travel_duration: guide.ideal_trip_duration,
    hotels: guide.hotels,
    restaurants: guide.restaurants,
  };
}

export interface PlaceEditorialDetails {
  history: string;
  culture: string;
  topAttractions: Array<{
    name: string;
    description: string;
    image_placeholder: string;
  }>;
}

export async function getPlaceEditorialDetails(
  placeName: string
): Promise<PlaceEditorialDetails | null> {
  const normalizedName = normalizePlaceName(placeName);
  const cached = await withToolCache(
    'explore.place.editorial',
    normalizedName,
    async () => {
      if (!isAIConfigured()) {
        return toolSuccess<PlaceEditorialDetails | null>(null, 'ai');
      }

      const guide = await generatePlaceContent(placeName);
      if (!guide) {
        return toolSuccess<PlaceEditorialDetails | null>(null, 'ai');
      }

      const attractionsWithImages = await Promise.all(
        (guide.top_attractions || []).slice(0, 5).map(async (attraction) => {
          const realImg = await resolveSingleImage(`${attraction.name} ${placeName}`);
          return {
            name: attraction.name,
            description: attraction.description,
            image_placeholder: realImg || '',
          };
        })
      );

      return toolSuccess<PlaceEditorialDetails | null>(
        {
          history: guide.history,
          culture: guide.culture,
          topAttractions: attractionsWithImages,
        },
        'ai'
      );
    },
    86400
  );

  return cached.data;
}

export async function getOrCreatePlaceGuide(
  placeName: string
): Promise<AIToolResult<Place | null>> {
  const normalizedName = normalizePlaceName(placeName);

  return withToolCache(
    'explore.place.guide',
    normalizedName,
    async () => {
      try {
        const existing = await getPlaceByNormalizedName(placeName);
        if (existing) {
          return toolSuccess(existing, 'database', true);
        }

        if (!isAIConfigured()) {
          return toolResult<Place | null>(null, 'ai', { error: 'AI provider not configured' });
        }

        const guide = await generatePlaceContent(placeName);
        if (!guide) {
          return toolResult<Place | null>(null, 'ai', {
            error: 'Failed to generate place content from AI service',
          });
        }

        const record = transformGeneratedPlaceToDBFormat(
          buildGeneratedPlaceFromGuide(placeName, guide)
        );
        const enriched = await enrichPlaceWithImages(record);
        const persisted = await persistPlaceWithDedupe(enriched);
        return toolSuccess(
          persisted.place,
          persisted.cached ? 'database' : 'ai',
          persisted.cached
        );
      } catch (error) {
        return toolResult<Place | null>(null, 'ai', {
          error: safeToolError(error, 'Place guide generation failed'),
        });
      }
    },
    3600
  );
}
