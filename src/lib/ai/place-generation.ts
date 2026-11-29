import { Place } from '@/types';
import { parseJsonText } from './json';
import {
  buildExploreFamousPlacesPrompt,
  buildPlaceCategoryPrompt,
  buildPlaceGuidePrompt,
  buildPlaceInsightsPrompt,
  buildPlaceSearchPrompt,
  EXPLORE_FAMOUS_PLACES_SYSTEM_PROMPT,
  GENERIC_JSON_SYSTEM_PROMPT,
  PLACE_CATEGORY_SYSTEM_PROMPT,
  PLACE_GUIDE_SYSTEM_PROMPT,
  PLACE_INSIGHTS_SYSTEM_PROMPT,
} from './prompts';
import { generateAIObject, generateAIText, safeErrorMessage } from './provider';
import {
  exploreFamousPlacesSchema,
  generatedPlaceListSchema,
  generatedPlaceSchema,
  placeGuideSchema,
  placeInsightsSchema,
  type ExploreFamousPlaces,
  type GeneratedPlace,
  type PlaceGuide,
  type PlaceInsights,
} from './schemas';

export type GeneratedPlaceData = GeneratedPlace;
export type PlaceGenerationResult = PlaceGuide;
export type PlaceCategory = Place['category'];

export async function generatePlaceContent(
  placeName: string
): Promise<PlaceGenerationResult | null> {
  try {
    const result = await generateAIObject({
      schema: placeGuideSchema,
      system: PLACE_GUIDE_SYSTEM_PROMPT,
      prompt: buildPlaceGuidePrompt(placeName),
      temperature: 0.3,
      maxOutputTokens: 2000,
      kind: 'place.guide',
    });
    return result.data;
  } catch (error) {
    console.error('[AI] place guide generation failed:', safeErrorMessage(error));
    return null;
  }
}

export async function generatePlaceWithAI(
  searchQuery: string,
  category?: string
): Promise<GeneratedPlaceData | null> {
  try {
    const result = await generateAIObject({
      schema: generatedPlaceSchema,
      system: PLACE_GUIDE_SYSTEM_PROMPT,
      prompt: buildPlaceSearchPrompt(searchQuery, category),
      temperature: 0.3,
      maxOutputTokens: 1500,
      kind: 'place.search.generate',
    });
    return result.data;
  } catch (error) {
    console.error('[AI] place generation failed:', safeErrorMessage(error));
    return null;
  }
}

export async function generatePlacesForCategory(category: string): Promise<GeneratedPlace[]> {
  const result = await generateAIObject({
    schema: generatedPlaceListSchema,
    system: PLACE_CATEGORY_SYSTEM_PROMPT,
    prompt: buildPlaceCategoryPrompt(category),
    temperature: 0.7,
    maxOutputTokens: 2000,
    kind: 'place.category.generate',
  });
  return result.data.places;
}

export async function generateExploreFamousPlaces(): Promise<ExploreFamousPlaces | null> {
  try {
    const result = await generateAIObject({
      schema: exploreFamousPlacesSchema,
      system: EXPLORE_FAMOUS_PLACES_SYSTEM_PROMPT,
      prompt: buildExploreFamousPlacesPrompt(),
      temperature: 0.3,
      maxOutputTokens: 1800,
      kind: 'explore.famous.places',
    });
    return result.data;
  } catch (error) {
    console.error('[AI] explore famous places generation failed:', safeErrorMessage(error));
    return null;
  }
}

export async function generatePlaceInsights(placeName: string): Promise<PlaceInsights | null> {
  try {
    const result = await generateAIObject({
      schema: placeInsightsSchema,
      system: PLACE_INSIGHTS_SYSTEM_PROMPT,
      prompt: buildPlaceInsightsPrompt(placeName),
      temperature: 0.3,
      maxOutputTokens: 1200,
      kind: 'explore.place.insights',
    });
    return result.data;
  } catch (error) {
    console.error('[AI] place insights generation failed:', safeErrorMessage(error));
    return null;
  }
}

export function transformGeneratedPlaceToDBFormat(
  generated: GeneratedPlaceData
): Omit<Place, 'id' | 'created_at' | 'updated_at'> {
  const category = inferCategory(generated.name, generated.description, generated.category);

  return {
    name: generated.name,
    category,
    state: generated.state,
    description: generated.description,
    best_time_to_visit: generated.best_time_to_visit,
    avg_budget: generated.avg_budget,
    travel_duration: generated.travel_duration,
    hero_image: '',
    gallery_images: [],
    hotels: generated.hotels.map((hotel) => ({
      name: hotel.name,
      description: hotel.description,
      price_range: hotel.price_range,
      image: '',
    })),
    restaurants: generated.restaurants.map((restaurant) => ({
      name: restaurant.name,
      description: restaurant.description,
      cuisine: restaurant.cuisine,
      image: '',
    })),
  };
}

export function determineCategory(
  placeName: string,
  introduction: string
): Place['category'] {
  const text = `${placeName} ${introduction}`.toLowerCase();

  if (text.includes('beach') || text.includes('coastal') || text.includes('sea')) {
    return 'Beaches';
  }
  if (text.includes('mountain') || text.includes('hill') || text.includes('trek')) {
    return 'Mountains';
  }
  if (text.includes('temple') || text.includes('spiritual') || text.includes('sacred')) {
    return 'Spiritual';
  }
  if (text.includes('luxury') || text.includes('heritage')) {
    return 'Luxury';
  }
  return 'Cities';
}

function inferCategory(
  name: string,
  description: string,
  fallback: string
): PlaceCategory {
  const content = `${name} ${description}`.toLowerCase();

  const categoryKeywords: Record<PlaceCategory, string[]> = {
    Beaches: ['beach', 'coast', 'coastal', 'shore', 'island', 'sea', 'ocean'],
    Mountains: ['mountain', 'hill', 'himalaya', 'valley', 'trek', 'peak'],
    Cities: ['city', 'metro', 'urban', 'capital', 'market', 'downtown'],
    Spiritual: ['temple', 'spiritual', 'pilgrim', 'ashram', 'monastery', 'sacred'],
    Luxury: ['luxury', 'premium', 'resort', 'exclusive', 'five-star', 'opulent'],
  };

  for (const [category, keywords] of Object.entries(categoryKeywords) as Array<[
    PlaceCategory,
    string[],
  ]>) {
    if (keywords.some((keyword) => content.includes(keyword))) {
      return category;
    }
  }

  return normalizeCategory(fallback) || 'Cities';
}

function normalizeCategory(rawCategory: string): PlaceCategory | null {
  const value = rawCategory.toLowerCase().trim();

  if (value.includes('beach')) return 'Beaches';
  if (value.includes('mountain') || value.includes('hill')) return 'Mountains';
  if (value.includes('spiritual') || value.includes('temple')) return 'Spiritual';
  if (value.includes('luxury') || value.includes('premium')) return 'Luxury';
  if (value.includes('city') || value.includes('urban')) return 'Cities';

  return null;
}

export async function getOpenAIJson<T>(
  systemPrompt: string,
  userPrompt: string,
  maxTokens = 1200
): Promise<T | null> {
  try {
    const result = await generateAIText({
      system: systemPrompt || GENERIC_JSON_SYSTEM_PROMPT,
      prompt: userPrompt,
      temperature: 0.2,
      maxOutputTokens: maxTokens,
      kind: 'ai.json',
    });
    return parseJsonText<T>(result.data);
  } catch (error) {
    console.error('[AI] structured generation failed:', safeErrorMessage(error));
    return null;
  }
}
