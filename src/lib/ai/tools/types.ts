import { createAICacheKey, getCachedGeneration, setCachedGeneration } from '../cache';
import type { AIToolResult } from '../schemas';

export function toolResult<T>(
  data: T,
  source: string,
  options: { error?: string | null; cached?: boolean } = {}
): AIToolResult<T> {
  return {
    data,
    error: options.error ?? null,
    source,
    cached: options.cached ?? false,
  };
}

export function toolSuccess<T>(data: T, source: string, cached = false): AIToolResult<T> {
  return toolResult(data, source, { cached });
}

export function safeToolError(error: unknown, fallback = 'Tool request failed'): string {
  if (error instanceof Error) {
    const message = error.message.toLowerCase();
    if (error.name.toLowerCase().includes('abort') || message.includes('timeout')) {
      return 'Tool request timed out';
    }
  }
  return fallback;
}

export function toolFailure<T>(
  error: string,
  source: string,
  cached = false
): AIToolResult<T> {
  return toolResult(undefined as unknown as T, source, { error, cached });
}

export async function withToolCache<T>(
  kind: string,
  input: unknown,
  run: () => Promise<AIToolResult<T>>,
  ttlSeconds = 3600
): Promise<AIToolResult<T>> {
  const key = createAICacheKey(`tool:${kind}`, input);
  const cached = await getCachedGeneration<AIToolResult<T>>(key);

  if (cached) {
    return toolResult(cached.data, cached.source ?? kind, {
      error: cached.error,
      cached: true,
    });
  }

  const result = await run();
  if (!result.error) {
    await setCachedGeneration(key, result, ttlSeconds);
  }
  return result;
}
