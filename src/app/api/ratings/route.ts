import { NextRequest, NextResponse } from 'next/server';
import {
  authenticateUser,
  badRequestResponse,
  serverErrorResponse,
  unauthorizedResponse,
} from '@/middleware/auth';
import {
  getRatings,
  isValidTargetType,
  upsertRating,
  validateRatingTarget,
} from '@/services/rating.service';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const targetType = searchParams.get('targetType') || '';
    const targetId = searchParams.get('targetId') || '';

    if (!isValidTargetType(targetType)) {
      return badRequestResponse('targetType must be trip, template, or place');
    }
    if (!targetId) {
      return badRequestResponse('targetId is required');
    }

    const auth = await authenticateUser(request);
    const userId = auth.authenticated && auth.user ? auth.user.userId : undefined;
    const targetCheck = await validateRatingTarget(targetType, targetId, userId);
    if (targetCheck.error) {
      return NextResponse.json({ error: targetCheck.error }, { status: 403 });
    }

    const { ratings, summary, error } = await getRatings(targetType, targetId, userId);
    if (error) {
      return serverErrorResponse(error);
    }

    return NextResponse.json({ ratings, summary, success: true });
  } catch (error) {
    console.error('GET /api/ratings error:', error);
    return serverErrorResponse('Failed to fetch ratings');
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await authenticateUser(request);
    if (!auth.authenticated || !auth.user) {
      return unauthorizedResponse();
    }

    const body = await request.json();
    const { target_type, target_id, rating, review } = body;

    if (!isValidTargetType(target_type)) {
      return badRequestResponse('target_type must be trip, template, or place');
    }
    if (!target_id) {
      return badRequestResponse('target_id is required');
    }

    const parsedRating = Number(rating);
    if (!Number.isFinite(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      return badRequestResponse('rating must be between 1 and 5');
    }
    if (review !== undefined && typeof review !== 'string') {
      return badRequestResponse('review must be a string');
    }
    if (typeof review === 'string' && review.length > 2000) {
      return badRequestResponse('review must be 2000 characters or fewer');
    }

    const { rating: saved, error } = await upsertRating(auth.user.userId, {
      target_type,
      target_id,
      rating: parsedRating,
      review,
    });

    if (error) {
      return NextResponse.json({ error }, { status: 400 });
    }

    return NextResponse.json({ rating: saved, success: true }, { status: 201 });
  } catch (error) {
    console.error('POST /api/ratings error:', error);
    return serverErrorResponse('Failed to save rating');
  }
}
