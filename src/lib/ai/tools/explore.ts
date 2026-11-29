import { getExplorePlaceData, type ExplorePlaceData } from '@/lib/explore';
import {
  generatePlaceWithAI,
  generatePlacesForCategory,
  type GeneratedPlaceData,
} from '../place-generation';
import type { AIToolResult } from '../schemas';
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
