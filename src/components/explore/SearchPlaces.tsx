'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Database, Loader2, Search, Sparkles } from 'lucide-react';
import EmptyState from '@/components/ui/EmptyState';
import ErrorState from '@/components/ui/ErrorState';
import { Place, SearchApiResponse } from '@/types';
import PlaceCard from './PlaceCard';

interface SearchPlacesProps {
  onSearchResults?: (places: Place[]) => void;
}

export default function SearchPlaces({ onSearchResults }: SearchPlacesProps) {
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<Place[]>([]);
  const [source, setSource] = useState<'database' | 'ai' | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async (event: React.FormEvent) => {
    event.preventDefault();

    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      setError('Please enter a search query.');
      return;
    }

    if (trimmedQuery.length < 2) {
      setError('Search query must be at least 2 characters.');
      return;
    }

    setIsSearching(true);
    setError('');
    setMessage('');
    setResults([]);

    try {
      const response = await fetch(`/api/explore/search?q=${encodeURIComponent(trimmedQuery)}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = (await response.json()) as { error?: string };
        throw new Error(errorData.error || 'Search failed');
      }

      const data = (await response.json()) as SearchApiResponse;

      if (!data.success) {
        setError(data.error || 'Search failed');
        setResults([]);
      } else {
        setResults(data.data || []);
        setSource(data.source || null);
        setMessage(data.message || '');
        setHasSearched(true);

        if (onSearchResults) {
          onSearchResults(data.data || []);
        }
      }
    } catch (searchError) {
      const errorMessage =
        searchError instanceof Error ? searchError.message : 'An unexpected error occurred';
      setError(errorMessage);
      console.error('[SearchPlaces] Error:', searchError);
    } finally {
      setIsSearching(false);
    }
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setError('');
    setMessage('');
    setHasSearched(false);
    setSource(null);
  };

  return (
    <section className="bg-gradient-to-br from-white via-brand-bg-soft to-brand-bg py-8 md:py-10">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-6"
        >
          <h2 className="mb-2 font-serif-display text-3xl text-brand-ink md:text-4xl">
            Discover Your Next Adventure
          </h2>
          <p className="text-sm text-brand-muted">
            Search for any place in India. If it is not in the atlas yet, our AI can generate a
            detailed guide for you.
          </p>
        </motion.div>

        <motion.form
          onSubmit={handleSearch}
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="mb-6"
        >
          <div className="relative">
            <div className="absolute left-4 top-1/2 -translate-y-1/2">
              <Search className="h-5 w-5 text-brand-light" />
            </div>
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search attractions, cities, places..."
              disabled={isSearching}
              className="w-full rounded-full border border-brand-ink/12 bg-white py-3.5 pl-12 pr-28 text-sm font-medium text-brand-ink shadow-neu-sm transition placeholder:text-brand-light focus:border-brand-orange focus:outline-none focus:ring-2 focus:ring-brand-orange/20 disabled:opacity-50 md:py-4"
            />
            <button
              type="submit"
              disabled={isSearching}
              className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-2 rounded-full bg-brand-ink px-5 py-2 text-sm font-semibold text-white transition-all duration-300 hover:bg-brand-ink/90 disabled:opacity-50"
            >
              {isSearching ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="hidden sm:inline">Searching...</span>
                </>
              ) : (
                <span className="hidden sm:inline">Search</span>
              )}
            </button>
          </div>
        </motion.form>

        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-6"
            >
              <ErrorState
                title="Search failed"
                message={error}
                actionLabel="Browse atlas"
                actionHref="/explore"
                className="p-5"
              />
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {message && !error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-6 flex items-start gap-2.5 rounded-xl border border-brand-orange/25 bg-brand-orange/10 p-3.5"
            >
              {source === 'ai' ? (
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent-hover" />
              ) : (
                <Database className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent-hover" />
              )}
              <p className="text-sm font-medium text-brand-ink">{message}</p>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {hasSearched && results.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.6 }}
              className="mb-8"
            >
              <div className="mb-5 flex items-center justify-between gap-3">
                <h3 className="text-xl font-bold text-brand-ink">
                  {results.length} Result{results.length !== 1 ? 's' : ''} Found
                </h3>
                <button
                  type="button"
                  onClick={handleClear}
                  className="text-sm font-medium text-brand-muted transition-colors hover:text-brand-ink"
                >
                  Clear search
                </button>
              </div>

              <motion.div
                className="grid grid-cols-1 gap-6 sm:grid-cols-2"
                initial="hidden"
                animate="visible"
                variants={{
                  visible: { transition: { staggerChildren: 0.1 } },
                  hidden: {},
                }}
              >
                {results.map((place, idx) => (
                  <motion.div
                    key={place.id}
                    variants={{
                      hidden: { opacity: 0, y: 20 },
                      visible: { opacity: 1, y: 0 },
                    }}
                    transition={{ duration: 0.5 }}
                  >
                    <div className="relative">
                      {source === 'ai' && idx === 0 && (
                        <div className="absolute -right-2 -top-2 z-10 inline-flex items-center gap-1 rounded-full bg-brand-star px-3 py-1 text-xs font-semibold text-brand-ink shadow-neu-sm">
                          <Sparkles className="h-3 w-3" />
                          AI Generated
                        </div>
                      )}
                      <PlaceCard place={place} isAI={source === 'ai'} />
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {hasSearched && results.length === 0 && !error && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="mb-8"
            >
              <EmptyState
                icon={<Search className="h-6 w-6 text-brand-orange" />}
                title="No places found"
                description="No places are available for your search. Try a different query or clear the search."
                actionLabel="Start over"
                onAction={handleClear}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {!hasSearched && results.length === 0 && !error && (
          <EmptyState
            icon={<Search className="h-6 w-6 text-brand-orange" />}
            title="Search the atlas"
            description="Enter a location name to search for travel destinations."
            actionLabel="Browse curated places"
            actionHref="/explore"
          />
        )}
      </div>
    </section>
  );
}
