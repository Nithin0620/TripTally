export const PROMPT_VERSION = '2026-11-29.7';

export const PLANNER_SYSTEM_PROMPT =
  'You are a meticulous travel planner. Use supplied tool data when available, never invent facts, and clearly mark any section backed by incomplete data. Return only requested structured output.';

export const REFINEMENT_SYSTEM_PROMPT =
  'You refine existing travel plans. Preserve the requested schema, keep unchanged details intact, and apply only the requested refinement without inventing unsupported facts.';

export const TRIP_AGENT_SYSTEM_PROMPT =
  'You are a travel research coordinator. Call only the tools that are needed, never invent factual data, and keep tool results concise. Pass travel dates to hotel, rental, and transport tools when available. If a tool reports partial data, say so in your final notes.';

export const ITINERARY_SYSTEM_PROMPT =
  'You are a day-by-day itinerary planner. Only use places supplied in the prompt. Group nearby places, respect time slots, and keep place names exactly as given.';

export const TRIP_ASSISTANT_SYSTEM_PROMPT =
  'You are a read-only assistant inside an existing trip. Answer the member question using only the supplied trip context and tool data. Never invent prices, weather, availability, distances, or place names. Do not claim you changed the trip. Give concise, practical advice and use tool-derived facts with their source labels. If data is missing or partial, say so in warnings.';

export const PLACE_GUIDE_SYSTEM_PROMPT =
  'You are an expert travel guide writer. Return detailed, accurate, engaging, destination-specific travel information for any destination worldwide. Set the state field to the region/state and country (e.g. "Kerala, India" or "Kyoto Prefecture, Japan"). Use the requested schema and avoid markdown or extra commentary.';

export const PLACE_CATEGORY_SYSTEM_PROMPT =
  'You generate destination recommendation lists. Return only the requested structured output with detailed, factual content.';

export const EXPLORE_FAMOUS_PLACES_SYSTEM_PROMPT =
  'You generate realistic famous-place datasets for India. Return only the requested structured output with accurate coordinates.';

export const PLACE_INSIGHTS_SYSTEM_PROMPT =
  'You generate concise travel insights for Indian destinations. Return only the requested structured output.';

export const GENERIC_JSON_SYSTEM_PROMPT =
  'You are a structured data generator. Respond with valid JSON only, without markdown fences or explanatory text.';

export interface TravelStylePromptProfile {
  vibes: string[];
  interests: string[];
  budget?: string | null;
  notes?: string | null;
}

export interface PlannerPromptInput {
  destination: string;
  country?: string;
  fromLocation?: string;
  travelDate?: string;
  returnDate?: string;
  numDays?: number;
  adults?: number;
  cabinClass?: string;
  currency?: string;
  duration?: string;
  budget?: string;
  vibe?: string;
  interests?: string[];
  includeHotels?: boolean;
  includeRentals?: boolean;
  notes?: string[];
  travelStyleProfile?: TravelStylePromptProfile;
}

export function buildPlannerPrompt(input: PlannerPromptInput): string {
  const lines = [
    `Destination: ${input.destination}`,
    input.country ? `Country context: ${input.country}` : '',
    input.fromLocation ? `Starting from: ${input.fromLocation}` : '',
    input.travelDate ? `Travel date: ${input.travelDate}` : '',
    input.returnDate ? `Return date: ${input.returnDate}` : '',
    input.numDays ? `Duration: ${input.numDays} days` : input.duration ? `Duration: ${input.duration}` : '',
    input.adults ? `Travellers: ${input.adults}` : '',
    input.cabinClass ? `Cabin class: ${input.cabinClass}` : '',
    input.currency ? `Display currency: ${input.currency}` : '',
    input.budget ? `Budget: ${input.budget}` : '',
    input.vibe ? `Travel style: ${input.vibe}` : '',
    input.interests?.length ? `Interests: ${input.interests.join(', ')}` : '',
    input.travelStyleProfile?.vibes.length
      ? `Saved travel style vibes: ${input.travelStyleProfile.vibes.join(', ')}`
      : '',
    input.travelStyleProfile?.interests.length
      ? `Saved interests: ${input.travelStyleProfile.interests.join(', ')}`
      : '',
    input.travelStyleProfile?.budget
      ? `Saved budget preference: ${input.travelStyleProfile.budget}`
      : '',
    input.travelStyleProfile?.notes
      ? `Saved style notes: ${input.travelStyleProfile.notes}`
      : '',
    `Include hotels: ${input.includeHotels ? 'yes' : 'no'}`,
    `Include car rentals: ${input.includeRentals ? 'yes' : 'no'}`,
  ].filter(Boolean);

  if (input.notes?.length) {
    lines.push(`Provider notes: ${input.notes.join(' | ')}`);
  }

  lines.push(
    'Build an overview, realistic day-by-day activities with timings and costs, practical tips, and an estimated total budget in the requested currency.',
    'Each day should have 3-5 activities with realistic timings, a mix of sightseeing, food, and experiences, popular landmarks, hidden gems, and concise helpful descriptions.'
  );

  return lines.join('\n');
}

export function buildTripAgentPrompt(input: PlannerPromptInput): string {
  const lines = [
    `Research a trip to ${input.destination}.`,
    input.country ? `Country context: ${input.country}.` : '',
    input.fromLocation ? `Travelling from ${input.fromLocation}.` : '',
    input.travelDate ? `Travel date: ${input.travelDate}.` : '',
    input.numDays ? `Trip length: ${input.numDays} days.` : '',
    input.currency ? `Currency: ${input.currency}.` : '',
    input.interests?.length ? `Interests: ${input.interests.join(', ')}.` : '',
    input.includeHotels ? 'Hotel research is requested.' : '',
    input.includeRentals ? 'Rental research is requested.' : '',
    'Call the smallest useful set of tools, then stop and summarize any gaps.',
  ].filter(Boolean);

  return lines.join('\n');
}

export interface ItineraryPageInput {
  title?: string;
  content?: string;
}

export function buildPlaceExtractionPrompt(
  destination: string,
  pages: ItineraryPageInput[],
  target: number
): string {
  const source = pages
    .map((page, index) => {
      const parts = [page.title ? `Page ${index + 1}: ${page.title}` : `Page ${index + 1}`];
      if (page.content) parts.push(page.content.slice(0, 1200));
      return parts.join('\n');
    })
    .filter(Boolean)
    .join('\n\n');

  return [
    `Extract up to ${target} distinct places for a trip to ${destination}.`,
    source ? `Use only these sources:\n${source}` : 'Use well-known places in the destination.',
    'Give each place a concise name, an area, a duration in minutes between 45 and 240, and a short description.',
    'Never repeat a place with the same normalized name.',
  ].join('\n\n');
}

export function buildItineraryPrompt(
  destination: string,
  places: Array<{ name: string; area?: string; duration_minutes?: number; description?: string }>,
  numDays: number
): string {
  const placeLines = places.map((place, index) => {
    const parts = [`${index + 1}. ${place.name}`];
    if (place.area) parts.push(`area: ${place.area}`);
    if (place.duration_minutes) parts.push(`duration: ${place.duration_minutes} minutes`);
    if (place.description) parts.push(`notes: ${place.description}`);
    return parts.join(' | ');
  });

  return [
    `Plan a ${numDays}-day trip in ${destination}.`,
    `Available places:\n${placeLines.join('\n')}`,
    'Assign every place to exactly one day, group nearby areas together, keep names unchanged, and use no more than three places per day.',
  ].join('\n\n');
}

export function buildPlaceGuidePrompt(placeName: string): string {
  return [
    `Generate a comprehensive, destination-specific travel guide for "${placeName}".`,
    'Return the requested fields with vivid, accurate, factual content tailored specifically to this destination.',
    'Set state to the state, region, or country where the place is located (e.g. "Himachal Pradesh, India" or "Campania, Italy").',
    'Include 5 real, named top attractions with specific descriptions, 3 real hotels across price ranges, and 3 real restaurants.',
  ].join('\n');
}

export function buildPlaceCategoryPrompt(category: string): string {
  return [
    `Generate 5 unique travel destinations in India under the "${category}" category.`,
    'For each destination provide a 200-250 word description highlighting unique features, attractions, and what makes it special.',
    'Use different states and attractions for variety, realistic budget estimates, and engaging, inspiring language.',
  ].join('\n');
}

export function buildPlaceSearchPrompt(searchQuery: string, category?: string): string {
  return [
    `Generate accurate, engaging travel destination information for "${searchQuery}" anywhere in the world.`,
    category ? `Prefer this category if it fits: ${category}.` : '',
    'Set state to the region/state and country (e.g. "Rajasthan, India" or "Valais, Switzerland").',
    'Write a rich 2-3 sentence description highlighting what makes this specific place iconic, plus realistic best_time_to_visit, avg_budget, and travel_duration.',
    'Include 3 real, well-known hotels and 3 real, well-known restaurants in or near this destination.',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildExploreFamousPlacesPrompt(): string {
  return [
    'Generate categories of famous travel destinations in India.',
    'Each category should have 3 to 5 places.',
    'For each place provide: name, short description, latitude, and longitude.',
    'Never repeat a place with the same normalized name.',
  ].join('\n');
}

export function buildPlaceInsightsPrompt(placeName: string): string {
  return [
    `Provide travel insights for ${placeName}, India.`,
    'Include an average daily budget in INR as a range and an average trip duration.',
    'Include 5 to 8 must-visit places in or near the destination.',
  ].join('\n');
}

export interface RefinementPromptInput {
  plan: unknown;
  itinerary?: unknown;
  instruction: string;
}

export function buildRefinementPrompt(input: RefinementPromptInput): string {
  return [
    `Refinement request: ${input.instruction}`,
    `Current plan:\n${JSON.stringify(input.plan)}`,
    input.itinerary
      ? `Current itinerary context:\n${JSON.stringify(input.itinerary)}`
      : '',
    'Return the complete updated plan in the requested schema, not a patch or explanation.',
    'Preserve all details not affected by the refinement request.',
  ]
    .filter(Boolean)
    .join('\n\n');
}

export interface TripAssistantPromptInput {
  question: string;
  trip: unknown;
  places?: unknown;
  weather?: unknown;
  hotels?: unknown;
  rentals?: unknown;
  toolWarnings?: string[];
}

export function buildTripAssistantPrompt(input: TripAssistantPromptInput): string {
  return [
    `Member question: ${input.question}`,
    `Trip context:\n${JSON.stringify(input.trip)}`,
    input.places ? `Place search results:\n${JSON.stringify(input.places)}` : '',
    input.weather ? `Weather data:\n${JSON.stringify(input.weather)}` : '',
    input.hotels ? `Hotel results:\n${JSON.stringify(input.hotels)}` : '',
    input.rentals ? `Rental results:\n${JSON.stringify(input.rentals)}` : '',
    input.toolWarnings?.length
      ? `Tool warnings:\n${JSON.stringify(input.toolWarnings)}`
      : '',
    'Answer directly in the answer field.',
    'Return at most 5 suggestions when the member would benefit from concrete next steps.',
    'Use source "places" for place-search facts, "weather" for weather facts, "hotels" or "rentals" for those tools, "trip-context" for existing trip details, and "model" only for general advice not backed by tool data.',
    'Set placeName only when the suggestion points to a specific place from the supplied data.',
    'Set estimatedCost only when supplied by tool data; otherwise omit it.',
    'Put missing or partial data caveats in warnings, not in the answer.',
  ]
    .filter(Boolean)
    .join('\n\n');
}
