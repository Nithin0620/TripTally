import { generateAIObject, isAIConfigured } from './provider';
import {
  ITINERARY_SYSTEM_PROMPT,
  buildItineraryPrompt,
  buildPlaceExtractionPrompt,
  type ItineraryPageInput,
} from './prompts';
import {
  dayAssignmentsSchema,
  extractedPlaceSchema,
  extractedPlacesSchema,
  itineraryPlanSchema,
  type AIToolResult,
  type ExtractedPlace,
  type ItineraryDay,
  type ItinerarySlot,
  type ItineraryPlan,
} from './schemas';
import { findPlaces as findPlacesTool, normalizePlaceName } from './tools/places';
import { toolSuccess } from './tools/types';

export interface ItineraryGenerator {
  extractPlaces?: (prompt: string) => Promise<unknown>;
  assignDays?: (prompt: string) => Promise<unknown>;
}

export interface BuildItineraryOptions {
  destination: string;
  numDays: number;
  pages?: ItineraryPageInput[];
  dates?: string[];
  generator?: ItineraryGenerator;
  findPlaces?: (query: string, limit: number) => Promise<ExtractedPlace[]>;
}

const START_MINUTES = 9 * 60;
const LUNCH_MINUTES = 13 * 60;
const LUNCH_DURATION = 60;
const MAX_PLACES_PER_DAY = 3;

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function uniquePlaces(places: ExtractedPlace[]): ExtractedPlace[] {
  const seen = new Set<string>();
  return places.filter((place) => {
    const key = normalizePlaceName(place.name);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function ignoredHeading(name: string): boolean {
  const normalized = name.trim().toLowerCase();
  return (
    normalized.length === 0 ||
    normalized.length > 80 ||
    [
      'overview',
      'introduction',
      'history',
      'culture',
      'weather',
      'tips',
      'conclusion',
      'best time to visit',
      'how to reach',
    ].includes(normalized)
  );
}

function deterministicExtraction(
  destination: string,
  pages: ItineraryPageInput[],
  target: number
): ExtractedPlace[] {
  const candidates: ExtractedPlace[] = [];
  const add = (name: string, description: string) => {
    const cleaned = name.trim().replace(/^#+\s*/, '');
    if (!cleaned || ignoredHeading(cleaned)) return;
    candidates.push(
      extractedPlaceSchema.parse({
        name: cleaned,
        area: '',
        duration_minutes: 120,
        description: description.slice(0, 300) || `Popular place in ${destination}.`,
      })
    );
  };

  for (const page of pages) {
    if (page.title) add(page.title, `Featured destination in ${destination}.`);

    const lines = (page.content || '').split('\n');
    lines.forEach((line, index) => {
      const trimmed = line.trim();
      const isHeading =
        /^#{1,6}\s+/.test(trimmed) ||
        /^\d+[.)]\s+/.test(trimmed) ||
        /^[-*]\s+/.test(trimmed) ||
        /^(top|must visit|popular)\b/i.test(trimmed);
      if (!isHeading) return;

      const name = trimmed.replace(/^#{1,6}\s+/, '').replace(/^\d+[.)]\s+/, '').replace(/^[-*]\s+/, '');
      const description = lines
        .slice(index + 1, index + 4)
        .map((candidate) => candidate.trim())
        .find((candidate) => candidate && !/^#{1,6}\s+/.test(candidate));
      add(name, description || `Visit ${name} in ${destination}.`);
    });
  }

  return uniquePlaces(candidates).slice(0, target);
}

async function lookupPlaces(destination: string, target: number, options: BuildItineraryOptions) {
  try {
    if (options.findPlaces) {
      return uniquePlaces(await options.findPlaces(destination, target)).slice(0, target);
    }
    const result = await findPlacesTool(destination, { limit: target });
    return uniquePlaces(result.data ?? []).slice(0, target);
  } catch {
    return [];
  }
}

async function defaultExtractPlaces(prompt: string): Promise<unknown> {
  const result = await generateAIObject({
    schema: extractedPlacesSchema,
    system: ITINERARY_SYSTEM_PROMPT,
    prompt,
    temperature: 0.2,
    maxOutputTokens: 2000,
    kind: 'itinerary.extract',
  });
  return result.data;
}

async function defaultAssignDays(prompt: string): Promise<unknown> {
  const result = await generateAIObject({
    schema: dayAssignmentsSchema,
    system: ITINERARY_SYSTEM_PROMPT,
    prompt,
    temperature: 0.2,
    maxOutputTokens: 2000,
    kind: 'itinerary.assign',
  });
  return result.data;
}

async function extractPlaces(
  options: BuildItineraryOptions,
  target: number
): Promise<{ places: ExtractedPlace[]; source: string }> {
  const pages = options.pages ?? [];
  const prompt = buildPlaceExtractionPrompt(options.destination, pages, target);
  const generator =
    options.generator?.extractPlaces ?? (isAIConfigured() ? defaultExtractPlaces : undefined);
  let places: ExtractedPlace[] = [];
  let source = 'deterministic';

  if (generator) {
    try {
      const parsed = extractedPlacesSchema.safeParse(await generator(prompt));
      if (parsed.success) {
        places = uniquePlaces(parsed.data.places).slice(0, target);
        source = 'ai';
      }
    } catch {
      places = [];
    }
  }

  if (places.length < target) {
    const fallback = [
      ...deterministicExtraction(options.destination, pages, target),
      ...(await lookupPlaces(options.destination, target, options)),
    ];
    for (const place of uniquePlaces(fallback)) {
      if (places.length >= target) break;
      places.push(place);
    }
    if (fallback.length && source === 'ai') source = 'mixed';
  }

  return { places, source };
}

function fillRemaining(
  assignments: ExtractedPlace[][],
  places: ExtractedPlace[],
  used: Set<string>
): void {
  for (const place of places) {
    const key = normalizePlaceName(place.name);
    if (used.has(key)) continue;

    const candidates = assignments
      .map((dayPlaces, index) => ({ index, count: dayPlaces.length }))
      .filter((entry) => entry.count < MAX_PLACES_PER_DAY)
      .sort((a, b) => {
        const aSameArea = normalizePlaceName(assignments[a.index][0]?.area || '') === normalizePlaceName(place.area);
        const bSameArea = normalizePlaceName(assignments[b.index][0]?.area || '') === normalizePlaceName(place.area);
        if (aSameArea !== bSameArea) return aSameArea ? -1 : 1;
        return a.count - b.count;
      });

    if (!candidates.length) continue;
    assignments[candidates[0].index].push(place);
    used.add(key);
  }
}

function deterministicAssignments(
  places: ExtractedPlace[],
  numDays: number
): ExtractedPlace[][] {
  const groups = new Map<string, ExtractedPlace[]>();
  for (const place of places) {
    const key = normalizePlaceName(place.area) || 'ungrouped';
    const group = groups.get(key) ?? [];
    group.push(place);
    groups.set(key, group);
  }

  const assignments: ExtractedPlace[][] = Array.from({ length: numDays }, () => []);
  const used = new Set<string>();

  Array.from(groups.values()).forEach((group, groupIndex) => {
    const preferredDay = groupIndex % numDays;
    for (const place of group) {
      let target = preferredDay;
      for (let attempt = 0; attempt < numDays && assignments[target].length >= MAX_PLACES_PER_DAY; attempt += 1) {
        target = (target + 1) % numDays;
      }
      if (assignments[target].length >= MAX_PLACES_PER_DAY) continue;
      assignments[target].push(place);
      used.add(normalizePlaceName(place.name));
    }
  });

  fillRemaining(assignments, places, used);
  return assignments;
}

async function assignDays(
  options: BuildItineraryOptions,
  places: ExtractedPlace[],
  numDays: number
): Promise<{ assignments: ExtractedPlace[][]; source: string }> {
  if (!places.length) {
    return {
      assignments: Array.from({ length: numDays }, () => []),
      source: 'deterministic',
    };
  }

  const prompt = buildItineraryPrompt(options.destination, places, numDays);
  const generator =
    options.generator?.assignDays ?? (isAIConfigured() ? defaultAssignDays : undefined);

  if (generator) {
    try {
      const parsed = dayAssignmentsSchema.safeParse(await generator(prompt));
      if (parsed.success) {
        const byName = new Map(places.map((place) => [normalizePlaceName(place.name), place]));
        const assignments: ExtractedPlace[][] = Array.from({ length: numDays }, () => []);
        const used = new Set<string>();

        for (const day of parsed.data.days) {
          const dayIndex = clamp(day.day - 1, 0, numDays - 1);
          for (const name of day.place_names) {
            const key = normalizePlaceName(name);
            const place = byName.get(key);
            if (!place || used.has(key) || assignments[dayIndex].length >= MAX_PLACES_PER_DAY) continue;
            assignments[dayIndex].push(place);
            used.add(key);
          }
        }

        fillRemaining(assignments, places, used);
        return { assignments, source: 'ai' };
      }
    } catch {
      return { assignments: deterministicAssignments(places, numDays), source: 'deterministic' };
    }
  }

  return { assignments: deterministicAssignments(places, numDays), source: 'deterministic' };
}

function minutesToClock(minutes: number): string {
  const normalized = Math.max(0, Math.round(minutes));
  const hours = Math.floor(normalized / 60) % 24;
  const mins = normalized % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

function addSlot(
  slots: ItinerarySlot[],
  start: number,
  duration: number,
  place: string,
  area: string,
  notes: string,
  kind: ItinerarySlot['kind']
): number {
  slots.push({
    start_time: minutesToClock(start),
    end_time: minutesToClock(start + duration),
    place,
    area,
    notes,
    kind,
  });
  return start + duration;
}

function buildDay(
  destination: string,
  dayNumber: number,
  places: ExtractedPlace[],
  date?: string
): ItineraryDay {
  const slots: ItinerarySlot[] = [];
  let cursor = START_MINUTES;
  let previousArea = '';
  let lunchAdded = false;

  places.forEach((place, index) => {
    if (index === 2 && !lunchAdded) {
      const lunchStart = Math.max(cursor, LUNCH_MINUTES);
      cursor = addSlot(slots, lunchStart, LUNCH_DURATION, 'Lunch break', '', 'Meal stop', 'break');
      lunchAdded = true;
    }

    if (previousArea) {
      const buffer = normalizePlaceName(place.area) === normalizePlaceName(previousArea) ? 15 : 30;
      cursor = addSlot(slots, cursor, buffer, 'Transit', place.area, `Travel to ${place.name}`, 'travel');
    }

    const duration = clamp(place.duration_minutes, 45, 240);
    cursor = addSlot(
      slots,
      cursor,
      duration,
      place.name,
      place.area,
      place.description || `Visit ${place.name}`,
      'place'
    );
    previousArea = place.area;
  });

  if (places.length >= 2 && !lunchAdded) {
    const lunchStart = Math.max(cursor, LUNCH_MINUTES);
    addSlot(slots, lunchStart, LUNCH_DURATION, 'Lunch break', '', 'Meal stop', 'break');
  }

  const areas = Array.from(new Set(places.map((place) => place.area).filter(Boolean)));
  return {
    day: dayNumber,
    date,
    title: areas.length ? areas.slice(0, 2).join(' & ') : destination,
    slots,
  };
}

export async function buildItinerary(
  options: BuildItineraryOptions
): Promise<AIToolResult<ItineraryPlan>> {
  const numDays = clamp(options.numDays, 1, 30);
  const target = clamp(numDays * 2, 2, 30);
  const extracted = await extractPlaces(options, target);
  const assigned = await assignDays(options, extracted.places, numDays);

  const days = assigned.assignments.map((places, index) =>
    buildDay(options.destination, index + 1, places, options.dates?.[index])
  );

  const plan = itineraryPlanSchema.parse({
    destination: options.destination,
    num_days: numDays,
    places: extracted.places,
    days,
    error: extracted.places.length ? null : 'No places found for itinerary',
  });

  return toolSuccess(plan, extracted.source === assigned.source ? extracted.source : 'mixed');
}
