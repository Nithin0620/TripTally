'use client';

import { useCallback, useEffect, useState } from 'react';
import { Calendar, MapPin, Plus } from 'lucide-react';
import { activitiesApi } from '@/lib/api/activities';
import { tripsApi } from '@/lib/api/trips';
import { Trip } from '@/types';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import ErrorState from '@/components/ui/ErrorState';
import LoadingState from '@/components/ui/LoadingState';
import Modal from '@/components/ui/Modal';

interface AddToTripModalProps {
  isOpen: boolean;
  onClose: () => void;
  placeName: string;
  location?: string;
  description?: string;
  showToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

export default function AddToTripModal({
  isOpen,
  onClose,
  placeName,
  location,
  description,
  showToast,
}: AddToTripModalProps) {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTripId, setSelectedTripId] = useState('');
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState(description || '');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadTrips = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    setTrips([]);

    const response = await tripsApi.getTrips();

    if (response.error) {
      setLoadError(response.error);
      setLoading(false);
      return;
    }

    const loadedTrips = response.data?.trips || [];
    setTrips(loadedTrips);

    if (loadedTrips.length > 0) {
      const firstTrip = loadedTrips[0];
      setSelectedTripId(firstTrip.id);
      setDate(firstTrip.start_date);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    if (isOpen) {
      void loadTrips();
    }
  }, [isOpen, loadTrips]);

  const handleTripChange = (tripId: string) => {
    setSelectedTripId(tripId);
    const found = trips.find((trip) => trip.id === tripId);
    if (found) {
      setDate(found.start_date);
    }
  };

  const selectedTrip = trips.find((trip) => trip.id === selectedTripId);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!selectedTripId) {
      showToast('Please select a trip', 'error');
      return;
    }

    if (!date) {
      showToast('Please select a date', 'error');
      return;
    }

    try {
      setSubmitting(true);
      const response = await activitiesApi.createActivity({
        trip_id: selectedTripId,
        title: placeName,
        activity_date: date,
        location: location || undefined,
        notes: notes ? notes.trim() : undefined,
      });

      if (response.error) {
        showToast(response.error, 'error');
      } else {
        showToast(`Added ${placeName} to ${selectedTrip?.title || 'your trip'}!`, 'success');
        onClose();
      }
    } catch {
      showToast('Failed to add place to trip', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add to Itinerary"
      subtitle={`Schedule ${placeName} into a trip`}
      size="sm"
    >
      {loading ? (
        <LoadingState variant="inline" text="Loading your trips..." />
      ) : loadError ? (
        <ErrorState
          title="Could not load your trips"
          message={loadError}
          onRetry={() => void loadTrips()}
          className="border-0 bg-transparent p-4 shadow-none"
        />
      ) : trips.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-6 w-6 text-brand-orange" />}
          title="No active trips found"
          description="Create a trip first from your dashboard before adding individual activities."
          actionLabel="Go to Dashboard"
          actionHref="/dashboard"
          className="border-0 bg-transparent p-4 shadow-none"
        />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="add-to-trip-select"
              className="mb-1.5 block text-xs font-semibold text-brand-ink"
            >
              Select Trip
            </label>
            <select
              id="add-to-trip-select"
              value={selectedTripId}
              onChange={(event) => handleTripChange(event.target.value)}
              className="w-full rounded-xl border border-brand-ink/12 bg-brand-bg-soft/60 p-2.5 text-sm font-medium text-brand-ink transition focus:border-brand-orange focus:outline-none focus:ring-2 focus:ring-brand-orange/20"
            >
              {trips.map((trip) => (
                <option key={trip.id} value={trip.id}>
                  {trip.title} ({new Date(trip.start_date).toLocaleDateString()})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="add-to-trip-date"
              className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-brand-ink"
            >
              <Calendar className="h-3.5 w-3.5 text-brand-light" />
              <span>Activity Date</span>
            </label>
            <input
              id="add-to-trip-date"
              type="date"
              value={date}
              min={selectedTrip?.start_date}
              max={selectedTrip?.end_date}
              onChange={(event) => setDate(event.target.value)}
              required
              className="w-full rounded-xl border border-brand-ink/12 bg-brand-bg-soft/60 p-2.5 text-sm font-medium text-brand-ink transition focus:border-brand-orange focus:outline-none focus:ring-2 focus:ring-brand-orange/20"
            />
          </div>

          {location && (
            <div>
              <p className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-brand-ink">
                <MapPin className="h-3.5 w-3.5 text-brand-light" />
                <span>Location</span>
              </p>
              <p className="rounded-xl border border-brand-ink/10 bg-brand-bg-soft/60 p-2.5 text-sm text-brand-muted">
                {location}
              </p>
            </div>
          )}

          <div>
            <label
              htmlFor="add-to-trip-notes"
              className="mb-1.5 block text-xs font-semibold text-brand-ink"
            >
              Notes (Optional)
            </label>
            <textarea
              id="add-to-trip-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Add notes for this place..."
              rows={3}
              className="w-full resize-none rounded-xl border border-brand-ink/12 bg-brand-bg-soft/60 p-2.5 text-sm font-medium text-brand-ink transition placeholder:text-brand-light focus:border-brand-orange focus:outline-none focus:ring-2 focus:ring-brand-orange/20"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-brand-ink/8 pt-4">
            <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={submitting} className="gap-1.5">
              {!submitting && <Plus className="h-4 w-4" />}
              {submitting ? 'Adding...' : 'Add to Itinerary'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
