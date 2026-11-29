import { NextRequest, NextResponse } from 'next/server';
import { createAICacheKey, deleteCachedGeneration, getCachedGeneration, setCachedGeneration } from '@/lib/ai/cache';
import {
  getTravelStyleProfile,
  upsertTravelStyleProfile,
} from '@/lib/ai/persistence';
import { createRateLimiter } from '@/lib/ai/rate-limit';
import { safeErrorMessage } from '@/lib/ai/provider';
import { travelStyleProfileSchema } from '@/lib/ai/schemas';
import { authenticateUser, unauthorizedResponse } from '@/middleware/auth';
import type { TravelStyleProfile } from '@/types';

interface TravelStyleCachePayload {
  profile: TravelStyleProfile | null;
}

const readLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 30,
  message: 'Too many travel style requests. Please try again in a moment.',
  keyPrefix: 'ai.travel-style.read',
});

const writeLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 10,
  message: 'Too many travel style updates. Please try again in a moment.',
  keyPrefix: 'ai.travel-style.write',
});

function profileCacheKey(userId: string): string {
  return createAICacheKey('ai.travel-style.profile', { userId });
}

export async function GET(request: NextRequest) {
  const rateLimitResponse = readLimiter(request);
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  const auth = await authenticateUser(request);
  if (!auth.authenticated || !auth.user) {
    return unauthorizedResponse(auth.error ?? undefined);
  }

  try {
    const key = profileCacheKey(auth.user.userId);
    const cached = await getCachedGeneration<TravelStyleCachePayload>(key);
    if (cached) {
      return NextResponse.json({
        success: true,
        profile: cached.profile,
        cached: true,
      });
    }

    const profile = await getTravelStyleProfile(auth.user.userId);
    await setCachedGeneration(key, { profile }, 600);

    return NextResponse.json({
      success: true,
      profile,
      cached: false,
    });
  } catch (error) {
    console.error('[travel-style] GET error:', error);
    return NextResponse.json(
      {
        success: false,
        error: safeErrorMessage(error),
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const rateLimitResponse = writeLimiter(request);
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  const auth = await authenticateUser(request);
  if (!auth.authenticated || !auth.user) {
    return unauthorizedResponse(auth.error ?? undefined);
  }

  try {
    const parsed = travelStyleProfileSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Please provide at least one travel vibe',
        },
        { status: 400 }
      );
    }

    const profile = await upsertTravelStyleProfile({
      ...parsed.data,
      userId: auth.user.userId,
    });
    await deleteCachedGeneration(profileCacheKey(auth.user.userId));

    return NextResponse.json({
      success: true,
      profile,
    });
  } catch (error) {
    console.error('[travel-style] POST error:', error);
    return NextResponse.json(
      {
        success: false,
        error: safeErrorMessage(error),
      },
      { status: 500 }
    );
  }
}
