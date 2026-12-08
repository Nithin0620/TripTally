'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Clock,
  Loader2,
  MapPin,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import ErrorState from '@/components/ui/ErrorState';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { INDIA_CENTER, MAPBOX_STYLE } from '@/lib/mapbox';

type MapPlace = {
  name: string;
  description: string;
  coordinates: [number, number];
  state?: string;
  category?: string;
  hero_image?: string;
  avg_budget?: string;
  travel_duration?: string;
  source?: string;
};

function toExploreSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

export default function MapBoxMap() {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const [mapError, setMapError] = useState('');
  const [mapReady, setMapReady] = useState(false);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [placesError, setPlacesError] = useState('');
  const [placeCount, setPlaceCount] = useState(0);
  const [hoveredPlace, setHoveredPlace] = useState<MapPlace | null>(null);
  const [resolvedHoverImage, setResolvedHoverImage] = useState<string | null>(null);
  const [hoverImageLoading, setHoverImageLoading] = useState(false);

  const router = useRouter();

  // Lazily resolve a real photo if the hovered place doesn't have one yet
  useEffect(() => {
    if (!hoveredPlace) {
      setResolvedHoverImage(null);
      setHoverImageLoading(false);
      return;
    }

    if (hoveredPlace.hero_image) {
      setResolvedHoverImage(hoveredPlace.hero_image);
      setHoverImageLoading(false);
      return;
    }

    let cancelled = false;
    setResolvedHoverImage(null);
    setHoverImageLoading(true);

    fetch(`/api/explore/place-image?q=${encodeURIComponent(hoveredPlace.name)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { url?: string | null } | null) => {
        if (!cancelled) {
          setResolvedHoverImage(data?.url || null);
        }
      })
      .catch(() => {
        if (!cancelled) setResolvedHoverImage(null);
      })
      .finally(() => {
        if (!cancelled) setHoverImageLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [hoveredPlace]);

  const navigateToExplore = (placeName: string) => {
    router.push(`/explore/${toExploreSlug(placeName)}`);
  };

  useEffect(() => {
    if (!mapContainerRef.current) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    const initMap = async () => {
      const mapboxModule: any = await import('mapbox-gl');
      const mapboxgl = mapboxModule.default || mapboxModule;

      const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

      if (!token) {
        setMapError(
          'Mapbox is not configured. Add NEXT_PUBLIC_MAPBOX_TOKEN to your environment variables.'
        );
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
        'bottom-right'
      );
      map.addControl(new mapboxgl.FullscreenControl(), 'bottom-right');

      let markers: any[] = [];

      const addMarkers = async () => {
        setPlacesLoading(true);
        setPlacesError('');

        try {
          const response = await fetch('/api/explore/famous-places', { cache: 'no-store' });

          if (!response.ok) {
            throw new Error('Failed to load places');
          }

          const data = (await response.json()) as { places?: MapPlace[] };
          const places = (data.places || []).filter(
            (place) =>
              place &&
              place.name &&
              place.coordinates &&
              place.coordinates.length === 2
          );

          if (!cancelled) {
            setPlaceCount(places.length);
          }

          markers = places.map((place) => {
            const markerElement = document.createElement('div');
            markerElement.className = 'triptally-map-marker cursor-pointer';
            markerElement.style.width = '20px';
            markerElement.style.height = '20px';
            markerElement.style.borderRadius = '9999px';
            markerElement.style.backgroundColor =
              place.source === 'ai' ? '#f59e0b' : '#ff6b35';
            markerElement.style.border = '3px solid #ffffff';
            markerElement.style.boxShadow = '0 4px 12px rgba(26, 20, 24, 0.35)';
            markerElement.title = place.name;

            const marker = new mapboxgl.Marker({ element: markerElement, anchor: 'center' })
              .setLngLat(place.coordinates)
              .addTo(map);

            markerElement.addEventListener('mouseenter', () => {
              if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
              setHoveredPlace(place);
            });

            markerElement.addEventListener('mouseleave', () => {
              if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
              hoverTimeoutRef.current = setTimeout(() => {
                setHoveredPlace((current) =>
                  current?.name === place.name ? null : current
                );
              }, 2000);
            });

            markerElement.addEventListener('click', (event: MouseEvent) => {
              event.stopPropagation();
              router.push(`/explore/${toExploreSlug(place.name)}`);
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

      map.on('click', () => {
        setHoveredPlace(null);
      });

      return () => {
        if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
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
        <div className="pointer-events-none absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-brand-ink/10 bg-white/95 px-3.5 py-2 text-xs font-semibold text-brand-muted shadow-neu-sm backdrop-blur-md">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-orange" />
          Loading destinations...
        </div>
      )}

      {!placesLoading && mapReady && placeCount > 0 && (
        <div className="pointer-events-none absolute left-4 top-4 inline-flex items-center gap-2 rounded-full border border-brand-ink/10 bg-white/95 px-3.5 py-1.5 text-xs font-bold text-brand-ink shadow-neu-sm backdrop-blur-md">
          <MapPin className="h-3.5 w-3.5 text-brand-orange" />
          <span>{placeCount} Destinations Pinned</span>
        </div>
      )}

      {/* Rich Hover Modal Card (Top-Right) */}
      <AnimatePresence>
        {hoveredPlace && (
          <motion.div
            key={hoveredPlace.name}
            initial={{ opacity: 0, x: 14, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 10, y: -4, scale: 0.97 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onMouseEnter={() => {
              if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
            }}
            onMouseLeave={() => {
              if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
              hoverTimeoutRef.current = setTimeout(() => {
                setHoveredPlace(null);
              }, 2000);
            }}
            onClick={() => navigateToExplore(hoveredPlace.name)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                navigateToExplore(hoveredPlace.name);
              }
            }}
            className="absolute left-4 right-4 top-4 z-30 cursor-pointer overflow-hidden rounded-3xl border border-white/60 bg-white/95 shadow-2xl ring-1 ring-brand-ink/10 backdrop-blur-xl transition-all hover:ring-brand-orange/40 sm:left-auto sm:w-[340px]"
          >
            <div className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-brand-bg-soft via-brand-sand/40 to-brand-bg-mid">
              <button
                type="button"
                aria-label="Close destination preview"
                onClick={(e) => {
                  e.stopPropagation();
                  setHoveredPlace(null);
                }}
                className="absolute right-3 top-3 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-brand-ink/55 text-white backdrop-blur-md transition hover:bg-brand-ink/80"
              >
                <X className="h-3.5 w-3.5" />
              </button>
              {hoverImageLoading ? (
                <div className="flex h-full w-full animate-pulse items-center justify-center bg-brand-bg-mid/70">
                  <Loader2 className="h-5 w-5 animate-spin text-brand-orange" />
                </div>
              ) : resolvedHoverImage ? (
                <img
                  src={resolvedHoverImage}
                  alt={hoveredPlace.name}
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-brand-muted">
                  <MapPin className="h-7 w-7 text-brand-orange/70" />
                  <span className="text-[11px] font-semibold">Destination Preview</span>
                </div>
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-brand-ink/85 via-brand-ink/20 to-transparent" />

              <div className="absolute left-3.5 top-3.5 flex items-center gap-1.5">
                {hoveredPlace.category && (
                  <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-ink shadow-sm backdrop-blur-sm">
                    {hoveredPlace.category}
                  </span>
                )}
                {hoveredPlace.source === 'ai' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-star px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-brand-ink shadow-sm">
                    <Sparkles className="h-2.5 w-2.5" />
                    AI
                  </span>
                )}
              </div>

              <div className="absolute inset-x-4 bottom-3 text-white">
                <h3 className="font-serif-display text-xl font-bold leading-tight drop-shadow-sm">
                  {hoveredPlace.name}
                </h3>
                {hoveredPlace.state && (
                  <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-white/85">
                    <MapPin className="h-3 w-3 text-brand-star" />
                    <span>{hoveredPlace.state}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-3 p-4">
              {hoveredPlace.description && (
                <p className="line-clamp-2 text-xs leading-relaxed text-brand-muted">
                  {hoveredPlace.description}
                </p>
              )}

              {(hoveredPlace.avg_budget || hoveredPlace.travel_duration) && (
                <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-brand-ink">
                  {hoveredPlace.avg_budget && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-bg-soft px-2.5 py-1">
                      <Wallet className="h-3 w-3 text-brand-orange" />
                      {hoveredPlace.avg_budget}
                    </span>
                  )}
                  {hoveredPlace.travel_duration && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-bg-soft px-2.5 py-1">
                      <Clock className="h-3 w-3 text-brand-emerald" />
                      {hoveredPlace.travel_duration}
                    </span>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between rounded-2xl bg-brand-ink px-4 py-2.5 text-xs font-bold text-white transition hover:bg-brand-orange">
                <span>Explore Destination Guide</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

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
