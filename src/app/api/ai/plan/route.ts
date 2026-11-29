import { NextRequest, NextResponse } from 'next/server';
import { generateAIObject, isAIConfigured, safeErrorMessage } from '@/lib/ai/provider';
import { buildPlannerPrompt, PLANNER_SYSTEM_PROMPT } from '@/lib/ai/prompts';
import { planRequestSchema, planSchema } from '@/lib/ai/schemas';

export async function POST(request: NextRequest) {
  try {
    const parsed = planRequestSchema.safeParse(await request.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please provide a valid destination', success: false },
        { status: 400 }
      );
    }

    if (!isAIConfigured()) {
      return NextResponse.json(
        { error: 'No AI provider configured', success: false },
        { status: 500 }
      );
    }

    const { destination, duration, budget, vibe } = parsed.data;
    const result = await generateAIObject({
      schema: planSchema,
      name: 'trip_plan',
      system: PLANNER_SYSTEM_PROMPT,
      prompt: buildPlannerPrompt({
        destination,
        country: 'India',
        duration,
        budget,
        vibe,
      }),
      temperature: 0.7,
      maxOutputTokens: 4000,
      kind: 'ai.plan',
    });

    return NextResponse.json({ plan: result.data, success: true });
  } catch (error) {
    console.error('AI plan generation error:', error);
    return NextResponse.json(
      { error: safeErrorMessage(error), success: false },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST instead.', success: false },
    { status: 405 }
  );
}
