'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2, MessageSquareText, Send, Trash2 } from 'lucide-react';
import Button from '@/components/ui/Button';
import RatingStars from '@/components/ratings/RatingStars';
import ConfirmModal from '@/components/ui/ConfirmModal';
import { useAuth } from '@/contexts/AuthContext';
import { ratingsApi } from '@/lib/api/misc';
import { Rating, RatingSummary, RatingTargetType } from '@/types';

interface ReviewsSectionProps {
  targetType: RatingTargetType;
  targetId: string;
  title?: string;
  className?: string;
}

const emptySummary: RatingSummary = {
  average: 0,
  count: 0,
  distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  userRating: null,
};

export default function ReviewsSection({
  targetType,
  targetId,
  title = 'Ratings & Reviews',
  className = '',
}: ReviewsSectionProps) {
  const { user } = useAuth();
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [summary, setSummary] = useState<RatingSummary>(emptySummary);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedRating, setSelectedRating] = useState(0);
  const [review, setReview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteReviewModal, setShowDeleteReviewModal] = useState(false);
  const [feedback, setFeedback] = useState('');

  const loadRatings = useCallback(async () => {
    setLoading(true);
    setError('');
    const response = await ratingsApi.getRatings(targetType, targetId);

    if (response.error) {
      setError(response.error);
    } else if (response.data) {
      setRatings(response.data.ratings);
      setSummary(response.data.summary);
      setSelectedRating(response.data.summary.userRating?.rating || 0);
      setReview(response.data.summary.userRating?.review || '');
    }

    setLoading(false);
  }, [targetId, targetType]);

  useEffect(() => {
    setFeedback('');
    void loadRatings();
  }, [loadRatings]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedRating) {
      setFeedback('Choose a star rating first.');
      return;
    }

    setSubmitting(true);
    setFeedback('');

    const response = await ratingsApi.submitRating({
      target_type: targetType,
      target_id: targetId,
      rating: selectedRating,
      review: review.trim() || undefined,
    });

    setSubmitting(false);

    if (response.error) {
      setFeedback(response.error);
      return;
    }

    setFeedback('Thanks — your review is saved.');
    void loadRatings();
  };

  const handleDelete = () => {
    setShowDeleteReviewModal(true);
  };

  const handleConfirmDeleteReview = async () => {
    const existing = summary.userRating;
    if (!existing) return;

    setDeleting(true);
    const response = await ratingsApi.deleteRating(existing.id);
    setDeleting(false);
    setShowDeleteReviewModal(false);

    if (response.error) {
      setFeedback(response.error);
      return;
    }

    setSelectedRating(0);
    setReview('');
    setFeedback('Your review was removed.');
    void loadRatings();
  };

  return (
    <>
      <section
        className={`rounded-3xl border border-brand-ink/10 bg-white/90 p-6 shadow-neu-sm sm:p-8 ${className}`}
      >
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-brand-orange/25 bg-brand-orange/10 px-3 py-1 text-[11px] font-bold text-brand-accent-hover">
            <MessageSquareText className="h-3.5 w-3.5" />
            <span>{summary.count} {summary.count === 1 ? 'review' : 'reviews'}</span>
          </div>
          <h2 className="font-serif-display text-2xl text-brand-ink sm:text-3xl">{title}</h2>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-serif-display text-4xl text-brand-ink">
            {summary.count ? summary.average.toFixed(1) : '—'}
          </span>
          <div>
            <RatingStars value={summary.average} size={18} />
            <p className="mt-1 text-xs text-brand-muted">
              {summary.count ? `${summary.count} verified ${summary.count === 1 ? 'rating' : 'ratings'}` : 'Be the first to review'}
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-brand-ink/10 bg-brand-bg-soft/60 py-12 text-sm font-medium text-brand-muted">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-brand-orange" />
          Loading reviews...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
          <button
            type="button"
            onClick={() => void loadRatings()}
            className="ml-2 font-semibold underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div>
            {user ? (
              <form onSubmit={handleSubmit} className="rounded-2xl border border-brand-ink/10 bg-brand-bg-soft/60 p-4">
                <p className="text-sm font-bold text-brand-ink">
                  {summary.userRating ? 'Update your review' : 'Share your experience'}
                </p>
                <div className="mt-3">
                  <RatingStars
                    value={selectedRating}
                    onChange={setSelectedRating}
                    size={26}
                  />
                </div>
                <textarea
                  value={review}
                  onChange={(event) => setReview(event.target.value)}
                  rows={4}
                  maxLength={2000}
                  placeholder="What stood out? What should other travelers know?"
                  className="mt-3 w-full resize-none rounded-xl border border-brand-ink/15 bg-white px-3 py-2.5 text-sm text-brand-ink outline-none transition placeholder:text-brand-light focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
                />
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={submitting || !selectedRating}
                    className="gap-1.5 px-4 py-2 text-xs"
                  >
                    {submitting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    <span>{summary.userRating ? 'Update review' : 'Submit review'}</span>
                  </Button>
                  {summary.userRating && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => void handleDelete()}
                      disabled={deleting}
                      className="gap-1.5 px-3 py-2 text-xs text-rose-600"
                    >
                      {deleting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      <span>Delete</span>
                    </Button>
                  )}
                </div>
                {feedback && (
                  <p className="mt-3 text-xs font-medium text-brand-muted">{feedback}</p>
                )}
              </form>
            ) : (
              <div className="rounded-2xl border border-brand-ink/10 bg-brand-bg-soft/60 p-5">
                <p className="text-sm font-semibold text-brand-ink">Sign in to leave a review</p>
                <p className="mt-1 text-xs text-brand-muted">
                  Your feedback helps other travelers plan with confidence.
                </p>
                <Button href="/login" variant="secondary" className="mt-4 px-4 py-2 text-xs">
                  Sign in
                </Button>
              </div>
            )}

            {summary.count > 0 && (
              <div className="mt-5 space-y-1.5">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = summary.distribution[star as 1 | 2 | 3 | 4 | 5] || 0;
                  const width = summary.count ? (count / summary.count) * 100 : 0;
                  return (
                    <div key={star} className="flex items-center gap-2 text-[11px] text-brand-muted">
                      <span className="w-3 text-right font-semibold">{star}</span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-brand-bg-mid">
                        <div className="h-full rounded-full bg-brand-star" style={{ width: `${width}%` }} />
                      </div>
                      <span className="w-6 text-right">{count}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-3">
            {ratings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-brand-ink/15 bg-brand-bg-soft/40 px-5 py-10 text-center">
                <p className="text-sm font-bold text-brand-ink">No reviews yet</p>
                <p className="mt-1 text-xs text-brand-muted">
                  Be the first to share your experience.
                </p>
              </div>
            ) : (
              ratings.map((rating) => {
                const name = rating.user?.name || 'Traveler';
                return (
                  <article
                    key={rating.id}
                    className="rounded-2xl border border-brand-ink/10 bg-white p-4 shadow-neu-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-bg-mid text-xs font-bold text-brand-ink">
                          {name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-brand-ink">{name}</p>
                          <p className="text-[10px] text-brand-light">
                            {new Date(rating.created_at).toLocaleDateString(undefined, {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </p>
                        </div>
                      </div>
                      <RatingStars value={rating.rating} size={13} />
                    </div>
                    {rating.review && (
                      <p className="mt-3 whitespace-pre-wrap text-xs leading-relaxed text-brand-muted">
                        {rating.review}
                      </p>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      )}
    </section>

      <ConfirmModal
        isOpen={showDeleteReviewModal}
        onClose={() => setShowDeleteReviewModal(false)}
        title="Delete Review"
        message="Delete your review?"
        confirmLabel="Delete"
        variant="destructive"
        loading={deleting}
        onConfirm={handleConfirmDeleteReview}
      />
    </>
  );
}
