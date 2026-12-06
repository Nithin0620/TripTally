'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Loader2 } from 'lucide-react';
import ErrorState from '@/components/ui/ErrorState';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { INDIA_CENTER, MAPBOX_STYLE } from '@/lib/mapbox';

type FamousPlace = {
  name: string;
  description: string;
  coordinates: [number, number];
};

export default function MapBoxMap() {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const [mapError, setMapError] = useState('');
  const [mapReady, setMapReady] = useState(false);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [placesError, setPlacesError] = useState('');
  const router = useRouter();

  useEffect(() => {
    if (!mapContainerRef.current) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    const initMap = async () => {
      const mapboxModule: any = await import('mapbox-gl');
      const mapboxgl = mapboxModule.default || mapboxModule;

      const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

      if (!token) {
        setMapError('Mapbox is not configured. Add NEXT_PUBLIC_MAPBOX_TOKEN to your environment variables.');
        return;
      }

      if (!token.startsWith('pk.')) {
        setMapError(
          'The Mapbox token is invalid. Use a public token (pk.*) in NEXT_PUBLIC_MAPBOX_TOKEN.'
        );
        return;
      }

      mapboxgl.accessToken = token;

      let map: any;
      try {
        map = new mapboxgl.Map({
          container: mapContainerRef.current,
          style: MAPBOX_STYLE,
          center: INDIA_CENTER,
          zoom: 4,
          attributionControl: false,
        });
      } catch {
        setMapError(
          'Mapbox failed to initialize. Verify that NEXT_PUBLIC_MAPBOX_TOKEN is a valid public token (pk.*).'
        );
        return;
      }

      if (cancelled) {
        map.remove();
        return;
      }

      mapRef.current = map;

      map.addControl(
        new mapboxgl.NavigationControl({ showCompass: true, showZoom: true }),
        'top-right'
      );
      map.addControl(new mapboxgl.FullscreenControl(), 'top-right');

      let markers: any[] = [];

      const addMarkers = async () => {
        setPlacesLoading(true);
        setPlacesError('');

        try {
          const response = await fetch('/api/explore/famous-places', { cache: 'no-store' });

          if (!response.ok) {
            throw new Error('Failed to load famous places');
          }

          const data = (await response.json()) as { places?: FamousPlace[] };
          const places = (data.places || []).filter(
            (place) =>
              place &&
              place.name &&
              place.description &&
              place.coordinates &&
              place.coordinates.length === 2
          );

          markers = places.map((place) => {
            const markerElement = document.createElement('div');
            markerElement.className = 'triptally-map-marker cursor-pointer';

            const popupContent = document.createElement('div');
            popupContent.className = 'triptally-map-popup';

            const title = document.createElement('h3');
            title.className = 'triptally-map-popup-title';
            title.textContent = place.name;

            const description = document.createElement('p');
            description.className = 'triptally-map-popup-description';
            description.textContent = place.description;

            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'triptally-map-popup-button';
            button.textContent = 'Explore';
            button.addEventListener('click', () => {
              const slug = place.name
                .toLowerCase()
                .replace(/[^a-z0-9\s-]/g, '')
                .replace(/\s+/g, '-');
              router.push(`/explore/${slug}`);
            });

            const closeButton = document.createElement('button');
            closeButton.type = 'button';
            closeButton.className = 'triptally-map-popup-close';
            closeButton.textContent = '✕';
            closeButton.addEventListener('click', (event) => {
              event.stopPropagation();
              popup.remove();
              isPinned = false;
            });

            popupContent.appendChild(closeButton);
            popupContent.appendChild(title);
            popupContent.appendChild(description);
            popupContent.appendChild(button);

            const popup = new mapboxgl.Popup({
              closeButton: false,
              closeOnClick: false,
              offset: 30,
              anchor: 'top',
            }).setDOMContent(popupContent);

            const marker = new mapboxgl.Marker({ element: markerElement, anchor: 'center' })
              .setLngLat(place.coordinates)
              .addTo(map);

            let hoverTimeout: NodeJS.Timeout | null = null;
            let isPinned = false;

            markerElement.addEventListener('mouseenter', () => {
              if (hoverTimeout) clearTimeout(hoverTimeout);
              popup.setLngLat(place.coordinates).addTo(map);
            });

            markerElement.addEventListener('mouseleave', () => {
              hoverTimeout = setTimeout(() => {
                if (!isPinned) {
                  popup.remove();
                }
              }, 100);
            });

            markerElement.addEventListener('click', () => {
              if (hoverTimeout) clearTimeout(hoverTimeout);
              isPinned = true;
              popup.setLngLat(place.coordinates).addTo(map);
            });

            popup.getElement()?.addEventListener('mouseenter', () => {
              if (hoverTimeout) clearTimeout(hoverTimeout);
            });

            popup.getElement()?.addEventListener('mouseleave', () => {
              hoverTimeout = setTimeout(() => {
                if (!isPinned) {
                  popup.remove();
                }
              }, 100);
            });

            return marker;
          });
        } catch (error) {
          console.error('Failed to load map markers:', error);
          if (!cancelled) {
            setPlacesError('Destination markers could not be loaded.');
          }
        } finally {
          if (!cancelled) setPlacesLoading(false);
        }
      };

      map.on('load', () => {
        if (cancelled) return;
        setMapReady(true);
        void addMarkers();
      });

      return () => {
        markers.forEach((marker) => marker.remove());
        map.remove();
        mapRef.current = null;
      };
    };

    void initMap().then((maybeCleanup) => {
      if (cancelled) {
        maybeCleanup?.();
        return;
      }
      cleanup = maybeCleanup;
    });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [router]);

  if (mapError) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-3xl border border-brand-ink/10 bg-white/80 p-6">
        <ErrorState
          title="Map unavailable"
          message={mapError}
          actionLabel="Explore destinations"
          actionHref="/explore"
          className="w-full max-w-xl"
        />
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden rounded-3xl border border-brand-ink/10 shadow-neu">
      <div ref={mapContainerRef} className="h-full w-full" />

      {!mapReady && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-brand-bg-soft/70 backdrop-blur-[2px]">
          <LoadingSpinner fullScreen={false} text="Loading map..." />
        </div>
      )}

      {placesLoading && mapReady && (
        <div className="pointer-events-none absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-brand-ink/10 bg-white/90 px-3.5 py-2 text-xs font-semibold text-brand-muted shadow-neu-sm backdrop-blur-md">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-orange" />
          Loading destinations...
        </div>
      )}

      {placesError && mapReady && (
        <div
          role="alert"
          className="absolute bottom-4 left-4 right-4 flex items-start gap-2 rounded-xl border border-rose-200/80 bg-white/95 px-3.5 py-2.5 text-xs font-medium text-rose-700 shadow-neu backdrop-blur-md sm:right-auto sm:max-w-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{placesError}</span>
        </div>
      )}
    </div>
  );
}
