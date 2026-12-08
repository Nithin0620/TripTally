'use client';

import { useEffect, useState } from 'react';

interface UnsplashImage {
  url: string;
  thumb: string;
  alt: string;
  photographer: string;
  photographerUrl: string;
}

const LEGACY_FALLBACK_SET = new Set([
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

const DEFAULT_FALLBACK =
  'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&q=80';

function isUsableImage(url?: string): boolean {
  return Boolean(url && url.trim() && !LEGACY_FALLBACK_SET.has(url.trim()));
}

export function useUnsplashImage(placeName: string, fallbackImage?: string) {
  const hasRealStoredImage = isUsableImage(fallbackImage);

  const [image, setImage] = useState<UnsplashImage | null>(() =>
    hasRealStoredImage && fallbackImage
      ? {
          url: fallbackImage,
          thumb: fallbackImage,
          alt: placeName,
          photographer: 'TripTally Atlas',
          photographerUrl: '#',
        }
      : null
  );
  const [loading, setLoading] = useState(!hasRealStoredImage);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (isUsableImage(fallbackImage) && fallbackImage) {
      setImage({
        url: fallbackImage,
        thumb: fallbackImage,
        alt: placeName,
        photographer: 'TripTally Atlas',
        photographerUrl: '#',
      });
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const fetchImage = async () => {
      try {
        const response = await fetch(
          `/api/explore/place-image?q=${encodeURIComponent(placeName)}`
        );
        if (!response.ok) {
          throw new Error('Failed to fetch place image');
        }
        const data = (await response.json()) as { url?: string | null; source?: string };
        const resolvedUrl = data.url || fallbackImage || DEFAULT_FALLBACK;

        if (!cancelled) {
          setImage({
            url: resolvedUrl,
            thumb: resolvedUrl,
            alt: `${placeName} travel image`,
            photographer: data.source ? `Source: ${data.source}` : 'TripTally',
            photographerUrl: '#',
          });
        }
      } catch (err) {
        console.error('Error resolving place image:', err);
        if (!cancelled) {
          setError(true);
          const url = fallbackImage || DEFAULT_FALLBACK;
          setImage({
            url,
            thumb: url,
            alt: placeName,
            photographer: 'TripTally',
            photographerUrl: '#',
          });
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchImage();

    return () => {
      cancelled = true;
    };
  }, [placeName, fallbackImage]);

  return { image, loading, error };
}
