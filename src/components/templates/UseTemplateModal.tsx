'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CalendarDays, Loader2, MapPin, Sparkles } from 'lucide-react';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import NeuInput from '@/components/ui/NeuInput';
import { useAuth } from '@/contexts/AuthContext';
import { templatesApi } from '@/lib/api/misc';
import { Template } from '@/types';

interface UseTemplateModalProps {
  template: Template | null;
  isOpen: boolean;
  onClose: () => void;
  onCreated?: () => void;
}

export default function UseTemplateModal({
  template,
  isOpen,
  onClose,
  onCreated,
}: UseTemplateModalProps) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setStartDate(new Date().toISOString().slice(0, 10));
      setSubmitting(false);
      setError('');
    }
  }, [isOpen]);

  if (!template) return null;

  const days = Math.max(
    1,
    Number(template.days) ||
      (template.itinerary || []).reduce((max, item) => Math.max(max, item.day || 1), 1)
  );
  const itinerary = template.itinerary || [];

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (authLoading) return;

    if (!user) {
      router.push(`/login?redirect=${encodeURIComponent('/templates')}`);
      return;
    }

    if (!startDate) {
      setError('Choose a start date.');
      return;
    }

    setSubmitting(true);
    setError('');

    const response = await templatesApi.useTemplate(template.id, startDate);
    setSubmitting(false);

    if (response.error || !response.data?.trip) {
      setError(response.error || 'Failed to create trip from this blueprint.');
      return;
    }

    onCreated?.();
    router.push(`/trips/${response.data.trip.id}`);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Use this blueprint"
      subtitle="We will create a new trip and preload its itinerary."
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="rounded-2xl border border-brand-ink/10 bg-brand-bg-soft/70 p-4">
          <h3 className="font-serif-display text-xl text-brand-ink">{template.title}</h3>
          <div className="mt-2 flex flex-wrap gap-3 text-xs font-medium text-brand-muted">
            {template.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-brand-orange" />
                {template.location}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-brand-orange" />
              {days} {days === 1 ? 'day' : 'days'}
            </span>
            {template.budget_range && (
              <span className="inline-flex items-center gap-1.5 text-brand-emerald">
                {template.budget_range}
              </span>
            )}
          </div>
          {template.description && (
            <p className="mt-3 text-xs leading-relaxed text-brand-muted">{template.description}</p>
          )}
        </div>

        <NeuInput
          label="Trip start date *"
          type="date"
          value={startDate}
          onChange={(event) => setStartDate(event.target.value)}
          required
        />

        {itinerary.length > 0 && (
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-muted">
              <Sparkles className="h-3.5 w-3.5 text-brand-orange" />
              Included stops
            </p>
            <div className="max-h-44 space-y-2 overflow-y-auto rounded-xl border border-brand-ink/10 bg-white p-3">
              {itinerary.map((item, index) => (
                <div key={`${item.day}-${index}`} className="flex items-start gap-2.5 text-xs">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-brand-bg-mid text-[10px] font-bold text-brand-ink">
                    {item.day}
                  </span>
                  <div>
                    <p className="font-semibold text-brand-ink">{item.title}</p>
                    {item.location && <p className="text-[11px] text-brand-muted">{item.location}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {itinerary.length === 0 && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-800">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              This blueprint has no stops yet. The trip will be created, but you will need to add
              activities yourself.
            </span>
          </div>
        )}

        {error && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {error}
          </p>
        )}

        <div className="flex gap-3 border-t border-brand-ink/8 pt-4">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            className="flex-1"
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            className="flex-1 gap-1.5"
            disabled={submitting || authLoading}
          >
            {submitting || authLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>{submitting ? 'Creating trip...' : authLoading ? 'Checking session...' : 'Create trip'}</span>
          </Button>
        </div>
      </form>
    </Modal>
  );
}
