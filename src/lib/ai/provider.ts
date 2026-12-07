import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createGroq } from '@ai-sdk/groq';
import { generateText, isStepCount, Output, zodSchema, type ModelMessage, type ToolSet } from 'ai';
import { z } from 'zod';
import {
  createAIRequestContext,
  recordAIError,
  recordAIRequest,
  safeErrorMessage,
} from './observability';

type GenerateTextOptions = NonNullable<Parameters<typeof generateText>[0]>;

export type AIModel = GenerateTextOptions['model'];
export type AIProviderName = 'groq' | 'gemini';

export interface AIModelConfig {
  provider: AIProviderName;
  modelId: string;
  model: AIModel;
}

export interface AIResult<T> {
  data: T;
  provider: AIProviderName;
  modelId: string;
  usage?: Record<string, number>;
}

interface AIRunOptions {
  system?: string;
  prompt: string;
  temperature?: number;
  maxOutputTokens?: number;
  timeoutMs?: number;
  retries?: number;
  kind?: string;
}

interface AIVisionOptions {
  messages: ModelMessage[];
  groqModelId?: string;
  temperature?: number;
  maxOutputTokens?: number;
  timeoutMs?: number;
  retries?: number;
  kind?: string;
}

export interface AIToolRunOptions extends AIRunOptions {
  tools: ToolSet;
  stopAfterSteps?: number;
  groqModelId?: string;
}

interface AIRunSettings {
  timeoutMs?: number;
  retries?: number;
  kind?: string;
  groqModelId?: string;
}

export class AIServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AIServiceError';
  }
}

function parsePositiveInt(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function dedupeModels(configs: AIModelConfig[]): AIModelConfig[] {
  const seen = new Set<string>();
  return configs.filter((config) => {
    const key = `${config.provider}:${config.modelId}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function getAIModelConfigs(groqModelId?: string): AIModelConfig[] {
  const configs: AIModelConfig[] = [];

  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    const groq = createGroq({ apiKey: groqKey });
    const modelId =
      groqModelId?.trim() || process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-120b';
    configs.push({
      provider: 'groq',
      modelId,
      model: groq(modelId),
    });
  }

  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (geminiKey) {
    const google = createGoogleGenerativeAI({ apiKey: geminiKey });
    const primary = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash-lite';
    const fallbacks = (process.env.GEMINI_FALLBACK_MODELS || '')
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean);

    for (const modelId of [primary, ...fallbacks]) {
      configs.push({ provider: 'gemini', modelId, model: google(modelId) });
    }
  }

  return dedupeModels(configs);
}

export function isAIConfigured(groqModelId?: string): boolean {
  return getAIModelConfigs(groqModelId).length > 0;
}

function normalizeUsage(usage: unknown): Record<string, number> | undefined {
  if (!usage || typeof usage !== 'object') return undefined;

  const source = usage as Record<string, unknown>;
  const result: Record<string, number> = {};
  for (const key of [
    'inputTokens',
    'outputTokens',
    'totalTokens',
    'promptTokens',
    'completionTokens',
  ]) {
    const value = source[key];
    if (typeof value === 'number') result[key] = value;
  }

  return Object.keys(result).length ? result : undefined;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTimeoutError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const name = error.name.toLowerCase();
  const message = error.message.toLowerCase();
  return name.includes('abort') || message.includes('timeout') || message.includes('timed out');
}

function isRateLimitError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const status = (error as { statusCode?: number }).statusCode;
  if (status === 429) return true;
  const message = error.message.toLowerCase();
  return (
    message.includes('rate limit') ||
    message.includes('tokens per minute') ||
    message.includes('too many requests') ||
    message.includes('quota')
  );
}

async function runWithFallback<T>(
  run: (model: AIModel, signal: AbortSignal) => Promise<{ data: T; usage?: unknown }>,
  options: AIRunSettings
): Promise<AIResult<T>> {
  const configs = getAIModelConfigs(options.groqModelId);
  if (!configs.length) {
    throw new AIServiceError('No AI provider configured');
  }

  const timeoutMs = options.timeoutMs ?? parsePositiveInt(process.env.AI_REQUEST_TIMEOUT, 60_000);
  const retries = options.retries ?? parsePositiveInt(process.env.AI_MAX_RETRIES, 1);
  const errors: unknown[] = [];

  for (let configIndex = 0; configIndex < configs.length; configIndex += 1) {
    const config = configs[configIndex];
    const isLastConfig = configIndex === configs.length - 1;
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      const context = createAIRequestContext(options.kind ?? 'ai.request');
      try {
        const signal = AbortSignal.timeout(timeoutMs);
        const result = await run(config.model, signal);
        const usage = normalizeUsage(result.usage);
        recordAIRequest(context, {
          provider: config.provider,
          model: config.modelId,
          status: 'success',
          usage,
          retries: attempt,
        });
        return {
          data: result.data,
          provider: config.provider,
          modelId: config.modelId,
          usage,
        };
      } catch (error) {
        errors.push(error);
        recordAIError(context, error, { provider: config.provider, model: config.modelId });
        const rateLimited = isRateLimitError(error);
        if (rateLimited && !isLastConfig) {
          break;
        }
        if (attempt < retries) {
          await delay((rateLimited ? 2_000 : 250) * 2 ** attempt);
        }
      }
    }
  }

  if (errors.some(isTimeoutError)) {
    throw new AIServiceError('AI request timed out');
  }
  throw new AIServiceError('AI provider request failed');
}

export async function generateAIText(
  options: AIRunOptions
): Promise<AIResult<string>> {
  return runWithFallback(
    async (model, signal) => {
      const response = await generateText({
        model,
        system: options.system,
        prompt: options.prompt,
        temperature: options.temperature ?? 0.3,
        maxOutputTokens: options.maxOutputTokens,
        maxRetries: 0,
        abortSignal: signal,
      });
      return { data: response.text, usage: response.usage };
    },
    {
      timeoutMs: options.timeoutMs,
      retries: options.retries,
      kind: options.kind ?? 'ai.text',
    }
  );
}

type JsonSchemaNode = Record<string, unknown>;

function cloneJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function forceAllPropertiesRequired(node: unknown): void {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) forceAllPropertiesRequired(item);
    return;
  }
  const record = node as JsonSchemaNode;
  delete record.default;

  const properties = record.properties;
  if (properties && typeof properties === 'object' && !Array.isArray(properties)) {
    const keys = Object.keys(properties as JsonSchemaNode);
    record.required = keys;
    for (const key of keys) {
      forceAllPropertiesRequired((properties as JsonSchemaNode)[key]);
    }
  }

  for (const key of [
    'items',
    'prefixItems',
    'anyOf',
    'oneOf',
    'allOf',
    'not',
    '$defs',
    'definitions',
  ]) {
    if (record[key]) forceAllPropertiesRequired(record[key]);
  }
}

function createStrictOutputSchema<TSchema extends z.ZodTypeAny>(schema: TSchema) {
  const base = zodSchema(schema);
  const jsonSchemaValue = cloneJson(base.jsonSchema);
  forceAllPropertiesRequired(jsonSchemaValue);
  return { ...base, jsonSchema: jsonSchemaValue } as typeof base;
}

export async function generateAIObject<TSchema extends z.ZodTypeAny>(
  options: AIRunOptions & { schema: TSchema; name?: string }
): Promise<AIResult<z.infer<TSchema>>> {
  return runWithFallback(
    async (model, signal) => {
      const response = await generateText({
        model,
        system: options.system,
        prompt: options.prompt,
        temperature: options.temperature ?? 0.2,
        maxOutputTokens: options.maxOutputTokens,
        maxRetries: 0,
        abortSignal: signal,
        output: Output.object({
          schema: createStrictOutputSchema(options.schema),
          name: options.name,
        }),
      });
      const data = options.schema.parse(response.output);
      return { data, usage: response.usage };
    },
    {
      timeoutMs: options.timeoutMs,
      retries: options.retries,
      kind: options.kind ?? 'ai.object',
    }
  );
}

export async function generateAIVisionObject<TSchema extends z.ZodTypeAny>(
  options: AIVisionOptions & { schema: TSchema; name?: string }
): Promise<AIResult<z.infer<TSchema>>> {
  return runWithFallback(
    async (model, signal) => {
      const response = await generateText({
        model,
        messages: options.messages,
        temperature: options.temperature ?? 0,
        maxOutputTokens: options.maxOutputTokens,
        maxRetries: 0,
        abortSignal: signal,
        output: Output.object({
          schema: createStrictOutputSchema(options.schema),
          name: options.name,
        }),
      });
      const data = options.schema.parse(response.output);
      return { data, usage: response.usage };
    },
    {
      timeoutMs: options.timeoutMs,
      retries: options.retries,
      kind: options.kind ?? 'ai.vision',
      groqModelId: options.groqModelId,
    }
  );
}

export async function generateAIWithTools<T>(
  options: AIToolRunOptions
): Promise<AIResult<T>> {
  return runWithFallback(
    async (model, signal) => {
      const response = await generateText({
        model,
        system: options.system,
        prompt: options.prompt,
        tools: options.tools,
        toolChoice: 'auto',
        stopWhen: isStepCount(options.stopAfterSteps ?? 3),
        temperature: options.temperature ?? 0.1,
        maxOutputTokens: options.maxOutputTokens,
        maxRetries: 0,
        abortSignal: signal,
      });
      return { data: response as unknown as T, usage: response.usage };
    },
    {
      timeoutMs: options.timeoutMs,
      retries: options.retries,
      kind: options.kind ?? 'ai.tools',
      groqModelId: options.groqModelId,
    }
  );
}

export { safeErrorMessage };
