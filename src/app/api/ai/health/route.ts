import { NextResponse } from 'next/server';
import { getAIModelConfigs, isAIConfigured } from '@/lib/ai/provider';
import { PROMPT_VERSION } from '@/lib/ai/prompts';

export async function GET() {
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
