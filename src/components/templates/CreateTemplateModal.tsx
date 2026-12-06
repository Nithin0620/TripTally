'use client';

import { useEffect, useState } from 'react';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import NeuInput from '@/components/ui/NeuInput';
import NeuToggle from '@/components/ui/NeuToggle';
import { useToast } from '@/hooks/useToast';
import { CreateTemplateData, templatesApi } from '@/lib/api/misc';

interface CreateTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTemplateCreated: () => void;
}

export default function CreateTemplateModal({
  isOpen,
  onClose,
  onTemplateCreated,
}: CreateTemplateModalProps) {
  const { showToast } = useToast();
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [days, setDays] = useState('');
  const [budgetRange, setBudgetRange] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) {
      setTitle('');
      setLocation('');
      setDays('');
      setBudgetRange('');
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

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);

    try {
      const data: CreateTemplateData = {
        title: title.trim(),
        is_public: isPublic,
      };

      if (location.trim()) data.location = location.trim();
      if (days.trim()) data.days = parseInt(days.trim(), 10);
      if (budgetRange.trim()) data.budget_range = budgetRange.trim();

      const response = await templatesApi.createTemplate(data);

      if (response.error) {
        showToast(response.error, 'error');
      } else {
        showToast('Template created successfully!', 'success');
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
      title="Create Template"
      subtitle="Share a tested itinerary with the TripTally community."
      size="md"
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

        <div className="flex items-center justify-between gap-4 rounded-xl border border-brand-ink/10 bg-brand-bg-soft/70 px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-brand-ink">Public Template</p>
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
            {submitting ? 'Creating...' : 'Create Template'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
