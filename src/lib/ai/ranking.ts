import { normalizePlaceName } from '../place-utils';

export interface PlaceRankingContext {
  userId?: string;
  travelDate?: string;
}

export interface PlaceRankingOptions {
  interactionScores?: Record<string, number>;
  travelDate?: string;
}

const MONTH_NAMES = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

const MONTH_ALIASES = [
  'jan',
  'feb',
  'mar',
  'apr',
  'may',
  'jun',
  'jul',
  'aug',
  'sep',
  'sept',
  'oct',
  'nov',
  'dec',
];

const SEASON_BY_MONTH: Record<number, string> = {
  0: 'winter',
  1: 'winter',
  2: 'spring',
  3: 'spring',
  4: 'spring',
  5: 'summer',
  6: 'summer',
  7: 'summer',
  8: 'autumn',
  9: 'autumn',
  10: 'autumn',
  11: 'winter',
};

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

function readNumericScore(value: unknown): number | null {
  if (typeof value === 'number') return clampScore(value);
  if (typeof value === 'string') {
    const parsed = Number.parseFloat(value);
    return Number.isFinite(parsed) ? clampScore(parsed) : null;
  }
  if (value && typeof value === 'object') {
    const source = value as { score?: unknown; value?: unknown };
    return readNumericScore(source.score ?? source.value);
  }
  return null;
}

export function getSeasonScore(
  seasonScores: Record<string, unknown> | null | undefined,
  travelDate: string | Date = new Date()
): number {
  if (!seasonScores) return 0;

  const parsedDate = typeof travelDate === 'string' ? new Date(travelDate) : travelDate;
  const date = Number.isFinite(parsedDate.getTime()) ? parsedDate : new Date();
  const month = date.getUTCMonth();
  const candidates = [
    MONTH_NAMES[month],
    MONTH_ALIASES[month],
    String(month + 1),
    String(month),
    SEASON_BY_MONTH[month],
    'all',
    'default',
  ].filter((key): key is string => Boolean(key));

  const normalizedEntries = Object.entries(seasonScores).map(([key, value]) => [
    key.toLowerCase().trim(),
    value,
  ] as const);

  for (const candidate of candidates) {
    const entry = normalizedEntries.find(([key]) => key === candidate);
    if (entry) {
      const score = readNumericScore(entry[1]);
      if (score !== null) return score;
    }
  }

  return 0;
}

export function getSustainabilityScore(score: unknown): number {
  return readNumericScore(score) ?? 0;
}

export function scorePlace<T extends {
  name: string;
  sustainability_score?: number | null;
  season_scores?: Record<string, unknown> | null;
}>(
  place: T,
  options: PlaceRankingOptions = {}
): number {
  const sustainability = getSustainabilityScore(place.sustainability_score);
  const season = getSeasonScore(place.season_scores, options.travelDate);
  const interaction = clampScore(
    options.interactionScores?.[normalizePlaceName(place.name)] ?? 0
  );

  return sustainability * 0.3 + season * 0.5 + interaction * 0.2;
}

export function rankPlaces<T extends {
  name: string;
  sustainability_score?: number | null;
  season_scores?: Record<string, unknown> | null;
}>(places: T[], options: PlaceRankingOptions = {}): T[] {
  if (places.length < 2) return places;

  return [...places].sort((a, b) => {
    const scoreDiff = scorePlace(b, options) - scorePlace(a, options);
    if (Math.abs(scoreDiff) > 0.001) return scoreDiff;
    return a.name.localeCompare(b.name);
  });
}
