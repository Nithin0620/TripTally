import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { recordPlaceInteraction } from '@/lib/ai/persistence';
import { createRateLimiter } from '@/lib/ai/rate-limit';
import { placeCategorySchema } from '@/lib/ai/schemas';
import { getOrCreateSearchedPlace } from '@/lib/ai/tools/explore';
import { normalizePlaceName } from '@/lib/place-utils';
import { authenticateUser } from '@/middleware/auth';

const searchQuerySchema = z.preprocess(
  (value) => value ?? '',
  z
    .string()
    .trim()
    .min(1, 'Search query is required')
    .min(2, 'Search query must be at least 2 characters')
    .max(200, 'Search query must be less than 200 characters')
);

const optionalCategorySchema = z.preprocess(
  (value) => value || undefined,
  placeCategorySchema.optional()
);

const rateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 20,
  message: 'Too many search requests. Please try again in a moment.',
  keyPrefix: 'explore.search',
});

export async function GET(request: NextRequest) {
  const rateLimitResponse = rateLimiter(request);
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  try {
    const searchParams = request.nextUrl.searchParams;
    const parsed = z
      .object({
        q: searchQuerySchema,
        category: optionalCategorySchema,
      })
      .safeParse({
        q: searchParams.get('q'),
        category: searchParams.get('category'),
      });

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message ?? 'Invalid search query',
          data: [],
        },
        { status: 400 }
      );
    }

    const query = parsed.data.q;
    const auth = await authenticateUser(request);
    const rankingContext = {
      userId: auth.user?.userId,
      travelDate: new Date().toISOString().slice(0, 10),
    };
    const result = await getOrCreateSearchedPlace(
      query,
      parsed.data.category,
      rankingContext
    );

    if (auth.authenticated && auth.user) {
      void recordPlaceInteraction({
        userId: auth.user.userId,
        placeName: normalizePlaceName(query),
        interactionType: 'search',
        metadata: { category: parsed.data.category, results: result.data.length },
      }).catch((error) => console.error('[explore.search] Interaction log failed:', error));
    }

    if (result.error && !result.data.length) {
      console.error('[Search] AI fallback failed:', result.error);
    }

    if (!result.data.length) {
      return NextResponse.json({
        success: true,
        data: [],
        source: 'database',
        message: 'No places found for your search.',
      });
    }

    const source = result.source === 'ai' ? 'ai' : 'database';
    const firstPlace = result.data[0];

    return NextResponse.json({
      success: true,
      data: result.data,
      source,
      message:
        source === 'ai'
          ? `Generated new place: ${firstPlace?.name ?? 'Unknown place'}. Saved to database for future searches.`
          : `Found ${result.data.length} place(s) matching your search.`,
    });
  } catch (error) {
    console.error('[Search] Unexpected error:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'An unexpected error occurred during search',
        data: [],
      },
      { status: 500 }
    );
  }
}
