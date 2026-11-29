import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { recordPlaceInteraction } from '@/lib/ai/persistence';
import { safeErrorMessage } from '@/lib/ai/provider';
import { createRateLimiter } from '@/lib/ai/rate-limit';
import { placeCategorySchema } from '@/lib/ai/schemas';
import { getOrCreateCategoryPlaces } from '@/lib/ai/tools/explore';
import { authenticateUser } from '@/middleware/auth';

const generatePlacesRequestSchema = z.object({
  category: placeCategorySchema,
});

const rateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 8,
  message: 'Too many generation requests. Please try again in a moment.',
  keyPrefix: 'explore.generate',
});

export async function POST(request: NextRequest) {
  const rateLimitResponse = rateLimiter(request);
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  try {
    const parsed = generatePlacesRequestSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        {
          places: [],
          success: false,
          error: `Invalid category. Must be one of: ${placeCategorySchema.options.join(', ')}`,
        },
        { status: 400 }
      );
    }

    const auth = await authenticateUser(request);
    const rankingContext = {
      userId: auth.user?.userId,
      travelDate: new Date().toISOString().slice(0, 10),
    };
    const result = await getOrCreateCategoryPlaces(parsed.data.category, rankingContext);

    if (auth.authenticated && auth.user) {
      void recordPlaceInteraction({
        userId: auth.user.userId,
        placeName: parsed.data.category,
        interactionType: 'generate',
        metadata: { category: parsed.data.category, cached: result.cached },
      }).catch((error) => console.error('[explore.generate] Interaction log failed:', error));
    }

    if (result.error && !result.data.length) {
      return NextResponse.json(
        {
          places: [],
          success: false,
          error: result.error,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      places: result.data,
      success: true,
      cached: result.cached,
    });
  } catch (error) {
    console.error('Error generating places:', error);

    return NextResponse.json(
      {
        places: [],
        success: false,
        error: safeErrorMessage(error),
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json(
    {
      error: 'Method not allowed. Use POST request instead.',
      example: {
        method: 'POST',
        body: { category: 'Beaches' },
      },
    },
    { status: 405 }
  );
}
