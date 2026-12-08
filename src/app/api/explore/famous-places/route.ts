import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/config/supabase';
import { getFamousPlacesForMap } from '@/lib/explore';
import { geocodePlaceCoordinates } from '@/lib/place-geocoding';
import { isLegacyFallbackImage, resolveSingleImage } from '@/lib/place-images';
import { normalizePlaceName } from '@/lib/place-utils';

export const dynamic = 'force-dynamic';

export interface MapPlacePin {
  name: string;
  description: string;
  coordinates: [number, number];
  state?: string;
  category?: string;
  hero_image?: string;
  avg_budget?: string;
  travel_duration?: string;
  source?: string;
}

export async function GET() {
  try {
    const [{ data: dbRows }, famousPlaces] = await Promise.all([
      supabaseAdmin
        .from('places')
        .select('name, state, category, description, hero_image, avg_budget, travel_duration, source')
        .order('created_at', { ascending: false })
        .limit(40),
      getFamousPlacesForMap(),
    ]);

    const seen = new Set<string>();
    const mapPlaces: MapPlacePin[] = [];

    if (dbRows && dbRows.length) {
      const resolvedDbPlaces = await Promise.all(
        dbRows.map(async (row) => {
          const coords = await geocodePlaceCoordinates(row.name, row.state);
          if (!coords) return null;

          let heroImage = row.hero_image as string | undefined;
          if (isLegacyFallbackImage(heroImage)) {
            heroImage = (await resolveSingleImage(row.name)) || heroImage;
          }

          return {
            name: row.name as string,
            description: (row.description as string) || '',
            coordinates: coords,
            state: (row.state as string) || '',
            category: (row.category as string) || 'Destination',
            hero_image: heroImage,
            avg_budget: (row.avg_budget as string) || '',
            travel_duration: (row.travel_duration as string) || '',
            source: (row.source as string) || 'database',
          } satisfies MapPlacePin;
        })
      );

      for (const item of resolvedDbPlaces) {
        if (!item) continue;
        const key = normalizePlaceName(item.name);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        mapPlaces.push(item);
      }
    }

    for (const famous of famousPlaces) {
      const key = normalizePlaceName(famous.name);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      mapPlaces.push({
        name: famous.name,
        description: famous.description,
        coordinates: famous.coordinates,
        hero_image: famous.image?.imageUrl,
        category: 'Featured',
        source: 'curated',
      });
    }

    return NextResponse.json({ places: mapPlaces }, { status: 200 });
  } catch (error) {
    console.error('[famous-places] Error loading map places:', error);
    return NextResponse.json({ places: [] }, { status: 200 });
  }
}
