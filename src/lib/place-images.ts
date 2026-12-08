import { getUnsplashImagesForPlace } from '@/lib/unsplash';

export const LEGACY_FALLBACK_IMAGES = new Set([
  'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&q=80',
  'https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=600&q=80',
  'https://images.unsplash.com/photo-1502632928485-d3a5aefccf4f?w=600&q=80',
  'https://images.unsplash.com/photo-1571508601155-1e6dff1e5744?w=400&q=80',
  'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=400&q=80',
  'https://images.unsplash.com/photo-1507238691854-56c1cbbb4b39?w=400&q=80',
  'https://images.unsplash.com/photo-1498855926480-d98e83099315?w=400&q=80',
  'https://images.unsplash.com/photo-1504674900150-2b5e1c6b0c0e?w=400&q=80',
  'https://images.unsplash.com/photo-1550632066-e89685900b29?w=400&q=80',
]);

export function isLegacyFallbackImage(url?: string | null): boolean {
  if (!url || !url.trim()) return true;
  return LEGACY_FALLBACK_IMAGES.has(url.trim());
}

export interface PlaceImageResolution {
  images: string[];
  coordinates?: { lat: number; lng: number };
  source: 'google' | 'wikimedia' | 'unsplash' | 'none';
}

interface GooglePlacePhoto {
  name?: string;
}

interface GoogleTextSearchPlace {
  displayName?: { text?: string };
  location?: { latitude?: number; longitude?: number };
  photos?: GooglePlacePhoto[];
}

function getGoogleApiKey(): string | null {
  return process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY || null;
}

async function resolveGooglePhotoUri(photoName: string, apiKey: string): Promise<string | null> {
  try {
    const url = `https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=1200&skipHttpRedirect=true&key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const data = (await res.json()) as { photoUri?: string };
    return data.photoUri || null;
  } catch {
    return null;
  }
}

export async function fetchGooglePlacesData(
  query: string,
  limit = 6
): Promise<{ images: string[]; coordinates?: { lat: number; lng: number } }> {
  const apiKey = getGoogleApiKey();
  if (!apiKey || !query.trim()) {
    return { images: [] };
  }

  try {
    const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'places.displayName,places.location,places.photos',
      },
      body: JSON.stringify({
        textQuery: query,
        maxResultCount: 3,
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      return { images: [] };
    }

    const data = (await res.json()) as { places?: GoogleTextSearchPlace[] };
    const first = data.places?.[0];
    if (!first) {
      return { images: [] };
    }

    const coordinates =
      typeof first.location?.latitude === 'number' && typeof first.location?.longitude === 'number'
        ? { lat: first.location.latitude, lng: first.location.longitude }
        : undefined;

    const photoNames = (data.places ?? [])
      .flatMap((p) => p.photos ?? [])
      .map((photo) => photo.name)
      .filter((name): name is string => Boolean(name))
      .slice(0, limit);

    if (!photoNames.length) {
      return { images: [], coordinates };
    }

    const resolved = await Promise.all(photoNames.map((name) => resolveGooglePhotoUri(name, apiKey)));
    const images = Array.from(new Set(resolved.filter((uri): uri is string => Boolean(uri))));

    return { images, coordinates };
  } catch {
    return { images: [] };
  }
}

export async function fetchWikimediaImages(query: string, limit = 6): Promise<string[]> {
  if (!query.trim()) return [];
  const images: string[] = [];

  try {
    const wikiUrl = new URL('https://en.wikipedia.org/w/api.php');
    wikiUrl.searchParams.set('action', 'query');
    wikiUrl.searchParams.set('generator', 'search');
    wikiUrl.searchParams.set('gsrsearch', query);
    wikiUrl.searchParams.set('gsrlimit', String(Math.min(limit, 8)));
    wikiUrl.searchParams.set('prop', 'pageimages');
    wikiUrl.searchParams.set('pithumbsize', '1200');
    wikiUrl.searchParams.set('format', 'json');
    wikiUrl.searchParams.set('origin', '*');

    const res = await fetch(wikiUrl, {
      headers: { 'User-Agent': 'TripTally/1.0 (explore image resolver)' },
      signal: AbortSignal.timeout(4500),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        query?: { pages?: Record<string, { thumbnail?: { source?: string } }> };
      };
      for (const page of Object.values(data.query?.pages ?? {})) {
        const src = page.thumbnail?.source;
        if (src && !src.endsWith('.svg') && !images.includes(src)) {
          images.push(src);
        }
      }
    }
  } catch {
    // Fall through to Commons
  }

  if (images.length >= limit) {
    return images.slice(0, limit);
  }

  try {
    const commonsUrl = new URL('https://commons.wikimedia.org/w/api.php');
    commonsUrl.searchParams.set('action', 'query');
    commonsUrl.searchParams.set('generator', 'search');
    commonsUrl.searchParams.set('gsrnamespace', '6');
    commonsUrl.searchParams.set('gsrsearch', query);
    commonsUrl.searchParams.set('gsrlimit', String(Math.min(limit * 2, 12)));
    commonsUrl.searchParams.set('prop', 'imageinfo');
    commonsUrl.searchParams.set('iiprop', 'url');
    commonsUrl.searchParams.set('iiurlwidth', '1200');
    commonsUrl.searchParams.set('format', 'json');
    commonsUrl.searchParams.set('origin', '*');

    const res = await fetch(commonsUrl, {
      headers: { 'User-Agent': 'TripTally/1.0 (explore image resolver)' },
      signal: AbortSignal.timeout(4500),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        query?: {
          pages?: Record<
            string,
            { imageinfo?: Array<{ thumburl?: string; url?: string }> }
          >;
        };
      };
      for (const page of Object.values(data.query?.pages ?? {})) {
        const info = page.imageinfo?.[0];
        const src = info?.thumburl || info?.url;
        if (
          src &&
          /\.(jpe?g|png|webp)(\?|$)/i.test(src) &&
          !images.includes(src)
        ) {
          images.push(src);
          if (images.length >= limit) break;
        }
      }
    }
  } catch {
    // Ignore Commons fallback error
  }

  return images.slice(0, limit);
}

export async function resolvePlaceImages(
  placeName: string,
  limit = 6
): Promise<PlaceImageResolution> {
  const google = await fetchGooglePlacesData(placeName, limit);
  const collected: string[] = [...google.images];
  let source: PlaceImageResolution['source'] = google.images.length ? 'google' : 'none';

  if (collected.length < limit) {
    const wikiImages = await fetchWikimediaImages(placeName, limit - collected.length);
    for (const url of wikiImages) {
      if (!collected.includes(url)) collected.push(url);
    }
    if (source === 'none' && wikiImages.length) {
      source = 'wikimedia';
    }
  }

  if (collected.length < limit) {
    try {
      const unsplash = await getUnsplashImagesForPlace(placeName, limit - collected.length);
      for (const item of unsplash) {
        if (item.imageUrl && !collected.includes(item.imageUrl)) {
          collected.push(item.imageUrl);
        }
      }
      if (source === 'none' && unsplash.length) {
        source = 'unsplash';
      }
    } catch {
      // Ignore unsplash error
    }
  }

  return {
    images: collected.slice(0, limit),
    coordinates: google.coordinates,
    source,
  };
}

export async function resolveSingleImage(query: string): Promise<string | null> {
  const result = await resolvePlaceImages(query, 1);
  return result.images[0] ?? null;
}
