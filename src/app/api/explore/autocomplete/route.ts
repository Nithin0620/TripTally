import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/config/supabase';
import { normalizePlaceName } from '@/lib/place-utils';

export interface AutocompleteDbMatch {
  id: string;
  name: string;
  state: string;
  category: string;
  hero_image: string;
  avg_budget: string;
  travel_duration: string;
}

export interface AutocompleteExternalSuggestion {
  name: string;
  subtitle: string;
  source: 'google' | 'mapbox' | 'wikipedia';
}

async function fetchDbMatches(query: string): Promise<AutocompleteDbMatch[]> {
  try {
    const clean = query.replace(/[,%]/g, ' ').trim();
    if (!clean) return [];

    const { data, error } = await supabaseAdmin
      .from('places')
      .select('id, name, state, category, hero_image, avg_budget, travel_duration')
      .or(`name.ilike.%${clean}%,state.ilike.%${clean}%`)
      .limit(6);

    if (error || !data) return [];
    return data as AutocompleteDbMatch[];
  } catch {
    return [];
  }
}

async function fetchGoogleAutocomplete(query: string): Promise<AutocompleteExternalSuggestion[]> {
  const apiKey = process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) return [];

  try {
    const res = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
      },
      body: JSON.stringify({
        input: query,
        includedPrimaryTypes: ['(regions)', 'locality', 'tourist_attraction'],
      }),
      signal: AbortSignal.timeout(2500),
    });

    if (!res.ok) return [];

    const data = (await res.json()) as {
      suggestions?: Array<{
        placePrediction?: {
          structuredFormat?: {
            mainText?: { text?: string };
            secondaryText?: { text?: string };
          };
          text?: { text?: string };
        };
      }>;
    };

    return (data.suggestions ?? [])
      .map((item): AutocompleteExternalSuggestion | null => {
        const pred = item.placePrediction;
        const name = pred?.structuredFormat?.mainText?.text || pred?.text?.text || '';
        const subtitle = pred?.structuredFormat?.secondaryText?.text || 'Destination';
        return name ? { name, subtitle, source: 'google' as const } : null;
      })
      .filter((item): item is AutocompleteExternalSuggestion => Boolean(item))
      .slice(0, 5);
  } catch {
    return [];
  }
}

async function fetchMapboxAutocomplete(query: string): Promise<AutocompleteExternalSuggestion[]> {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  if (!token) return [];

  try {
    const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
      query
    )}.json?types=place,region,country,poi&limit=5&access_token=${encodeURIComponent(token)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(2500) });
    if (!res.ok) return [];

    const data = (await res.json()) as {
      features?: Array<{ text?: string; place_name?: string }>;
    };

    return (data.features ?? [])
      .map((feature): AutocompleteExternalSuggestion | null => {
        const name = feature.text || '';
        const full = feature.place_name || '';
        const subtitle = full.startsWith(`${name}, `)
          ? full.slice(name.length + 2)
          : full || 'Worldwide destination';
        return name ? { name, subtitle, source: 'mapbox' as const } : null;
      })
      .filter((item): item is AutocompleteExternalSuggestion => Boolean(item))
      .slice(0, 5);
  } catch {
    return [];
  }
}

async function fetchWikipediaAutocomplete(query: string): Promise<AutocompleteExternalSuggestion[]> {
  try {
    const url = new URL('https://en.wikipedia.org/w/api.php');
    url.searchParams.set('action', 'opensearch');
    url.searchParams.set('search', query);
    url.searchParams.set('limit', '5');
    url.searchParams.set('namespace', '0');
    url.searchParams.set('format', 'json');
    url.searchParams.set('origin', '*');

    const res = await fetch(url, {
      headers: { 'User-Agent': 'TripTally/1.0 (explore autocomplete)' },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return [];

    const data = (await res.json()) as [string, string[], string[]];
    const titles = data[1] ?? [];
    const descriptions = data[2] ?? [];

    return titles.map((name, idx) => ({
      name,
      subtitle: descriptions[idx] || 'Destination guide',
      source: 'wikipedia' as const,
    }));
  } catch {
    return [];
  }
}

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get('q')?.trim() || '';
  if (query.length < 2) {
    return NextResponse.json({
      success: true,
      dbMatches: [],
      externalSuggestions: [],
    });
  }

  const [dbMatches, googleSuggestions] = await Promise.all([
    fetchDbMatches(query),
    fetchGoogleAutocomplete(query),
  ]);

  let external = googleSuggestions;
  if (!external.length) {
    external = await fetchMapboxAutocomplete(query);
  }
  if (!external.length) {
    external = await fetchWikipediaAutocomplete(query);
  }

  const dbNormalized = new Set(dbMatches.map((place) => normalizePlaceName(place.name)));
  const seenExternal = new Set<string>();
  const externalSuggestions = external.filter((item) => {
    const key = normalizePlaceName(item.name);
    if (!key || dbNormalized.has(key) || seenExternal.has(key)) return false;
    seenExternal.add(key);
    return true;
  });

  return NextResponse.json({
    success: true,
    dbMatches,
    externalSuggestions,
  });
}
