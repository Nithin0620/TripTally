import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  authenticateUser,
  badRequestResponse,
  serverErrorResponse,
  unauthorizedResponse,
} from '@/middleware/auth';
import {
  deriveTripDates,
  parseBudgetAmount,
  saveAIPlanWithTrip,
} from '@/lib/ai/persistence';
import { createRateLimiter } from '@/lib/ai/rate-limit';
import { safeErrorMessage } from '@/lib/ai/provider';
import { savePlanRequestSchema } from '@/lib/ai/schemas';

const rateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 8,
  message: 'Too many save requests. Please try again in a moment.',
  keyPrefix: 'ai.plan.save',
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

    const parsed = savePlanRequestSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return badRequestResponse('Please provide a valid AI plan');
    }

    const input = parsed.data;
    let dates;
    try {
      dates = deriveTripDates(input.plan, input.startDate, input.endDate);
    } catch (error) {
      return badRequestResponse(safeErrorMessage(error));
    }

    const saved = await saveAIPlanWithTrip({
      userId: auth.user.userId,
      planId: input.planId ?? randomUUID(),
      plan: input.plan,
      itinerary: input.itinerary,
      transport: input.transport,
      weather: input.weather,
      startDate: dates.startDate,
      endDate: dates.endDate,
      currency: input.currency ?? 'INR',
      budgetLimit: parseBudgetAmount(input.plan.estimated_total_budget),
    });

    return NextResponse.json({
      success: true,
      status: 'success',
      tripId: saved.trip_id,
      planId: saved.plan_id,
      activityCount: saved.activity_count,
    });
  } catch (error) {
    console.error('AI plan save error:', error);
    return serverErrorResponse(safeErrorMessage(error));
  }
}

export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST instead.', success: false },
    { status: 405 }
  );
}
