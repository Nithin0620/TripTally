import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { recordPlaceInteraction } from '@/lib/ai/persistence';
import { safeErrorMessage } from '@/lib/ai/provider';
import { createRateLimiter } from '@/lib/ai/rate-limit';
import { getOrCreatePlaceGuide, getPlaceEditorialDetails } from '@/lib/ai/tools/explore';
import { authenticateUser } from '@/middleware/auth';

const generatePlaceRequestSchema = z.object({
  placeName: z.string().trim().min(1).max(120),
});

const rateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 10,
  message: 'Too many place generation requests. Please try again in a moment.',
  keyPrefix: 'explore.generate-place',
});

export async function POST(request: NextRequest) {
  const rateLimitResponse = rateLimiter(request);
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  try {
    const parsed = generatePlaceRequestSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        {
          place: null,
          cached: false,
          success: false,
          error: 'placeName is required and must be a non-empty string',
        },
        { status: 400 }
      );
    }

    const result = await getOrCreatePlaceGuide(parsed.data.placeName);

    const auth = await authenticateUser(request);
    if (auth.authenticated && auth.user) {
      void recordPlaceInteraction({
        userId: auth.user.userId,
        placeName: parsed.data.placeName,
        interactionType: 'generate',
        metadata: { cached: result.cached },
      }).catch((error) =>
        console.error('[explore.generate-place] Interaction log failed:', error)
      );
    }

    if (!result.data) {
      return NextResponse.json(
        {
          place: null,
          cached: false,
          success: false,
          error: result.error ?? 'Failed to generate place content from AI service',
        },
        { status: 500 }
      );
    }

    const editorial = await getPlaceEditorialDetails(result.data.name);

    return NextResponse.json(
      {
        place: result.data,
        editorial,
        cached: result.cached,
        success: true,
      },
      { status: result.cached ? 200 : 201 }
    );
  } catch (error) {
    console.error('[generate-place] Error:', error);
    return NextResponse.json(
      {
        place: null,
        cached: false,
        success: false,
        error: safeErrorMessage(error),
      },
      { status: 500 }
    );
  }
}
