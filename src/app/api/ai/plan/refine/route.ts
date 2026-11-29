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
import {
  generateAIObject,
  isAIConfigured,
  safeErrorMessage,
} from '@/lib/ai/provider';
import {
  PROMPT_VERSION,
  REFINEMENT_SYSTEM_PROMPT,
  buildRefinementPrompt,
} from '@/lib/ai/prompts';
import { createRateLimiter } from '@/lib/ai/rate-limit';
import { planSchema, refineRequestSchema } from '@/lib/ai/schemas';

const rateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 10,
  message: 'Too many refinement requests. Please try again in a moment.',
  keyPrefix: 'ai.plan.refine',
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

    const parsed = refineRequestSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return badRequestResponse('Please provide a plan id and refinement instruction');
    }

    if (!isAIConfigured()) {
      return serverErrorResponse('No AI provider configured');
    }

    const userId = auth.user.userId;
    let record = await getOwnedAIPlan(parsed.data.planId, userId);

    if (!record) {
      if (!parsed.data.plan) {
        return badRequestResponse('Plan must be generated before refinement');
      }

      try {
        record = await createOwnedAIPlan({
          planId: parsed.data.planId,
          userId,
          plan: parsed.data.plan,
          itinerary: parsed.data.itinerary,
          transport: parsed.data.transport,
          weather: parsed.data.weather,
          currency: parsed.data.currency,
        });
      } catch {
        return forbiddenResponse('Plan not found or access denied');
      }
    }

    const generated = await generateAIObject({
      schema: planSchema,
      name: 'refined_trip_plan',
      system: REFINEMENT_SYSTEM_PROMPT,
      prompt: buildRefinementPrompt({
        plan: record.plan,
        itinerary: record.itinerary,
        instruction: parsed.data.instruction,
      }),
      temperature: 0.5,
      maxOutputTokens: 4000,
      kind: 'ai.plan.refine',
    });

    const refinement = await createAIPlanRefinement({
      planId: record.id,
      userId,
      instruction: parsed.data.instruction,
      plan: generated.data,
      itinerary: record.itinerary,
    });

    return NextResponse.json({
      status: 'success',
      success: true,
      planId: record.id,
      version: refinement.version_number,
      plan: generated.data,
      itinerary: refinement.itinerary,
      meta: {
        promptVersion: PROMPT_VERSION,
        provider: generated.provider,
        modelId: generated.modelId,
        refined: true,
      },
    });
  } catch (error) {
    console.error('AI plan refinement error:', error);
    return serverErrorResponse(safeErrorMessage(error));
  }
}

export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST instead.', success: false },
    { status: 405 }
  );
}
