'use client';

import { useEffect, useState } from 'react';
import PlaceCard from '@/components/explore/PlaceCard';
import EmptyState from '@/components/ui/EmptyState';
import ErrorState from '@/components/ui/ErrorState';
import LoadingState from '@/components/ui/LoadingState';
import { Place, PlacesApiResponse } from '@/types';

interface RelatedDestinationsProps {
  placeName: string;
  category: string;
}

export default function RelatedDestinations({ placeName, category }: RelatedDestinationsProps) {
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadPlaces = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(
          `/api/explore/places?category=${encodeURIComponent(category)}&offset=0`
        );
        const payload = (await response.json()) as PlacesApiResponse;

        if (!response.ok || !payload.success) {
          throw new Error(payload.error || 'Failed to load related destinations');
        }

        if (!cancelled) {
          setPlaces((payload.data || []).filter((place) => place.name !== placeName).slice(0, 4));
        }
      } catch (loadError) {
        console.error('Error fetching related destinations:', loadError);
        if (!cancelled) {
          setError('We could not load destinations from this category.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadPlaces();

    return () => {
      cancelled = true;
    };
  }, [category, placeName, reloadToken]);

  if (loading) {
    return <LoadingState variant="cards" count={4} text="Loading related destinations..." />;
  }

  if (error) {
    return (
      <ErrorState
        title="Related destinations unavailable"
        message={error}
        onRetry={() => setReloadToken((token) => token + 1)}
      />
    );
  }

  if (places.length === 0) {
    return (
      <EmptyState
        title="No related destinations yet"
        description={`More ${category.toLowerCase()} destinations are on the way. Explore the full atlas in the meantime.`}
        actionLabel="Browse all destinations"
        actionHref="/explore"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
      {places.map((place) => (
        <PlaceCard key={place.id} place={place} />
      ))}
    </div>
  );
}
