import { supabaseAdmin } from '@/lib/supabase';
import { checkTripViewAccess } from '@/middleware/role';
import { Rating, RatingSummary, RatingTargetType } from '@/types';

const TARGET_TYPES: RatingTargetType[] = ['trip', 'template', 'place'];

function normalizeRating(row: any): Rating {
  const relatedUser = Array.isArray(row.users) ? row.users[0] : row.users;
  return {
    id: row.id,
    target_type: row.target_type,
    target_id: row.target_id,
    user_id: row.user_id,
    rating: Number(row.rating),
    review: row.review,
    created_at: row.created_at,
    updated_at: row.updated_at,
    user: relatedUser
      ? {
          id: relatedUser.id,
          name: relatedUser.name,
          profile_image: relatedUser.profile_image,
        }
      : undefined,
  };
}

function emptySummary(): RatingSummary {
  return {
    average: 0,
    count: 0,
    distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    userRating: null,
  };
}

export function isValidTargetType(value: string): value is RatingTargetType {
  return TARGET_TYPES.includes(value as RatingTargetType);
}

export async function validateRatingTarget(
  targetType: RatingTargetType,
  targetId: string,
  userId?: string
): Promise<{ error: string | null }> {
  if (!targetId) {
    return { error: 'targetId is required' };
  }

  if (targetType === 'trip') {
    if (!userId) {
      return { error: 'Sign in to view trip reviews' };
    }
    const { hasAccess, error } = await checkTripViewAccess(userId, targetId);
    return { error: hasAccess ? null : error || 'You do not have access to this trip' };
  }

  if (targetType === 'template') {
    const { data, error } = await supabaseAdmin
      .from('templates')
      .select('is_public, created_by')
      .eq('id', targetId)
      .single();

    if (error || !data) {
      return { error: 'Template not found' };
    }
    if (!data.is_public && data.created_by !== userId) {
      return { error: 'This template is private' };
    }
    return { error: null };
  }

  const { data, error } = await supabaseAdmin
    .from('places')
    .select('id')
    .eq('id', targetId)
    .maybeSingle();

  if (error || !data) {
    return { error: 'Place not found' };
  }

  return { error: null };
}

export async function getRatings(
  targetType: RatingTargetType,
  targetId: string,
  userId?: string
): Promise<{ ratings: Rating[]; summary: RatingSummary; error: string | null }> {
  try {
    const { data, error } = await supabaseAdmin
      .from('ratings')
      .select('*, users!user_id(id, name, profile_image)')
      .eq('target_type', targetType)
      .eq('target_id', targetId)
      .order('created_at', { ascending: false });

    if (error) {
      return { ratings: [], summary: emptySummary(), error: error.message };
    }

    const ratings = (data || []).map(normalizeRating);
    const summary = ratings.reduce<RatingSummary>((acc, rating) => {
      const value = Math.min(5, Math.max(1, Math.round(rating.rating))) as 1 | 2 | 3 | 4 | 5;
      acc.count += 1;
      acc.distribution[value] += 1;
      return acc;
    }, emptySummary());

    summary.average = summary.count
      ? Number(
          (
            ratings.reduce((sum, rating) => sum + rating.rating, 0) / summary.count
          ).toFixed(1)
        )
      : 0;
    summary.userRating = userId
      ? ratings.find((rating) => rating.user_id === userId) || null
      : null;

    return { ratings, summary, error: null };
  } catch (error) {
    console.error('Error fetching ratings:', error);
    return { ratings: [], summary: emptySummary(), error: 'Failed to fetch ratings' };
  }
}

export async function upsertRating(
  userId: string,
  data: {
    target_type: RatingTargetType;
    target_id: string;
    rating: number;
    review?: string;
  }
): Promise<{ rating: Rating | null; error: string | null }> {
  try {
    const rating = Math.round(Number(data.rating));
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return { rating: null, error: 'Rating must be between 1 and 5' };
    }

    const targetCheck = await validateRatingTarget(data.target_type, data.target_id, userId);
    if (targetCheck.error) {
      return { rating: null, error: targetCheck.error };
    }

    const review = typeof data.review === 'string' ? data.review.trim() : '';
    const { data: saved, error } = await supabaseAdmin
      .from('ratings')
      .upsert(
        {
          target_type: data.target_type,
          target_id: data.target_id,
          user_id: userId,
          rating,
          review: review || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'target_type,target_id,user_id' }
      )
      .select('*, users!user_id(id, name, profile_image)')
      .single();

    if (error || !saved) {
      return { rating: null, error: error?.message || 'Failed to save rating' };
    }

    return { rating: normalizeRating(saved), error: null };
  } catch (error) {
    console.error('Error saving rating:', error);
    return { rating: null, error: 'Failed to save rating' };
  }
}

export async function deleteRating(
  ratingId: string,
  userId: string
): Promise<{ success: boolean; error: string | null }> {
  try {
    const { error } = await supabaseAdmin
      .from('ratings')
      .delete()
      .eq('id', ratingId)
      .eq('user_id', userId);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, error: null };
  } catch (error) {
    console.error('Error deleting rating:', error);
    return { success: false, error: 'Failed to delete rating' };
  }
}
