import { withToolCache, toolSuccess } from '@/lib/ai/tools/types';
import { fetchGooglePlacesData } from '@/lib/place-images';

export async function geocodePlaceCoordinates(
  placeName: string,
  state?: string
): Promise<[number, number] | null> {
  const query = state ? `${placeName}, ${state}` : placeName;
  const cached = await withToolCache(
    'explore.place.coords',
    query.toLowerCase(),
    async () => {
      // 1. Try Google Places
      const google = await fetchGooglePlacesData(query, 1);
      if (google.coordinates) {
        return toolSuccess<[number, number] | null>(
          [google.coordinates.lng, google.coordinates.lat],
          'google'
        );
      }

      // 2. Try Mapbox Geocoding
      const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
      if (mapboxToken) {
        try {
          const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
            query
          )}.json?types=place,region,locality,poi,country&limit=1&access_token=${encodeURIComponent(
            mapboxToken
          )}`;
          const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
          if (res.ok) {
            const data = (await res.json()) as {
              features?: Array<{ center?: [number, number] }>;
            };
            const center = data.features?.[0]?.center;
            if (center && center.length === 2) {
              return toolSuccess<[number, number] | null>(center, 'mapbox');
            }
          }
        } catch {
          // Fall through to Nominatim
        }
      }

      // 3. Nominatim fallback
      try {
        const nomUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
          query
        )}&format=json&limit=1`;
        const res = await fetch(nomUrl, {
          headers: { 'User-Agent': 'TripTally/1.0 (map geocoder)' },
          signal: AbortSignal.timeout(3500),
        });
        if (res.ok) {
          const data = (await res.json()) as Array<{ lat?: string; lon?: string }>;
          const first = data[0];
          const lat = first?.lat ? Number(first.lat) : NaN;
          const lon = first?.lon ? Number(first.lon) : NaN;
          if (Number.isFinite(lat) && Number.isFinite(lon)) {
            return toolSuccess<[number, number] | null>([lon, lat], 'nominatim');
          }
        }
      } catch {
        // Ignore
      }

      return toolSuccess<[number, number] | null>(null, 'none');
    },
    86400
  );

  return cached.data;
}
