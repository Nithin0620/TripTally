import { NextRequest, NextResponse } from 'next/server';
import { createRateLimiter } from '@/lib/ai/rate-limit';
import { getAIModelConfigs, isAIConfigured } from '@/lib/ai/provider';
import { PROMPT_VERSION } from '@/lib/ai/prompts';

const rateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 30,
  message: 'Too many health requests. Please try again in a moment.',
  keyPrefix: 'ai.health',
});

export async function GET(request: NextRequest) {
  const rateLimitResponse = rateLimiter(request);
  if (rateLimitResponse) {
    return rateLimitResponse;
  }

  const configs = getAIModelConfigs();

  return NextResponse.json({
    status: 'ok',
    configured: isAIConfigured(),
    providers: Array.from(new Set(configs.map((config) => config.provider))),
    models: configs.map((config) => ({
      provider: config.provider,
      modelId: config.modelId,
    })),
    promptVersion: PROMPT_VERSION,
    timestamp: new Date().toISOString(),
  });
}

export async function POST() {
  return NextResponse.json(
    { error: 'Method not allowed. Use GET instead.', success: false },
    { status: 405 }
  );
}
