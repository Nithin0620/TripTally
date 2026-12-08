'use client';

import { useEffect, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import NeuInput from '@/components/ui/NeuInput';
import NeuToggle from '@/components/ui/NeuToggle';
import { useToast } from '@/hooks/useToast';
import { CreateTemplateData, templatesApi } from '@/lib/api/misc';
import { TemplateItineraryItem } from '@/types';

interface CreateTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTemplateCreated: () => void;
  initialValues?: {
    title?: string;
    location?: string;
    days?: number;
    budget_range?: string;
    description?: string;
  };
  initialItinerary?: TemplateItineraryItem[];
  itinerarySourceLabel?: string;
}

const emptyStop = (day: number): TemplateItineraryItem => ({ day, title: '' });

export default function CreateTemplateModal({
  isOpen,
  onClose,
  onTemplateCreated,
  initialValues,
  initialItinerary,
  itinerarySourceLabel,
}: CreateTemplateModalProps) {
  const { showToast } = useToast();
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [days, setDays] = useState('');
  const [budgetRange, setBudgetRange] = useState('');
  const [description, setDescription] = useState('');
  const [itinerary, setItinerary] = useState<TemplateItineraryItem[]>([]);
  const [isPublic, setIsPublic] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const initialRef = useRef({ initialValues, initialItinerary });
  initialRef.current = { initialValues, initialItinerary };

  useEffect(() => {
    if (isOpen) {
      const { initialValues: values, initialItinerary: stops } = initialRef.current;
      setTitle(values?.title ?? '');
      setLocation(values?.location ?? '');
      setDays(values?.days ? String(values.days) : '');
      setBudgetRange(values?.budget_range ?? '');
      setDescription(values?.description ?? '');
      setItinerary(
        (stops ?? []).map((stop) => ({
          day: Math.max(1, Number(stop.day) || 1),
          title: stop.title ?? '',
          location: stop.location ?? '',
          category: stop.category ?? '',
          notes: stop.notes ?? '',
        }))
      );
      setIsPublic(true);
      setSubmitting(false);
      setErrors({});
    } else {
      setTitle('');
      setLocation('');
      setDays('');
      setBudgetRange('');
      setDescription('');
      setItinerary([]);
      setIsPublic(true);
      setSubmitting(false);
      setErrors({});
    }
  }, [isOpen]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!title.trim()) newErrors.title = 'Title is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const addStop = () => {
    setItinerary((previous) => {
      const nextDay = previous.reduce((max, stop) => Math.max(max, Number(stop.day) || 1), 0) || 1;
      return [...previous, emptyStop(nextDay)];
    });
  };

  const updateStop = (index: number, patch: Partial<TemplateItineraryItem>) => {
    setItinerary((previous) =>
      previous.map((stop, stopIndex) => (stopIndex === index ? { ...stop, ...patch } : stop))
    );
  };

  const removeStop = (index: number) => {
    setItinerary((previous) => previous.filter((_, stopIndex) => stopIndex !== index));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);

    try {
      const cleanedItinerary = itinerary
        .filter((stop) => stop.title.trim())
        .map((stop) => ({
          day: Math.max(1, Math.floor(Number(stop.day) || 1)),
          title: stop.title.trim(),
          ...(stop.location?.trim() ? { location: stop.location.trim() } : {}),
          ...(stop.category?.trim() ? { category: stop.category.trim() } : {}),
          ...(stop.notes?.trim() ? { notes: stop.notes.trim() } : {}),
        }))
        .sort((a, b) => a.day - b.day);

      const parsedDays = days.trim() ? parseInt(days.trim(), 10) : undefined;
      const maxStopDay = cleanedItinerary.reduce((max, stop) => Math.max(max, stop.day), 0);
      const computedDays =
        parsedDays && parsedDays > 0 ? parsedDays : maxStopDay > 0 ? maxStopDay : undefined;

      const data: CreateTemplateData = {
        title: title.trim(),
        is_public: isPublic,
        itinerary: cleanedItinerary,
      };

      if (location.trim()) data.location = location.trim();
      if (computedDays) data.days = computedDays;
      if (budgetRange.trim()) data.budget_range = budgetRange.trim();
      if (description.trim()) data.description = description.trim();

      const response = await templatesApi.createTemplate(data);

      if (response.error) {
        showToast(response.error, 'error');
      } else {
        showToast(
          cleanedItinerary.length > 0
            ? `Blueprint published with ${cleanedItinerary.length} stops!`
            : 'Template published successfully!',
          'success'
        );
        onTemplateCreated();
      }
    } catch (error) {
      console.error('Error creating template:', error);
      showToast('Failed to create template', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Blueprint"
      subtitle="Share a tested itinerary with the TripTally community."
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <NeuInput
            label="Title *"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g., Weekend Beach Getaway"
          />
          {errors.title && <p className="-mt-3 text-xs font-medium text-rose-600">{errors.title}</p>}
        </div>

        <NeuInput
          label="Location"
          type="text"
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          placeholder="e.g., Goa, Rajasthan"
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <NeuInput
            label="Number of Days"
            type="number"
            min="1"
            value={days}
            onChange={(event) => setDays(event.target.value)}
            placeholder="e.g., 5"
          />

          <NeuInput
            label="Budget Range"
            type="text"
            value={budgetRange}
            onChange={(event) => setBudgetRange(event.target.value)}
            placeholder="e.g., ₹15,000 - ₹25,000"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-brand-ink">Description</label>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={2}
            placeholder="What makes this blueprint special?"
            className="w-full resize-none rounded-xl border border-brand-ink/15 bg-white px-3.5 py-2.5 text-xs text-brand-ink outline-none transition placeholder:text-brand-light focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-muted">
              Stops ({itinerary.filter((stop) => stop.title.trim()).length})
            </p>
            {itinerarySourceLabel && (
              <span className="text-[11px] font-medium text-brand-light">{itinerarySourceLabel}</span>
            )}
          </div>

          {itinerary.length > 0 && (
            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {itinerary.map((stop, index) => (
                <div key={index} className="rounded-xl border border-brand-ink/10 bg-white p-2.5">
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      value={stop.day}
                      onChange={(event) => updateStop(index, { day: Number(event.target.value) || 1 })}
                      aria-label={`Day for stop ${index + 1}`}
                      className="w-14 shrink-0 rounded-lg border border-brand-ink/15 bg-white px-2 py-1.5 text-center text-xs font-bold text-brand-ink outline-none focus:border-brand-orange"
                    />
                    <input
                      type="text"
                      value={stop.title}
                      onChange={(event) => updateStop(index, { title: event.target.value })}
                      placeholder="Stop title"
                      className="min-w-0 flex-1 rounded-lg border border-brand-ink/15 bg-white px-2.5 py-1.5 text-xs text-brand-ink outline-none placeholder:text-brand-light focus:border-brand-orange"
                    />
                    <button
                      type="button"
                      onClick={() => removeStop(index)}
                      aria-label="Remove stop"
                      className="rounded-lg p-1.5 text-brand-light transition-colors hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={stop.location ?? ''}
                      onChange={(event) => updateStop(index, { location: event.target.value })}
                      placeholder="Location"
                      className="rounded-lg border border-brand-ink/15 bg-white px-2.5 py-1.5 text-xs text-brand-ink outline-none placeholder:text-brand-light focus:border-brand-orange"
                    />
                    <input
                      type="text"
                      value={stop.category ?? ''}
                      onChange={(event) => updateStop(index, { category: event.target.value })}
                      placeholder="Category (e.g., Food)"
                      className="rounded-lg border border-brand-ink/15 bg-white px-2.5 py-1.5 text-xs text-brand-ink outline-none placeholder:text-brand-light focus:border-brand-orange"
                    />
                  </div>
                  <input
                    type="text"
                    value={stop.notes ?? ''}
                    onChange={(event) => updateStop(index, { notes: event.target.value })}
                    placeholder="Notes"
                    className="mt-2 w-full rounded-lg border border-brand-ink/15 bg-white px-2.5 py-1.5 text-xs text-brand-ink outline-none placeholder:text-brand-light focus:border-brand-orange"
                  />
                </div>
              ))}
            </div>
          )}

          <Button type="button" variant="ghost" onClick={addStop} className="gap-1.5 px-3 py-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" />
            <span>Add stop</span>
          </Button>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-xl border border-brand-ink/10 bg-brand-bg-soft/70 px-4 py-3">
          <div
            onClick={() => setIsPublic((value) => !value)}
            className="flex-1 cursor-pointer select-none"
          >
            <p className="text-sm font-semibold text-brand-ink">Public Blueprint</p>
            <p className="text-xs text-brand-muted">
              {isPublic ? 'Visible to everyone' : 'Only visible to you'}
            </p>
          </div>
          <NeuToggle checked={isPublic} onChange={setIsPublic} />
        </div>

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
          <Button type="submit" variant="primary" className="flex-1" disabled={submitting}>
            {submitting ? 'Publishing...' : 'Publish Blueprint'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
