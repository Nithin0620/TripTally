import { NextRequest, NextResponse } from 'next/server';
import {
  authenticateUser,
  badRequestResponse,
  forbiddenResponse,
  serverErrorResponse,
  unauthorizedResponse,
} from '@/middleware/auth';
import {
  createAIPlanRefinement,
  createOwnedAIPlan,
  getOwnedAIPlan,
} from '@/lib/ai/persistence';
import { createRateLimiter } from '@/lib/ai/rate-limit';
import { safeErrorMessage } from '@/lib/ai/provider';
import { saveVersionRequestSchema } from '@/lib/ai/schemas';

const rateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 10,
  message: 'Too many version requests. Please try again in a moment.',
  keyPrefix: 'ai.plan.version',
});

export async function POST(request: NextRequest) {
  const rateLimitResponse = rateLimiter(request);
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  try {
    const auth = await authenticateUser(request);
    if (!auth.authenticated || !auth.user) {
      return unauthorizedResponse(auth.error ?? undefined);
    }

    const parsed = saveVersionRequestSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return badRequestResponse('Please provide a valid plan version');
    }

    const userId = auth.user.userId;
    let record = await getOwnedAIPlan(parsed.data.planId, userId);

    if (!record) {
      try {
        record = await createOwnedAIPlan({
          planId: parsed.data.planId,
          userId,
          plan: parsed.data.plan,
          itinerary: parsed.data.itinerary,
        });
      } catch {
        return forbiddenResponse('Plan not found or access denied');
      }
    }

    const refinement = await createAIPlanRefinement({
      planId: record.id,
      userId,
      instruction: parsed.data.instruction,
      plan: parsed.data.plan,
      itinerary: parsed.data.itinerary ?? record.itinerary,
    });

    return NextResponse.json({
      success: true,
      status: 'success',
      planId: record.id,
      version: refinement.version_number,
    });
  } catch (error) {
    console.error('AI plan version save error:', error);
    return serverErrorResponse(safeErrorMessage(error));
  }
}

export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST instead.', success: false },
    { status: 405 }
  );
}
