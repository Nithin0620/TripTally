'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  Compass,
  Database,
  Globe,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import CategorySection from '@/components/explore/CategorySection';
import PlaceCard from '@/components/explore/PlaceCard';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import ErrorState from '@/components/ui/ErrorState';
import LoadingState from '@/components/ui/LoadingState';
import Skeleton from '@/components/ui/Skeleton';
import { ExploreCategory, Place, PlacesApiResponse, SearchApiResponse } from '@/types';

interface AutocompleteDbMatch {
  id: string;
  name: string;
  state: string;
  category: string;
  hero_image: string;
  avg_budget: string;
  travel_duration: string;
}

interface AutocompleteExternalSuggestion {
  name: string;
  subtitle: string;
  source: 'google' | 'mapbox' | 'wikipedia';
}

export default function ExplorePage() {
  const router = useRouter();
  const [categories, setCategories] = useState<ExploreCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [generatingPlaceName, setGeneratingPlaceName] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<Place[]>([]);
  const [searchMessage, setSearchMessage] = useState('');
  const [searchError, setSearchError] = useState('');
  const [searchSource, setSearchSource] = useState<'database' | 'ai' | null>(null);
  const [searched, setSearched] = useState(false);

  // Live autocomplete state
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveOpen, setLiveOpen] = useState(false);
  const [dbMatches, setDbMatches] = useState<AutocompleteDbMatch[]>([]);
  const [externalSuggestions, setExternalSuggestions] = useState<AutocompleteExternalSuggestion[]>([]);
  const searchWrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadCategories = async () => {
      setLoading(true);
      setCategoriesError('');

      try {
        const response = await fetch('/api/explore/categories', { cache: 'no-store' });
        if (!response.ok) throw new Error('Failed to fetch categories');
        const data = (await response.json()) as ExploreCategory[];
        if (!cancelled) setCategories(data);
      } catch (error) {
        console.error('Failed to load categories:', error);
        if (!cancelled) {
          setCategoriesError(
            'We could not load the destination atlas right now. Check your connection and try again.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadCategories();

    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  // Close live dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchWrapperRef.current &&
        !searchWrapperRef.current.contains(event.target as Node)
      ) {
        setLiveOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced live autocomplete as user types
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setDbMatches([]);
      setExternalSuggestions([]);
      setLiveLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLiveLoading(true);
      try {
        const response = await fetch(
          `/api/explore/autocomplete?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (!response.ok) return;
        const data = (await response.json()) as {
          dbMatches?: AutocompleteDbMatch[];
          externalSuggestions?: AutocompleteExternalSuggestion[];
        };
        setDbMatches(data.dbMatches || []);
        setExternalSuggestions(data.externalSuggestions || []);
        setLiveOpen(true);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          console.error('Autocomplete error:', err);
        }
      } finally {
        setLiveLoading(false);
      }
    }, 240);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const executeSearch = async (queryOverride?: string, expectAi = false) => {
    const trimmedQuery = (queryOverride ?? searchQuery).trim();
    setSearchError('');
    setSearched(true);
    setLiveOpen(false);

    if (trimmedQuery.length < 2) {
      setSearchResults([]);
      setSearchSource(null);
      setSearchMessage('');
      setSearchError('Please enter at least 2 characters to search.');
      return;
    }

    setSearchQuery(trimmedQuery);
    setSearchLoading(true);
    setGeneratingPlaceName(expectAi ? trimmedQuery : null);
    setSearchMessage('');
    setSearchResults([]);
    setSearchSource(null);

    try {
      const response = await fetch(`/api/explore/search?q=${encodeURIComponent(trimmedQuery)}`);
      const data = (await response.json()) as SearchApiResponse;

      if (!response.ok || !data.success) {
        setSearchError(data.error || 'Search failed. Please try again.');
        return;
      }

      setSearchResults(data.data || []);
      setSearchSource(data.source || null);
      setSearchMessage(
        data.message || (data.data?.length ? 'Search complete.' : 'No places found.')
      );
      if (data.source === 'ai' && (data.data?.length ?? 0) > 0) {
        setReloadToken((token) => token + 1);
      }
    } catch (error) {
      console.error('Search failed:', error);
      setSearchError('Search failed. Please try again.');
    } finally {
      setSearchLoading(false);
      setGeneratingPlaceName(null);
    }
  };

  const navigateToGeneratePlace = (name: string) => {
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-');
    setLiveOpen(false);
    router.push(`/explore/${slug}`);
  };

  const handleSearch = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchError('Please enter at least 2 characters to search.');
      setSearched(true);
      return;
    }
    const hasDbMatch = dbMatches.some(
      (item) => item.name.toLowerCase().includes(trimmed.toLowerCase())
    );
    if (!hasDbMatch && dbMatches.length === 0) {
      navigateToGeneratePlace(trimmed);
      return;
    }
    await executeSearch(trimmed, false);
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSearchResults([]);
    setSearchMessage('');
    setSearchError('');
    setSearchSource(null);
    setSearched(false);
    setDbMatches([]);
    setExternalSuggestions([]);
    setLiveOpen(false);
    setGeneratingPlaceName(null);
  };

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
      <section className="mb-10 border-b border-brand-ink/10 pb-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-brand-orange/25 bg-brand-orange/10 px-3.5 py-1 text-xs font-bold text-brand-accent-hover">
              <Compass className="h-3.5 w-3.5" />
              <span>Curated Destination Atlas</span>
            </div>
            <h1 className="font-serif-display text-3xl leading-tight text-brand-ink tracking-tight sm:text-5xl">
              Explore Extraordinary Places
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-brand-muted sm:text-base">
              From alpine mountain passes to secluded coastal retreats. Search any destination
              worldwide — instant from our atlas or generated live with AI and real photos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="secondary"
              href="/map"
              className="gap-1.5 px-4 py-2.5 text-xs"
            >
              <MapPin className="h-4 w-4 text-brand-orange" />
              <span>Explore Map</span>
            </Button>
            <Button variant="primary" href="/ai-planner" className="gap-1.5 px-4 py-2.5 text-xs">
              <Sparkles className="h-4 w-4 text-brand-star" />
              <span>Plan Trip with AI</span>
            </Button>
          </div>
        </div>

        {/* ── Search Bar ── */}
        <div className="mt-10" ref={searchWrapperRef}>
          <form onSubmit={handleSearch}>
            <div className="relative flex items-center gap-2 rounded-2xl border border-brand-ink/10 bg-white px-3 py-2 shadow-neu transition-shadow focus-within:shadow-neu-lg focus-within:border-brand-orange/40">
              {/* Icon */}
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-orange/10">
                {liveLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-brand-orange" />
                ) : (
                  <Search className="h-4 w-4 text-brand-orange" />
                )}
              </div>

              {/* Input */}
              <input
                value={searchQuery}
                onFocus={() => {
                  if (searchQuery.trim().length >= 2) setLiveOpen(true);
                }}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  if (event.target.value.trim().length >= 2) {
                    setLiveOpen(true);
                  } else {
                    setLiveOpen(false);
                  }
                }}
                placeholder="Search any destination worldwide — Zermatt, Kyoto, Amalfi..."
                className="min-w-0 flex-1 bg-transparent py-1.5 text-sm font-medium text-brand-ink outline-none placeholder:text-brand-light"
              />

              {/* Clear */}
              {searchQuery && (
                <button
                  type="button"
                  onClick={clearSearch}
                  aria-label="Clear"
                  className="shrink-0 rounded-lg p-1.5 text-brand-light transition hover:bg-brand-ink/5 hover:text-brand-ink"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}

              {/* Divider */}
              <span className="hidden h-5 w-px shrink-0 bg-brand-ink/12 sm:block" />

              {/* Submit */}
              <button
                type="submit"
                disabled={searchLoading}
                className="hidden shrink-0 items-center gap-2 rounded-xl bg-brand-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-ink/85 disabled:opacity-60 sm:flex"
              >
                {searchLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Search className="h-3.5 w-3.5" />
                )}
                <span>{searchLoading ? 'Searching…' : 'Search Atlas'}</span>
              </button>

              {/* Mobile submit */}
              <button
                type="submit"
                disabled={searchLoading}
                aria-label="Search"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-ink text-white transition hover:bg-brand-ink/85 disabled:opacity-60 sm:hidden"
              >
                {searchLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
              </button>

              {/* Live dropdown */}
              {liveOpen && searchQuery.trim().length >= 2 && (
                <div className="absolute left-0 right-0 top-full z-40 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-brand-ink/10 bg-white p-2 shadow-card-hover">
                  {liveLoading && !dbMatches.length && !externalSuggestions.length ? (
                    <div className="flex items-center gap-2.5 px-3 py-4 text-xs font-medium text-brand-muted">
                      <Loader2 className="h-4 w-4 animate-spin text-brand-orange" />
                      <span>Searching atlas & worldwide places…</span>
                    </div>
                  ) : (
                    <>
                      {dbMatches.length > 0 && (
                        <div className="mb-1">
                          <p className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-brand-emerald">
                            <Database className="h-3 w-3" />
                            Instant from Atlas
                          </p>
                          {dbMatches.map((match) => {
                            const slug = match.name.toLowerCase().replace(/\s+/g, '-');
                            return (
                              <Link
                                key={match.id}
                                href={`/explore/${slug}`}
                                onClick={() => setLiveOpen(false)}
                                className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition hover:bg-brand-bg-soft"
                              >
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-brand-ink">{match.name}</p>
                                  <p className="truncate text-xs text-brand-muted">{match.state} · {match.category}</p>
                                </div>
                                <span className="shrink-0 rounded-full bg-brand-emerald/10 px-2.5 py-0.5 text-[10px] font-bold text-brand-emerald">
                                  Instant
                                </span>
                              </Link>
                            );
                          })}
                        </div>
                      )}

                      {externalSuggestions.length > 0 && (
                        <div>
                          <p className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-brand-accent-hover">
                            <Globe className="h-3 w-3" />
                            Generate Live with AI
                          </p>
                          {externalSuggestions.map((suggestion) => (
                            <button
                              key={`${suggestion.source}-${suggestion.name}`}
                              type="button"
                              onClick={() => navigateToGeneratePlace(suggestion.name)}
                              className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-brand-orange/8"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-brand-ink">{suggestion.name}</p>
                                <p className="truncate text-xs text-brand-muted">{suggestion.subtitle}</p>
                              </div>
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-star/20 px-2.5 py-0.5 text-[10px] font-bold text-brand-ink">
                                <Sparkles className="h-3 w-3 text-brand-accent-hover" />
                                AI Guide
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {!liveLoading && dbMatches.length === 0 && externalSuggestions.length === 0 && (
                        <button
                          type="button"
                          onClick={() => navigateToGeneratePlace(searchQuery.trim())}
                          className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-brand-orange/8"
                        >
                          <div>
                            <p className="text-sm font-semibold text-brand-ink">
                              Generate &ldquo;{searchQuery.trim()}&rdquo; with AI
                            </p>
                            <p className="text-xs text-brand-muted">
                              Not in atlas yet — create a custom guide with real photos
                            </p>
                          </div>
                          <Sparkles className="h-4 w-4 shrink-0 text-brand-orange" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </form>

          {/* AI generation in-progress banner */}
          {searchLoading && (
            <div className="mt-3 flex items-center gap-3 rounded-xl border border-brand-orange/20 bg-brand-orange/8 px-4 py-3 text-xs">
              <Sparkles className="h-4 w-4 shrink-0 animate-pulse text-brand-accent-hover" />
              <div>
                <span className="font-semibold text-brand-accent-hover">
                  {generatingPlaceName ? `Generating "${generatingPlaceName}"…` : 'Searching…'}
                </span>
                <span className="ml-1.5 text-brand-muted">
                  AI is building a destination guide with real photos and saving it to the atlas.
                </span>
              </div>
            </div>
          )}

          {/* Error */}
          {searchError && (
            <div
              role="alert"
              className="mt-3 flex items-center gap-2 rounded-xl border border-rose-200/80 bg-rose-50/70 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{searchError}</span>
            </div>
          )}

          {/* Source badge */}
          {searchMessage && searchResults.length > 0 && (
            <div
              className={`mt-3 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                searchSource === 'ai'
                  ? 'border-brand-orange/25 bg-brand-orange/10 text-brand-accent-hover'
                  : 'border-brand-emerald/25 bg-brand-emerald/10 text-brand-emerald'
              }`}
            >
              {searchSource === 'ai' ? (
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Database className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{searchSource === 'ai' ? `AI Generated: ${searchMessage}` : searchMessage}</span>
            </div>
          )}

          {/* Results grid */}
          {searchResults.length > 0 && (
            <div className="mt-6 border-t border-brand-ink/8 pt-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-brand-ink">
                  Search Results ({searchResults.length})
                </h3>
                <button
                  type="button"
                  onClick={clearSearch}
                  className="text-xs font-semibold text-brand-muted transition-colors hover:text-brand-ink"
                >
                  Clear search
                </button>
              </div>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {searchResults.map((place) => (
                  <PlaceCard key={place.id} place={place} isAI={searchSource === 'ai'} />
                ))}
              </div>
            </div>
          )}

          {searched && !searchLoading && !searchError && searchResults.length === 0 && (
            <EmptyState
              className="mt-6"
              icon={<Search className="h-6 w-6 text-brand-orange" />}
              title="No destinations found"
              description="Try a broader destination name, or explore the curated collections below."
              actionLabel="Clear search"
              onAction={clearSearch}
            />
          )}
        </div>
      </section>

      {loading ? (
        <div className="space-y-12">
          {[1, 2].map((section) => (
            <div key={section} className="space-y-5">
              <Skeleton className="h-9 w-48" />
              <LoadingState variant="cards" count={4} />
            </div>
          ))}
        </div>
      ) : categoriesError ? (
        <ErrorState
          title="Destination atlas unavailable"
          message={categoriesError}
          onRetry={() => setReloadToken((token) => token + 1)}
        />
      ) : categories.length === 0 ? (
        <EmptyState
          title="No destinations available yet"
          description="Explore the interactive map or search for a destination directly while we add more curated places."
          actionLabel="Open Map Explorer"
          actionHref="/map"
          secondaryActionLabel="Plan with AI"
          secondaryActionHref="/ai-planner"
        />
      ) : (
        <div className="space-y-12">
          {categories.map((categoryData) => (
            <CategorySection
              key={categoryData.category}
              category={categoryData.category}
              places={categoryData.places}
              hasMore={categoryData.hasMore}
              onLoadMore={async (category, offset) => {
                const response = await fetch(
                  `/api/explore/places?category=${encodeURIComponent(category)}&offset=${offset}`
                );
                if (!response.ok) {
                  return { places: [], hasMore: false };
                }

                const payload = (await response.json()) as PlacesApiResponse;
                if (!payload.success) {
                  return { places: [], hasMore: false };
                }

                return {
                  places: payload.data || [],
                  hasMore: payload.pagination?.hasMore ?? false,
                };
              }}
            />
          ))}
        </div>
      )}

      <section className="mt-20 flex flex-col items-center justify-between gap-8 rounded-3xl border border-brand-ink/10 bg-white/90 p-8 shadow-warm-bar backdrop-blur-md md:flex-row sm:p-12">
        <div className="max-w-xl">
          <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-brand-accent-hover">
            Personalized Travel Generation
          </span>
          <h2 className="font-serif-display text-2xl text-brand-ink tracking-tight sm:text-3xl">
            Ready to turn inspiration into an itinerary?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-brand-muted">
            Our AI planner takes your chosen destination, budget, and travel dates to generate an
            optimized route with real-time expense calculations.
          </p>
        </div>
        <div className="flex w-full shrink-0 flex-col gap-3 sm:flex-row md:w-auto">
          <Button variant="primary" href="/ai-planner" className="gap-2 px-6 py-3 text-xs">
            <Sparkles className="h-4 w-4 text-brand-star" />
            <span>Generate Itinerary</span>
          </Button>
          <Button variant="secondary" href="/dashboard" className="px-6 py-3 text-xs">
            <span>Go to My Trips</span>
            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Button>
        </div>
      </section>
    </main>
  );
}
