'use client';

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Plus, Sparkles } from 'lucide-react';
import CreateTemplateModal from '@/components/templates/CreateTemplateModal';
import TemplateCard from '@/components/templates/TemplateCard';
import UseTemplateModal from '@/components/templates/UseTemplateModal';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import ErrorState from '@/components/ui/ErrorState';
import LoadingState from '@/components/ui/LoadingState';
import Modal from '@/components/ui/Modal';
import ReviewsSection from '@/components/ratings/ReviewsSection';
import Toast from '@/components/ui/Toast';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/useToast';
import { templatesApi } from '@/lib/api/misc';
import { Template } from '@/types';

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [useTemplate, setUseTemplate] = useState<Template | null>(null);
  const [reviewTemplate, setReviewTemplate] = useState<Template | null>(null);
  const { user } = useAuth();
  const { toasts, showToast, removeToast } = useToast();

  const loadTemplates = useCallback(async () => {
    setLoading(true);
    setError('');

    const response = await templatesApi.getTemplates();

    if (response.error) {
      setError(response.error);
    } else if (response.data?.templates) {
      setTemplates(response.data.templates);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    void loadTemplates();
  }, [loadTemplates]);

  const handleTemplateCreated = () => {
    setShowCreateModal(false);
    void loadTemplates();
    showToast('Template published successfully', 'success');
  };

  return (
    <>
      <main className="mx-auto min-h-screen max-w-7xl px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <header className="mb-8 flex flex-col justify-between gap-6 border-b border-brand-ink/10 pb-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-brand-orange/25 bg-brand-orange/10 px-3.5 py-1 text-xs font-bold text-brand-accent-hover">
              <BookOpen className="h-3.5 w-3.5" />
              <span>Community & Expert Blueprints</span>
            </div>
            <h1 className="font-serif-display text-3xl leading-tight text-brand-ink tracking-tight sm:text-4xl">
              Curated Trip Templates
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-brand-muted">
              Kickstart your journey using tested itineraries, recommended activity durations, and
              budget plans.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" href="/ai-planner" className="gap-1.5 px-4 py-2.5 text-xs">
              <Sparkles className="h-4 w-4 text-brand-orange" />
              <span>Plan with AI</span>
            </Button>
            {user && (
              <Button
                variant="primary"
                onClick={() => setShowCreateModal(true)}
                className="gap-1.5 px-4 py-2.5 text-xs"
              >
                <Plus className="h-4 w-4" />
                <span>Publish Template</span>
              </Button>
            )}
          </div>
        </header>

        {loading ? (
          <LoadingState variant="cards" count={6} text="Loading trip templates..." />
        ) : error ? (
          <ErrorState
            title="Templates unavailable"
            message={error}
            onRetry={() => void loadTemplates()}
          />
        ) : templates.length === 0 ? (
          <EmptyState
            title="No templates available yet"
            description="Be the first to share an expedition template or create your own custom trip."
            actionLabel={user ? 'Create First Template' : undefined}
            onAction={user ? () => setShowCreateModal(true) : undefined}
            secondaryActionLabel="Plan with AI"
            secondaryActionHref="/ai-planner"
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence>
              {templates.map((template) => (
                <motion.div
                  key={template.id}
                  layout
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                >
                  <TemplateCard
                    template={template}
                    onUse={setUseTemplate}
                    onReviews={setReviewTemplate}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </main>

      <CreateTemplateModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onTemplateCreated={handleTemplateCreated}
      />

      <UseTemplateModal
        template={useTemplate}
        isOpen={Boolean(useTemplate)}
        onClose={() => setUseTemplate(null)}
        onCreated={() => showToast('Trip created from blueprint', 'success')}
      />

      <Modal
        isOpen={Boolean(reviewTemplate)}
        onClose={() => setReviewTemplate(null)}
        title={reviewTemplate?.title || 'Blueprint reviews'}
        subtitle="Ratings from travelers who used this blueprint."
        size="lg"
      >
        {reviewTemplate && (
          <ReviewsSection
            targetType="template"
            targetId={reviewTemplate.id}
            title="Blueprint feedback"
            className="border-0 bg-transparent p-0 shadow-none"
          />
        )}
      </Modal>

      <Toast toasts={toasts} onRemove={removeToast} />
    </>
  );
}
