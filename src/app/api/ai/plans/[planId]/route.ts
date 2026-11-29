import { NextRequest, NextResponse } from 'next/server';
import {
  authenticateUser,
  forbiddenResponse,
  serverErrorResponse,
  unauthorizedResponse,
} from '@/middleware/auth';
import {
  getAIPlanRefinements,
  getOwnedAIPlan,
} from '@/lib/ai/persistence';
import { createRateLimiter } from '@/lib/ai/rate-limit';
import { safeErrorMessage } from '@/lib/ai/provider';

const rateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 30,
  message: 'Too many plan read requests. Please try again in a moment.',
  keyPrefix: 'ai.plan.read',
});

export async function GET(
  request: NextRequest,
  { params }: { params: { planId: string } }
) {
  const rateLimitResponse = rateLimiter(request);
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  try {
    const auth = await authenticateUser(request);
    if (!auth.authenticated || !auth.user) {
      return unauthorizedResponse(auth.error ?? undefined);
    }

    const record = await getOwnedAIPlan(params.planId, auth.user.userId);
    if (!record) {
      return forbiddenResponse('Plan not found or access denied');
    }

    const refinements = await getAIPlanRefinements(params.planId, auth.user.userId);
    const latest = refinements[0];

    return NextResponse.json({
      success: true,
      planId: record.id,
      plan: latest?.plan ?? record.plan,
      itinerary: record.itinerary,
      transport: record.transport,
      weather: record.weather,
      hotels: record.hotels ?? [],
      rentals: record.rentals ?? [],
      currency: record.currency,
      startDate: record.start_date,
      endDate: record.end_date,
      status: record.status,
      latestVersion: latest?.version_number ?? 0,
      versions: refinements.map((refinement) => ({
        id: refinement.id,
        version: refinement.version_number,
        instruction: refinement.instruction,
        createdAt: refinement.created_at,
      })),
      createdAt: record.created_at,
      updatedAt: record.updated_at,
    });
  } catch (error) {
    console.error('AI plan fetch error:', error);
    return serverErrorResponse(safeErrorMessage(error));
  }
}

export async function POST() {
  return NextResponse.json(
    { error: 'Method not allowed. Use GET instead.', success: false },
    { status: 405 }
  );
}
