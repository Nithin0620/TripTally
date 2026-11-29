import { randomUUID } from 'node:crypto';
import { PROMPT_VERSION } from './prompts';

export type AIRequestStatus = 'success' | 'partial' | 'error';

export interface AIRequestContext {
  requestId: string;
  kind: string;
  promptVersion: string;
  startedAt: number;
}

export interface AIRequestDetails {
  provider?: string;
  model?: string;
  status?: AIRequestStatus;
  usage?: Record<string, number>;
  cacheHit?: boolean;
  retries?: number;
}

export function createAIRequestContext(kind: string): AIRequestContext {
  return {
    requestId: randomUUID(),
    kind,
    promptVersion: PROMPT_VERSION,
    startedAt: Date.now(),
  };
}

export function recordAIRequest(context: AIRequestContext, details: AIRequestDetails = {}): void {
  console.info(
    JSON.stringify({
      event: 'ai.request',
      requestId: context.requestId,
      kind: context.kind,
      promptVersion: context.promptVersion,
      status: details.status ?? 'success',
      provider: details.provider,
      model: details.model,
      durationMs: Date.now() - context.startedAt,
      usage: details.usage,
      cacheHit: details.cacheHit,
      retries: details.retries,
    })
  );
}

export function recordAIError(
  context: AIRequestContext,
  error: unknown,
  details: AIRequestDetails = {}
): void {
  console.error(
    JSON.stringify({
      event: 'ai.request.error',
      requestId: context.requestId,
      kind: context.kind,
      promptVersion: context.promptVersion,
      status: 'error',
      provider: details.provider,
      model: details.model,
      durationMs: Date.now() - context.startedAt,
      message: safeErrorMessage(error),
    })
  );
}

export function safeErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    const name = error.name.toLowerCase();
    const message = error.message.toLowerCase();
    if (name.includes('abort') || message.includes('timeout') || message.includes('timed out')) {
      return 'AI request timed out';
    }
  }
  return 'AI provider request failed';
}
